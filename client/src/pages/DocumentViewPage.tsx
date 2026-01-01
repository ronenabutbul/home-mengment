import { useState, useEffect } from 'react';
import { Card, Space, Typography, Button, Table, Divider, Row, Col, Modal, Input, message, Spin } from 'antd';
import { SendOutlined, PrinterOutlined, DownloadOutlined, CloseCircleOutlined, MailOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { observer } from 'mobx-react-lite';
import { useParams, useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { useTheme } from '../theme/ThemeProvider';
import { invoiceStore } from '../stores/Invoices/invoice.store';
import { documentPaymentStore } from '../stores/DocumentPayments/document-payment.store';
import { DocumentType } from '../../server/src/entities/DocumentSeries';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

const PageContainer = styled.div`
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px;
`;

const DocumentCard = styled(Card)`
  background: #ffffff;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: 32px;
  margin-bottom: 24px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
`;

const DocumentHeader = styled.div`
  text-align: center;
  margin-bottom: 32px;
  padding-bottom: 24px;
  border-bottom: 2px solid #e0e0e0;
`;

const ActionButtons = styled.div`
  display: flex;
  gap: 16px;
  justify-content: center;
  margin-top: 32px;
  padding-top: 24px;
  border-top: 1px solid #e0e0e0;
`;

export const DocumentViewPage = observer(() => {
  const { t } = useTranslation();
  const { documentType, id } = useParams<{ documentType: string; id: string }>();
  const navigate = useNavigate();
  const { mode } = useTheme();
  const isDark = mode === 'dark';

  const [loading, setLoading] = useState(true);
  const [document, setDocument] = useState<any>(null);
  const [payments, setPayments] = useState<any[]>([]);
  const [sendEmailModalVisible, setSendEmailModalVisible] = useState(false);
  const [emailAddress, setEmailAddress] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailMessage, setEmailMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  useEffect(() => {
    if (id && documentType) {
      loadDocument();
    }
  }, [id, documentType]);

  const loadDocument = async () => {
    try {
      setLoading(true);
      const invoice = await invoiceStore.getInvoiceById(id!);
      setDocument(invoice);

      // Load payments
      if (invoice) {
        await documentPaymentStore.loadPayments(invoice.id, documentType as DocumentType);
        setPayments(documentPaymentStore.payments);
      }
    } catch (error: any) {
      message.error(error.message || t('common.error', 'שגיאה בטעינת המסמך'));
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = async () => {
    try {
      setIsGeneratingPDF(true);
      const pdfBlob = await invoiceStore.generatePDF(id!, documentType!);
      if (pdfBlob) {
        // Create a link to download the PDF
        const url = window.URL.createObjectURL(pdfBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `document-${id}.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        message.success(t('documents.pdfDownloaded', 'ה-PDF הורד בהצלחה'));
      }
    } catch (error: any) {
      message.error(error.message || t('common.error', 'שגיאה ביצירת PDF'));
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const handleSendEmail = async () => {
    if (!emailAddress) {
      message.error(t('common.emailRequired', 'יש להזין כתובת אימייל'));
      return;
    }

    try {
      setIsSending(true);
      await invoiceStore.sendByEmail(id!, emailAddress, emailSubject, emailMessage);
      message.success(t('documents.emailSent', 'המייל נשלח בהצלחה'));
      setSendEmailModalVisible(false);
      setEmailAddress('');
      setEmailSubject('');
      setEmailMessage('');
    } catch (error: any) {
      message.error(error.message || t('common.error', 'שגיאה בשליחת המייל'));
    } finally {
      setIsSending(false);
    }
  };

  const handleCancelDocument = async () => {
    Modal.confirm({
      title: t('documents.confirmCancel', 'ביטול מסמך'),
      content: t('documents.confirmCancelMessage', 'האם אתה בטוח שברצונך לבטל את המסמך? פעולה זו לא ניתנת לביטול.'),
      okText: t('common.yes', 'כן'),
      cancelText: t('common.no', 'לא'),
      onOk: async () => {
        try {
          // TODO: Implement document cancellation
          // This should create a negative document of the same type
          message.success(t('documents.cancelled', 'המסמך בוטל בהצלחה'));
          navigate(-1);
        } catch (error: any) {
          message.error(error.message || t('common.error', 'שגיאה בביטול המסמך'));
        }
      },
    });
  };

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

  const getPaymentMethodLabel = (method: string): string => {
    const labels: Record<string, string> = {
      cash: t('paymentMethods.cash', 'מזומן'),
      check: t('paymentMethods.check', 'שיק'),
      credit_card: t('paymentMethods.creditCard', 'אשראי'),
      bank_transfer: t('paymentMethods.bankTransfer', 'העברה בנקאית'),
      paypal: t('paymentMethods.paypal', 'PayPal'),
      payment_app: t('paymentMethods.paymentApp', 'אפליקציית תשלום'),
      barter: t('paymentMethods.barter', 'ברטר'),
      deductions: t('paymentMethods.deductions', 'ניכויים')
    };
    return labels[method] || method;
  };

  if (loading) {
    return (
      <PageContainer>
        <Spin size="large" style={{ display: 'block', textAlign: 'center', marginTop: 100 }} />
      </PageContainer>
    );
  }

  if (!document) {
    return (
      <PageContainer>
        <Card>
          <Text>{t('documents.notFound', 'מסמך לא נמצא')}</Text>
        </Card>
      </PageContainer>
    );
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
      render: (rate: number) => `${rate.toFixed(2)}%`
    },
    {
      title: t('documents.total', 'סה"כ'),
      key: 'total',
      width: 120,
      render: (_: any, record: any) => `${record.totalAmount.toFixed(2)} ₪`
    }
  ];

  return (
    <PageContainer>
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <DocumentCard>
          <DocumentHeader>
            <Title level={2} style={{ margin: 0 }}>
              {getDocumentTypeLabel()}
            </Title>
            <Text type="secondary" style={{ display: 'block', marginTop: 8 }}>
              {t('documents.number', 'מספר')}: {document.number} | {t('documents.date', 'תאריך')}: {dayjs(document.date).format('DD/MM/YYYY')}
            </Text>
          </DocumentHeader>

          {/* Customer Info */}
          {document.customer && (
            <>
              <Divider />
              <div style={{ marginBottom: 24 }}>
                <Text strong style={{ display: 'block', marginBottom: 8 }}>
                  {t('documents.to', 'לכבוד')}:
                </Text>
                <Text>{document.customer.name}</Text>
                {document.customer.address && (
                  <>
                    <br />
                    <Text type="secondary">{t('documents.address', 'כתובת')}: {document.customer.address}</Text>
                  </>
                )}
                {document.customer.taxId && (
                  <>
                    <br />
                    <Text type="secondary">{t('documents.idVatCompany', 'ת.ז./ע.מ./ח.פ.')}: {document.customer.taxId}</Text>
                  </>
                )}
              </div>
            </>
          )}

          {/* Items Table */}
          {document.items && document.items.length > 0 && (
            <>
              <Divider />
              <Table
                dataSource={document.items.map((item: any, idx: number) => ({ ...item, key: idx }))}
                columns={tableColumns}
                pagination={false}
                size="small"
              />
            </>
          )}

          {/* Summary */}
          <Divider />
          <Row justify="space-between" style={{ marginBottom: 8 }}>
            <Col>
              <Text>{t('documents.totalBeforeVat', 'סה"כ לפני מע"מ')}:</Text>
            </Col>
            <Col>
              <Text>{document.amount.toFixed(2)} ₪</Text>
            </Col>
          </Row>

          {(document.discountPercent > 0 || document.discountAmount > 0) && (
            <Row justify="space-between" style={{ marginBottom: 8 }}>
              <Col>
                <Text>{t('documents.discount', 'הנחה')}:</Text>
              </Col>
              <Col>
                <Text>
                  {document.discountPercent > 0 
                    ? `${document.discountPercent.toFixed(2)}%`
                    : `${document.discountAmount.toFixed(2)} ₪`
                  }
                </Text>
              </Col>
            </Row>
          )}

          {document.rounding !== 0 && (
            <Row justify="space-between" style={{ marginBottom: 8 }}>
              <Col>
                <Text>{t('documents.rounding', 'עיגול')}:</Text>
              </Col>
              <Col>
                <Text>{document.rounding.toFixed(2)} ₪</Text>
              </Col>
            </Row>
          )}

          <Row justify="space-between" style={{ marginBottom: 8 }}>
            <Col>
              <Text>{t('documents.vat', 'מע"מ')}:</Text>
            </Col>
            <Col>
              <Text>{document.vatAmount.toFixed(2)} ₪</Text>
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
                {document.totalAmount.toFixed(2)} ₪
              </Text>
            </Col>
          </Row>

          {/* Payments */}
          {payments.length > 0 && (
            <>
              <Divider />
              <div style={{ marginBottom: 24 }}>
                <Text strong style={{ display: 'block', marginBottom: 12 }}>
                  {t('documents.payments', 'תשלומים')}:
                </Text>
                {payments.map((payment, idx) => (
                  <div key={idx} style={{ marginBottom: 8 }}>
                    <Text>
                      {getPaymentMethodLabel(payment.paymentMethod)}: {payment.amount.toFixed(2)} ₪
                      {payment.paymentDate && ` - ${dayjs(payment.paymentDate).format('DD/MM/YYYY')}`}
                    </Text>
                  </div>
                ))}
                <Divider style={{ margin: '12px 0' }} />
                <Row justify="space-between">
                  <Col>
                    <Text strong>{t('documents.totalPaid', 'סה"כ שולם')}:</Text>
                  </Col>
                  <Col>
                    <Text strong>{payments.reduce((sum, p) => sum + p.amount, 0).toFixed(2)} ₪</Text>
                  </Col>
                </Row>
              </div>
            </>
          )}

          {/* Notes */}
          {document.notes && (
            <>
              <Divider />
              <div>
                <Text strong style={{ display: 'block', marginBottom: 8 }}>
                  {t('documents.notes', 'הערות')}:
                </Text>
                <Text style={{ whiteSpace: 'pre-wrap' }}>{document.notes}</Text>
              </div>
            </>
          )}
        </DocumentCard>

        {/* Action Buttons */}
        <ActionButtons>
          <Button
            type="primary"
            size="large"
            icon={<MailOutlined />}
            onClick={() => setSendEmailModalVisible(true)}
          >
            {t('documents.sendEmail', 'שלח במייל')}
          </Button>
          <Button
            size="large"
            icon={<PrinterOutlined />}
            onClick={handlePrint}
          >
            {t('documents.print', 'הדפס')}
          </Button>
          <Button
            size="large"
            icon={<DownloadOutlined />}
            onClick={handleDownloadPDF}
            loading={isGeneratingPDF}
          >
            {t('documents.downloadPDF', 'הורד PDF')}
          </Button>
          {document.status !== 'cancelled' && (
            <Button
              danger
              size="large"
              icon={<CloseCircleOutlined />}
              onClick={handleCancelDocument}
            >
              {t('documents.cancel', 'בטל מסמך')}
            </Button>
          )}
        </ActionButtons>
      </Space>

      {/* Send Email Modal */}
      <Modal
        title={t('documents.sendEmail', 'שלח במייל')}
        open={sendEmailModalVisible}
        onCancel={() => setSendEmailModalVisible(false)}
        onOk={handleSendEmail}
        confirmLoading={isSending}
        okText={t('common.send', 'שלח')}
        cancelText={t('common.cancel', 'ביטול')}
      >
        <Space direction="vertical" style={{ width: '100%' }} size="large">
          <div>
            <Text strong>{t('common.email', 'אימייל')}:</Text>
            <Input
              type="email"
              value={emailAddress}
              onChange={(e) => setEmailAddress(e.target.value)}
              placeholder={t('common.emailPlaceholder', 'כתובת אימייל')}
              style={{ marginTop: 8 }}
            />
          </div>
          <div>
            <Text strong>{t('common.subject', 'נושא')}:</Text>
            <Input
              value={emailSubject}
              onChange={(e) => setEmailSubject(e.target.value)}
              placeholder={t('documents.emailSubjectPlaceholder', 'נושא המייל')}
              style={{ marginTop: 8 }}
            />
          </div>
          <div>
            <Text strong>{t('common.message', 'הודעה')}:</Text>
            <Input.TextArea
              value={emailMessage}
              onChange={(e) => setEmailMessage(e.target.value)}
              placeholder={t('documents.emailMessagePlaceholder', 'הודעה (אופציונלי)')}
              rows={4}
              style={{ marginTop: 8 }}
            />
          </div>
        </Space>
      </Modal>
    </PageContainer>
  );
});

