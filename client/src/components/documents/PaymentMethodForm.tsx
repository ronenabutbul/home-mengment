import { useState, useEffect } from 'react';
import { Modal, Form, Input, InputNumber, DatePicker, Select, Space, Typography, Divider, Button } from 'antd';
import { useTranslation } from 'react-i18next';
import { PaymentMethod, PaymentDetails, IDocumentPayment } from '../../stores/DocumentPayments/document-payment.interface';
import dayjs, { Dayjs } from 'dayjs';
import { App } from 'antd';

const { Text } = Typography;

interface PaymentMethodFormProps {
  visible: boolean;
  paymentMethod: PaymentMethod | null;
  editingPayment?: IDocumentPayment;
  onCancel: () => void;
  onSubmit: (data: {
    paymentMethod: PaymentMethod;
    amount: number;
    paymentDate?: Date;
    paymentDetails: PaymentDetails;
  }) => void;
  remainingAmount?: number;
}

export const PaymentMethodForm = ({
  visible,
  paymentMethod,
  editingPayment,
  onCancel,
  onSubmit,
  remainingAmount = 0
}: PaymentMethodFormProps) => {
  const { t } = useTranslation();
  const { message: antdMessage } = App.useApp();
  const [form] = Form.useForm();
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      if (editingPayment) {
        form.setFieldsValue({
          amount: editingPayment.amount,
          paymentDate: editingPayment.paymentDate ? dayjs(editingPayment.paymentDate) : undefined,
          ...editingPayment.paymentDetails
        });
      } else {
        form.resetFields();
        if (remainingAmount > 0) {
          form.setFieldsValue({ amount: remainingAmount });
        }
      }
    }
  }, [visible, editingPayment, form, remainingAmount]);

  const handleSubmit = async () => {
    try {
      setIsSubmitting(true);
      const values = await form.validateFields();
      
      if (!paymentMethod) {
        antdMessage.error(t('documents.selectPaymentMethod', 'יש לבחור אמצעי תשלום'));
        return;
      }

      const paymentDetails: PaymentDetails = {};

      // Set fields based on payment method
      switch (paymentMethod) {
        case 'check':
          paymentDetails.bank = values.bank;
          paymentDetails.branch = values.branch;
          paymentDetails.accountNumber = values.accountNumber;
          paymentDetails.checkNumber = values.checkNumber;
          paymentDetails.checkDate = values.checkDate?.format('YYYY-MM-DD') || values.checkDate;
          break;

        case 'cash':
          paymentDetails.receiptNumber = values.receiptNumber;
          break;

        case 'credit_card':
          paymentDetails.transactionId = values.transactionId;
          paymentDetails.last4Digits = values.last4Digits;
          paymentDetails.cardType = values.cardType;
          break;

        case 'bank_transfer':
          paymentDetails.bank = values.bank;
          paymentDetails.branch = values.branch;
          paymentDetails.accountNumber = values.accountNumber;
          paymentDetails.reference = values.reference;
          paymentDetails.transferDate = values.transferDate?.format('YYYY-MM-DD') || values.transferDate;
          break;

        case 'paypal':
          paymentDetails.transactionId = values.transactionId;
          paymentDetails.email = values.email;
          break;

        case 'payment_app':
          paymentDetails.appName = values.appName;
          paymentDetails.transactionId = values.transactionId;
          break;

        case 'barter':
          paymentDetails.description = values.description;
          break;

        case 'deductions':
          paymentDetails.deductionType = values.deductionType;
          paymentDetails.description = values.description;
          break;
      }

      onSubmit({
        paymentMethod,
        amount: values.amount,
        paymentDate: values.paymentDate?.toDate(),
        paymentDetails: paymentDetails
      });
    } catch (error: any) {
      antdMessage.error(error.message || t('common.error', 'שגיאה'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderFields = () => {
    if (!paymentMethod) return null;

    switch (paymentMethod) {
      case 'check':
        return (
          <>
            <Form.Item
              name="bank"
              label={t('documents.bank', 'בנק')}
              rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
            >
              <Input size="large" placeholder={t('documents.bankPlaceholder', 'שם הבנק')} />
            </Form.Item>
            <Form.Item
              name="branch"
              label={t('documents.branch', 'סניף')}
              rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
            >
              <Input size="large" placeholder={t('documents.branchPlaceholder', 'מספר סניף')} />
            </Form.Item>
            <Form.Item
              name="accountNumber"
              label={t('documents.accountNumber', 'מספר חשבון')}
              rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
            >
              <Input size="large" placeholder={t('documents.accountNumberPlaceholder', 'מספר חשבון')} />
            </Form.Item>
            <Form.Item
              name="checkNumber"
              label={t('documents.checkNumber', 'מספר שיק')}
              rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
            >
              <Input size="large" placeholder={t('documents.checkNumberPlaceholder', 'מספר שיק')} />
            </Form.Item>
            <Form.Item
              name="checkDate"
              label={t('documents.checkDate', 'תאריך שיק')}
              rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
            >
              <DatePicker size="large" style={{ width: '100%' }} format="DD/MM/YYYY" />
            </Form.Item>
          </>
        );

      case 'cash':
        return (
          <Form.Item
            name="receiptNumber"
            label={t('documents.receiptNumber', 'מספר קבלה')}
          >
            <Input size="large" placeholder={t('documents.receiptNumberPlaceholder', 'מספר קבלה (אופציונלי)')} />
          </Form.Item>
        );

      case 'credit_card':
        return (
          <>
            <Form.Item
              name="transactionId"
              label={t('documents.transactionId', 'מספר עסקה')}
              rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
            >
              <Input size="large" placeholder={t('documents.transactionIdPlaceholder', 'מספר עסקה')} />
            </Form.Item>
            <Form.Item
              name="last4Digits"
              label={t('documents.last4Digits', '4 ספרות אחרונות')}
            >
              <Input size="large" placeholder="1234" maxLength={4} />
            </Form.Item>
            <Form.Item
              name="cardType"
              label={t('documents.cardType', 'סוג כרטיס')}
            >
              <Select size="large" placeholder={t('documents.cardTypePlaceholder', 'בחר סוג כרטיס')}>
                <Select.Option value="visa">Visa</Select.Option>
                <Select.Option value="mastercard">Mastercard</Select.Option>
                <Select.Option value="amex">American Express</Select.Option>
                <Select.Option value="other">{t('documents.other', 'אחר')}</Select.Option>
              </Select>
            </Form.Item>
          </>
        );

      case 'bank_transfer':
        return (
          <>
            <Form.Item
              name="bank"
              label={t('documents.bank', 'בנק')}
              rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
            >
              <Input size="large" placeholder={t('documents.bankPlaceholder', 'שם הבנק')} />
            </Form.Item>
            <Form.Item
              name="branch"
              label={t('documents.branch', 'סניף')}
              rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
            >
              <Input size="large" placeholder={t('documents.branchPlaceholder', 'מספר סניף')} />
            </Form.Item>
            <Form.Item
              name="accountNumber"
              label={t('documents.accountNumber', 'מספר חשבון')}
              rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
            >
              <Input size="large" placeholder={t('documents.accountNumberPlaceholder', 'מספר חשבון')} />
            </Form.Item>
            <Form.Item
              name="reference"
              label={t('documents.reference', 'מספר הפניה')}
              rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
            >
              <Input size="large" placeholder={t('documents.referencePlaceholder', 'מספר הפניה')} />
            </Form.Item>
            <Form.Item
              name="transferDate"
              label={t('documents.transferDate', 'תאריך העברה')}
              rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
            >
              <DatePicker size="large" style={{ width: '100%' }} format="DD/MM/YYYY" />
            </Form.Item>
          </>
        );

      case 'paypal':
        return (
          <>
            <Form.Item
              name="transactionId"
              label={t('documents.transactionId', 'מספר עסקה')}
              rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
            >
              <Input size="large" placeholder={t('documents.transactionIdPlaceholder', 'מספר עסקה')} />
            </Form.Item>
            <Form.Item
              name="email"
              label={t('documents.email', 'אימייל')}
            >
              <Input size="large" type="email" placeholder={t('documents.emailPlaceholder', 'כתובת אימייל')} />
            </Form.Item>
          </>
        );

      case 'payment_app':
        return (
          <>
            <Form.Item
              name="appName"
              label={t('documents.appName', 'שם האפליקציה')}
              rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
            >
              <Input size="large" placeholder={t('documents.appNamePlaceholder', 'שם האפליקציה')} />
            </Form.Item>
            <Form.Item
              name="transactionId"
              label={t('documents.transactionId', 'מספר עסקה')}
              rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
            >
              <Input size="large" placeholder={t('documents.transactionIdPlaceholder', 'מספר עסקה')} />
            </Form.Item>
          </>
        );

      case 'barter':
        return (
          <Form.Item
            name="description"
            label={t('documents.description', 'תיאור')}
            rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
          >
            <Input.TextArea 
              rows={4} 
              size="large" 
              placeholder={t('documents.barterDescriptionPlaceholder', 'תאר את הברטר')} 
            />
          </Form.Item>
        );

      case 'deductions':
        return (
          <>
            <Form.Item
              name="deductionType"
              label={t('documents.deductionType', 'סוג ניכוי')}
              rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
            >
              <Select size="large" placeholder={t('documents.selectDeductionType', 'בחר סוג ניכוי')}>
                <Select.Option value="tax">{t('documents.tax', 'מס')}</Select.Option>
                <Select.Option value="social_security">{t('documents.socialSecurity', 'ביטוח לאומי')}</Select.Option>
                <Select.Option value="health_insurance">{t('documents.healthInsurance', 'ביטוח בריאות')}</Select.Option>
                <Select.Option value="other">{t('documents.other', 'אחר')}</Select.Option>
              </Select>
            </Form.Item>
            <Form.Item
              name="description"
              label={t('documents.description', 'תיאור')}
              rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
            >
              <Input.TextArea 
                rows={4} 
                size="large" 
                placeholder={t('documents.deductionDescriptionPlaceholder', 'תאר את הניכוי')} 
              />
            </Form.Item>
          </>
        );

      default:
        return null;
    }
  };

  const getPaymentMethodLabel = (): string => {
    const labels: Record<PaymentMethod, string> = {
      cash: t('documents.cash', 'מזומן'),
      check: t('documents.check', 'שיק'),
      credit_card: t('documents.creditCard', 'אשראי'),
      bank_transfer: t('documents.bankTransfer', 'העברה בנקאית'),
      paypal: 'PayPal',
      payment_app: t('documents.paymentApp', 'אפליקציית תשלום'),
      barter: t('documents.barter', 'ברטר'),
      deductions: t('documents.deductions', 'ניכויים')
    };
    return paymentMethod ? labels[paymentMethod] : '';
  };

  return (
    <Modal
      title={
        <div style={{ textAlign: 'center' }}>
          <Text strong style={{ fontSize: 18 }}>
            {editingPayment 
              ? t('documents.editPayment', 'עריכת תשלום')
              : t('documents.addPayment', 'הוספת תשלום')} - {getPaymentMethodLabel()}
          </Text>
        </div>
      }
      open={visible}
      onCancel={onCancel}
      onOk={handleSubmit}
      okText={t('common.add', 'הוסף')}
      cancelText={t('common.cancel', 'ביטול')}
      width={600}
      destroyOnClose
      confirmLoading={isSubmitting}
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{
          paymentDate: dayjs()
        }}
      >
        <Form.Item
          name="amount"
          label={t('documents.amount', 'סכום')}
          rules={[
            { required: true, message: t('common.required', 'שדה חובה') },
            { type: 'number', min: 0.01, message: t('documents.minAmount', 'סכום חייב להיות גדול מ-0') }
          ]}
        >
          <Space.Compact style={{ width: '100%' }}>
            <InputNumber
              min={0.01}
              step={0.01}
              style={{ width: '100%' }}
              size="large"
              placeholder={remainingAmount > 0 ? remainingAmount.toFixed(2) : '0.00'}
            />
            <Button disabled style={{ pointerEvents: 'none' }} size="large">₪</Button>
          </Space.Compact>
        </Form.Item>

        <Form.Item
          name="paymentDate"
          label={t('documents.paymentDate', 'תאריך תשלום')}
        >
          <DatePicker size="large" style={{ width: '100%' }} format="DD/MM/YYYY" />
        </Form.Item>

        <Divider />

        {renderFields()}
      </Form>
    </Modal>
  );
};

