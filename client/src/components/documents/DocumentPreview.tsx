import { Card, Space, Typography, Button, Divider, Row, Col, Table } from 'antd';
import { FileTextOutlined, SendOutlined, PrinterOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { observer } from 'mobx-react-lite';
import { FormInstance } from 'antd/es/form';
import styled from 'styled-components';
import dayjs from 'dayjs';
import { useTheme } from '../../theme/ThemeProvider';
import { customerStore } from '../../stores/Customers/customer.store';
import { documentPaymentStore } from '../../stores/DocumentPayments/document-payment.store';

const { Title, Text } = Typography;

const PreviewCard = styled(Card)`
  background: #ffffff;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: 32px;
  max-width: 800px;
  margin: 0 auto;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
`;

const PreviewHeader = styled.div`
  text-align: center;
  margin-bottom: 32px;
  padding-bottom: 24px;
  border-bottom: 2px solid #e0e0e0;
`;

const PreviewSection = styled.div`
  margin-bottom: 24px;
`;

const PreviewTable = styled(Table)`
  .ant-table {
    font-size: 13px;
  }
`;

interface DocumentPreviewProps {
  form: FormInstance;
  documentType?: string;
  onIssue: () => void;
  onIssueAndSend: () => void;
  isSubmitting?: boolean;
}

export const DocumentPreview = observer(({ 
  form, 
  documentType,
  onIssue,
  onIssueAndSend,
  isSubmitting = false
}: DocumentPreviewProps) => {
  const { t } = useTranslation();
  const { mode } = useTheme();
  const isDark = mode === 'dark';

  const formValues = form.getFieldsValue();
  const customerId = formValues.customerId;
  const selectedCustomer = customerId 
    ? customerStore.customers.find(c => c.id === customerId)
    : undefined;

  const items = formValues.items || [];
  const vatRate = formValues.vatRate || 18;
  const discountPercent = formValues.discountPercent || 0;
  const discountAmount = formValues.discountAmount || 0;
  const rounding = formValues.rounding || 0;
  const useRounding = formValues.useRounding || false;
  const currency = formValues.currency || 'ILS';
  const notes = formValues.notes;
  const date = formValues.date;
  const dueDate = formValues.dueDate;

  // Calculate totals
  let totalAmount = 0;
  let totalVat = 0;

  items.forEach((item: any) => {
    const itemVatRate = item.vatRate || vatRate;
    const itemAmount = item.quantity * item.unitPrice;
    const itemVat = itemAmount * (itemVatRate / 100);
    totalAmount += itemAmount;
    totalVat += itemVat;
  });

  let amountAfterDiscount = totalAmount;
  if (discountPercent > 0) {
    amountAfterDiscount = totalAmount * (1 - discountPercent / 100);
  } else if (discountAmount > 0) {
    amountAfterDiscount = totalAmount - discountAmount;
  }

  const vatAfterDiscount = amountAfterDiscount * (vatRate / 100);
  let invoiceTotal = amountAfterDiscount + vatAfterDiscount;

  if (useRounding && rounding !== 0) {
    invoiceTotal = Math.round((invoiceTotal + rounding) * 100) / 100;
  }

  const tableColumns = [
    {
      title: t('documents.itemDescription', 'תיאור'),
      dataIndex: 'description',
      key: 'description'
    },
    {
      title: t('documents.quantity', 'כמות'),
      dataIndex: 'quantity',
      key: 'quantity',
      width: 100,
      render: (qty: number) => qty.toFixed(2)
    },
    {
      title: t('documents.unitPrice', 'מחיר יחידה'),
      dataIndex: 'unitPrice',
      key: 'unitPrice',
      width: 120,
      render: (price: number) => `${price.toFixed(2)} ₪`
    },
    {
      title: t('documents.vatRate', 'מע"מ %'),
      dataIndex: 'vatRate',
      key: 'vatRate',
      width: 100,
      render: (rate: number) => `${(rate || vatRate).toFixed(2)}%`
    },
    {
      title: t('documents.total', 'סה"כ'),
      key: 'total',
      width: 120,
      render: (_: any, record: any) => {
        const itemVatRate = record.vatRate || vatRate;
        const itemAmount = record.quantity * record.unitPrice;
        const itemVat = itemAmount * (itemVatRate / 100);
        const itemTotal = itemAmount + itemVat;
        return `${itemTotal.toFixed(2)} ₪`;
      }
    }
  ];

  const getDocumentTypeLabel = (): string => {
    const labels: Record<string, string> = {
      quote: t('documents.quote', 'הצעת מחיר'),
      invoice_receipt: t('documents.invoiceReceipt', 'חשבונית מס קבלה'),
      purchase_order: t('documents.purchaseOrder', 'הזמנת רכש'),
      check_return: t('documents.checkReturn', 'החזרת שיק'),
      balance_cancellation: t('documents.balanceCancellation', 'ביטולי יתרות'),
      receipt: t('documents.receipt', 'קבלה'),
      credit_note: t('documents.creditNote', 'חשבונית זיכוי'),
      delivery_note: t('documents.deliveryNote', 'תעודת משלוח'),
      deposit_receipt: t('documents.depositReceipt', 'קבלה על פיקדון'),
      invoice: t('documents.invoice', 'חשבונית מס'),
      order: t('documents.order', 'הזמנה'),
      business_account: t('documents.businessAccount', 'חשבון עסקה'),
      retainer: t('documents.retainer', 'ריטיינר'),
      deposit: t('documents.deposit', 'הפקדות')
    };
    return documentType ? labels[documentType] || documentType : t('documents.document', 'מסמך');
  };

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <div>
        <Title level={4} style={{ marginBottom: 8 }}>
          {t('documents.preview', 'תצוגה מקדימה')}
        </Title>
        <Text type="secondary" style={{ fontSize: 14 }}>
          {t('documents.previewDescription', 'בדוק את פרטי המסמך לפני הפקה')}
        </Text>
      </div>

      <PreviewCard>
        <PreviewHeader>
          <Title level={3} style={{ margin: 0 }}>
            {getDocumentTypeLabel()}
          </Title>
          {date && (
            <Text type="secondary" style={{ display: 'block', marginTop: 8 }}>
              {t('documents.date', 'תאריך')}: {dayjs(date).format('DD/MM/YYYY')}
            </Text>
          )}
        </PreviewHeader>

        {/* Customer Info */}
        {selectedCustomer && (
          <PreviewSection>
            <Text strong style={{ display: 'block', marginBottom: 8 }}>
              {t('documents.to', 'לכבוד')}:
            </Text>
            <Text>{selectedCustomer.name}</Text>
            {selectedCustomer.address && (
              <>
                <br />
                <Text type="secondary">{t('documents.address', 'כתובת')}: {selectedCustomer.address}</Text>
              </>
            )}
            {selectedCustomer.taxId && (
              <>
                <br />
                <Text type="secondary">{t('documents.idVatCompany', 'ת.ז./ע.מ./ח.פ.')}: {selectedCustomer.taxId}</Text>
              </>
            )}
          </PreviewSection>
        )}

        <Divider />

        {/* Items Table */}
        <PreviewSection>
          <PreviewTable
            dataSource={items.map((item: any, idx: number) => ({ ...item, key: idx }))}
            columns={tableColumns}
            pagination={false}
            size="small"
          />
        </PreviewSection>

        <Divider />

        {/* Summary */}
        <PreviewSection>
          <Row justify="space-between" style={{ marginBottom: 8 }}>
            <Col>
              <Text>{t('documents.totalBeforeVat', 'סה"כ לפני מע"מ')}:</Text>
            </Col>
            <Col>
              <Text>{totalAmount.toFixed(2)} ₪</Text>
            </Col>
          </Row>

          {(discountPercent > 0 || discountAmount > 0) && (
            <Row justify="space-between" style={{ marginBottom: 8 }}>
              <Col>
                <Text>{t('documents.discount', 'הנחה')}:</Text>
              </Col>
              <Col>
                <Text>
                  {discountPercent > 0 
                    ? `${discountPercent.toFixed(2)}%`
                    : `${discountAmount.toFixed(2)} ₪`
                  }
                </Text>
              </Col>
            </Row>
          )}

          <Row justify="space-between" style={{ marginBottom: 8 }}>
            <Col>
              <Text>{t('documents.totalAfterDiscount', 'סה"כ אחרי הנחה')}:</Text>
            </Col>
            <Col>
              <Text>{amountAfterDiscount.toFixed(2)} ₪</Text>
            </Col>
          </Row>

          {useRounding && rounding !== 0 && (
            <Row justify="space-between" style={{ marginBottom: 8 }}>
              <Col>
                <Text>{t('documents.rounding', 'עיגול')}:</Text>
              </Col>
              <Col>
                <Text>{rounding.toFixed(2)} ₪</Text>
              </Col>
            </Row>
          )}

          <Row justify="space-between" style={{ marginBottom: 8 }}>
            <Col>
              <Text>{t('documents.vat', 'מע"מ')}:</Text>
            </Col>
            <Col>
              <Text>{vatAfterDiscount.toFixed(2)} ₪</Text>
            </Col>
          </Row>

          <Divider />

          <Row justify="space-between">
            <Col>
              <Text strong style={{ fontSize: 18 }}>
                {t('documents.totalIncludingVat', 'סה"כ כולל מע"מ')}:
              </Text>
            </Col>
            <Col>
              <Text strong style={{ fontSize: 20, color: isDark ? '#8b9aff' : '#667eea' }}>
                {invoiceTotal.toFixed(2)} ₪
              </Text>
            </Col>
          </Row>
        </PreviewSection>

        {/* Payments */}
        {documentPaymentStore.payments.length > 0 && (
          <>
            <Divider />
            <PreviewSection>
              <Text strong style={{ display: 'block', marginBottom: 12 }}>
                {t('documents.payments', 'תשלומים')}:
              </Text>
              {documentPaymentStore.payments.map((payment, idx) => (
                <div key={idx} style={{ marginBottom: 8 }}>
                  <Text>
                    {payment.paymentMethod}: {payment.amount.toFixed(2)} ₪
                    {payment.paymentDate && ` - ${new Date(payment.paymentDate).toLocaleDateString('he-IL')}`}
                  </Text>
                </div>
              ))}
              <Divider style={{ margin: '12px 0' }} />
              <Row justify="space-between">
                <Col>
                  <Text strong>{t('documents.totalPaid', 'סה"כ שולם')}:</Text>
                </Col>
                <Col>
                  <Text strong>{documentPaymentStore.getTotalPaid().toFixed(2)} ₪</Text>
                </Col>
              </Row>
            </PreviewSection>
          </>
        )}

        {/* Notes */}
        {notes && (
          <>
            <Divider />
            <PreviewSection>
              <Text strong style={{ display: 'block', marginBottom: 8 }}>
                {t('documents.notes', 'הערות')}:
              </Text>
              <Text style={{ whiteSpace: 'pre-wrap' }}>{notes}</Text>
            </PreviewSection>
          </>
        )}
      </PreviewCard>

      {/* Action Buttons */}
      <Space style={{ width: '100%', justifyContent: 'center' }} size="large">
        <Button
          type="primary"
          size="large"
          icon={<FileTextOutlined />}
          onClick={onIssue}
          loading={isSubmitting}
          style={{ minWidth: 200 }}
        >
          {t('documents.issueDocument', 'הפקת המסמך')}
        </Button>
        <Button
          type="primary"
          size="large"
          icon={<SendOutlined />}
          onClick={onIssueAndSend}
          loading={isSubmitting}
          style={{ minWidth: 200 }}
        >
          {t('documents.issueAndSend', 'הפקה ושליחת המסמך')}
        </Button>
      </Space>
    </Space>
  );
});

