import { useState, useEffect } from 'react';
import { Card, Space, Typography, Button, Table, Tag, Divider, Input, Row, Col } from 'antd';
import {
  DollarOutlined,
  CreditCardOutlined,
  BankOutlined,
  PayCircleOutlined,
  MobileOutlined,
  SwapOutlined,
  MinusCircleOutlined,
  DeleteOutlined,
  EditOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { observer } from 'mobx-react-lite';
import { FormInstance } from 'antd/es/form';
import { documentPaymentStore } from '../../stores/DocumentPayments/document-payment.store';
import { PaymentMethodForm } from './PaymentMethodForm';
import { PaymentMethod, PaymentDetails } from '../../stores/DocumentPayments/document-payment.interface';
import styled from 'styled-components';
import { useTheme } from '../../theme/ThemeProvider';

const { Title, Text } = Typography;
const { TextArea } = Input;

const PaymentMethodButton = styled(Button)<{ $isDark: boolean }>`
  height: 80px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border-radius: 12px;
  border: 2px solid ${props => props.$isDark ? '#434343' : '#e0e0e0'};
  transition: all 0.2s;
  
  &:hover {
    border-color: ${props => props.$isDark ? '#8b9aff' : '#667eea'};
    transform: translateY(-2px);
    box-shadow: ${props => 
      props.$isDark 
        ? '0 4px 12px rgba(139, 154, 255, 0.2)' 
        : '0 4px 12px rgba(102, 126, 234, 0.15)'
    };
  }
`;

const PaymentsTableCard = styled(Card)`
  margin-top: 24px;
`;

interface PaymentMethodOption {
  value: PaymentMethod;
  label: string;
  icon: React.ReactNode;
  color: string;
}

const paymentMethods: PaymentMethodOption[] = [
  { value: 'cash', label: 'מזומן', icon: <DollarOutlined />, color: '#52c41a' },
  { value: 'check', label: 'שיק', icon: <BankOutlined />, color: '#1890ff' },
  { value: 'credit_card', label: 'אשראי', icon: <CreditCardOutlined />, color: '#722ed1' },
  { value: 'bank_transfer', label: 'העברה בנקאית', icon: <BankOutlined />, color: '#13c2c2' },
  { value: 'paypal', label: 'PayPal', icon: <PayCircleOutlined />, color: '#1890ff' },
  { value: 'payment_app', label: 'אפליקציית תשלום', icon: <MobileOutlined />, color: '#fa8c16' },
  { value: 'barter', label: 'ברטר', icon: <SwapOutlined />, color: '#eb2f96' },
  { value: 'deductions', label: 'ניכויים', icon: <MinusCircleOutlined />, color: '#f5222d' },
];

interface PaymentMethodsSectionProps {
  form: FormInstance;
  documentId?: string;
  documentType?: string;
  totalAmount: number;
}

export const PaymentMethodsSection = observer(({ 
  form, 
  documentId, 
  documentType,
  totalAmount 
}: PaymentMethodsSectionProps) => {
  const { t } = useTranslation();
  const { mode } = useTheme();
  const isDark = mode === 'dark';
  
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [editingPayment, setEditingPayment] = useState<string | null>(null);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethod | null>(null);
  
  // Local payments state (for draft documents)
  const [localPayments, setLocalPayments] = useState<Array<{
    id: string;
    paymentMethod: PaymentMethod;
    amount: number;
    paymentDate?: Date;
    paymentDetails: PaymentDetails;
  }>>([]);

  useEffect(() => {
    if (documentId && documentType) {
      documentPaymentStore.loadPayments(documentId, documentType);
    }
  }, [documentId, documentType]);

  const payments = documentId && documentType 
    ? documentPaymentStore.payments 
    : localPayments.map((p, idx) => ({ ...p, id: p.id || `local-${idx}` }));

  const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
  const remaining = totalAmount - totalPaid;

  const handlePaymentMethodClick = (method: PaymentMethod) => {
    setSelectedPaymentMethod(method);
    setEditingPayment(null);
    setPaymentModalVisible(true);
  };

  const handlePaymentSubmit = (paymentData: {
    paymentMethod: PaymentMethod;
    amount: number;
    paymentDate?: Date;
    paymentDetails: PaymentDetails;
  }) => {
    if (documentId && documentType) {
      // Save to backend
      documentPaymentStore.createPayment({
        documentId,
        documentType,
        ...paymentData
      });
    } else {
      // Save locally
      if (editingPayment) {
        setLocalPayments(localPayments.map(p => 
          p.id === editingPayment 
            ? { ...p, ...paymentData }
            : p
        ));
      } else {
        setLocalPayments([...localPayments, {
          id: `local-${Date.now()}`,
          ...paymentData
        }]);
      }
      // Update form
      form.setFieldsValue({ payments: localPayments });
    }
    setPaymentModalVisible(false);
    setEditingPayment(null);
    setSelectedPaymentMethod(null);
  };

  const handleDeletePayment = async (id: string) => {
    if (documentId && documentType) {
      await documentPaymentStore.deletePayment(id);
    } else {
      setLocalPayments(localPayments.filter(p => p.id !== id));
      form.setFieldsValue({ payments: localPayments.filter(p => p.id !== id) });
    }
  };

  const handleEditPayment = (id: string) => {
    const payment = payments.find(p => p.id === id);
    if (payment) {
      setEditingPayment(id);
      setSelectedPaymentMethod(payment.paymentMethod);
      setPaymentModalVisible(true);
    }
  };

  const getPaymentMethodLabel = (method: PaymentMethod): string => {
    return paymentMethods.find(m => m.value === method)?.label || method;
  };

  const columns = [
    {
      title: t('documents.paymentMethod', 'אמצעי תשלום'),
      dataIndex: 'paymentMethod',
      key: 'paymentMethod',
      render: (method: PaymentMethod) => {
        const methodOption = paymentMethods.find(m => m.value === method);
        return (
          <Space>
            {methodOption?.icon}
            <span>{methodOption?.label || method}</span>
          </Space>
        );
      }
    },
    {
      title: t('documents.amount', 'סכום'),
      dataIndex: 'amount',
      key: 'amount',
      render: (amount: number) => (
        <Text strong>{amount.toFixed(2)} ₪</Text>
      )
    },
    {
      title: t('documents.paymentDate', 'תאריך תשלום'),
      dataIndex: 'paymentDate',
      key: 'paymentDate',
      render: (date: Date | undefined) => 
        date ? new Date(date).toLocaleDateString('he-IL') : '-'
    },
    {
      title: t('common.actions', 'פעולות'),
      key: 'actions',
      width: 120,
      render: (_: any, record: any) => (
        <Space>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEditPayment(record.id)}
            size="small"
          />
          <Button
            type="link"
            danger
            icon={<DeleteOutlined />}
            onClick={() => handleDeletePayment(record.id)}
            size="small"
          />
        </Space>
      )
    }
  ];

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      {/* Payment Methods */}
      <div>
        <Title level={5} style={{ marginBottom: 16 }}>
          {t('documents.paymentMethods', 'אמצעי תשלום')}
        </Title>
        <Text type="secondary" style={{ fontSize: 13, display: 'block', marginBottom: 16 }}>
          {t('documents.selectPaymentMethod', 'לחץ על אמצעי תשלום להוספה')}
        </Text>
        <Row gutter={[12, 12]}>
          {paymentMethods.map((method) => (
            <Col xs={12} sm={8} md={6} lg={3} key={method.value}>
              <PaymentMethodButton
                $isDark={isDark}
                block
                onClick={() => handlePaymentMethodClick(method.value)}
              >
                <div style={{ fontSize: 24, color: method.color }}>
                  {method.icon}
                </div>
                <Text style={{ fontSize: 12 }}>{method.label}</Text>
              </PaymentMethodButton>
            </Col>
          ))}
        </Row>
      </div>

      {/* Payments Table */}
      {payments.length > 0 && (
        <PaymentsTableCard>
          <Table
            dataSource={payments.map((p, idx) => ({ ...p, key: p.id || `payment-${idx}` }))}
            columns={columns}
            pagination={false}
            size="middle"
          />
          <Divider />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text strong style={{ fontSize: 16 }}>
              {t('documents.totalPaid', 'סה"כ שולם')}:
            </Text>
            <Text strong style={{ fontSize: 18, color: isDark ? '#8b9aff' : '#667eea' }}>
              {totalPaid.toFixed(2)} ₪
            </Text>
          </div>
          {remaining > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
              <Text type="warning">
                {t('documents.remaining', 'יתרה')}:
              </Text>
              <Text type="warning" strong>
                {remaining.toFixed(2)} ₪
              </Text>
            </div>
          )}
          {remaining < 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
              <Text type="danger">
                {t('documents.overpaid', 'תשלום יתר')}:
              </Text>
              <Text type="danger" strong>
                {Math.abs(remaining).toFixed(2)} ₪
              </Text>
            </div>
          )}
        </PaymentsTableCard>
      )}

      {/* Notes Section */}
      <Card title={t('documents.notes', 'הערות למסמך')}>
        <TextArea
          rows={6}
          placeholder={t('documents.notesPlaceholder', 'הזן הערות למסמך...')}
          style={{ fontFamily: 'inherit' }}
          value={form.getFieldValue('notes') || ''}
          onChange={(e) => form.setFieldsValue({ notes: e.target.value })}
        />
      </Card>

      {/* Payment Method Form Modal */}
      <PaymentMethodForm
        visible={paymentModalVisible}
        paymentMethod={selectedPaymentMethod}
        editingPayment={editingPayment ? payments.find(p => p.id === editingPayment) : undefined}
        onCancel={() => {
          setPaymentModalVisible(false);
          setEditingPayment(null);
          setSelectedPaymentMethod(null);
        }}
        onSubmit={handlePaymentSubmit}
        remainingAmount={remaining}
      />
    </Space>
  );
});

