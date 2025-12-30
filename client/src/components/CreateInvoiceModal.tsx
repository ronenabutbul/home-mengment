import { useState, useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import { 
  Modal, 
  Form, 
  Steps, 
  Card, 
  Space, 
  Button, 
  App,
  Typography,
  Divider,
  Spin,
  Select,
  Input,
  InputNumber,
  DatePicker,
  Table
} from 'antd';
import { 
  FileTextOutlined, 
  UserOutlined, 
  ShoppingCartOutlined, 
  CheckCircleOutlined,
  ArrowLeftOutlined,
  ArrowRightOutlined,
  PlusOutlined,
  DeleteOutlined
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import dayjs, { Dayjs } from 'dayjs';
import { invoiceStore } from '../stores/Invoices/invoice.store';
import { customerStore } from '../stores/Customers/customer.store';
import { productServiceStore } from '../stores/ProductsServices/product-service.store';
import { userStore } from '../stores/Users/user.store';

const { Title } = Typography;

interface CreateInvoiceModalProps {
  visible: boolean;
  onCancel: () => void;
  onSuccess: () => void;
}

const getSteps = (t: any) => [
  {
    title: t('invoices.create', 'פרטי בסיס'),
    icon: <FileTextOutlined />,
  },
  {
    title: t('invoices.customer', 'לקוח'),
    icon: <UserOutlined />,
  },
  {
    title: t('invoices.items', 'פריטים'),
    icon: <ShoppingCartOutlined />,
  },
  {
    title: t('invoices.summary', 'סיכום'),
    icon: <CheckCircleOutlined />,
  },
];

interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
  vatRate?: number;
  sku?: string;
}

export const CreateInvoiceModal = observer(({ visible, onCancel, onSuccess }: CreateInvoiceModalProps) => {
  const { t } = useTranslation();
  const { message: antdMessage } = App.useApp();
  const [form] = Form.useForm();
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [items, setItems] = useState<InvoiceItem[]>([{ description: '', quantity: 1, unitPrice: 0 }]);
  
  const steps = getSteps(t);

  useEffect(() => {
    if (visible) {
      form.resetFields();
      setCurrentStep(0);
      setIsSubmitting(false);
      setItems([{ description: '', quantity: 1, unitPrice: 0 }]);
      customerStore.loadCustomers();
      productServiceStore.loadProductsServices();
      form.setFieldsValue({
        date: dayjs(),
        dueDate: dayjs().add(30, 'days')
      });
    }
  }, [visible, form]);

  const calculateTotals = () => {
    let totalAmount = 0;
    let totalVat = 0;

    items.forEach(item => {
      const itemAmount = item.quantity * item.unitPrice;
      const vatRate = item.vatRate || 17;
      const itemVat = itemAmount * (vatRate / 100);
      totalAmount += itemAmount;
      totalVat += itemVat;
    });

    return {
      totalAmount: parseFloat(totalAmount.toFixed(2)),
      totalVat: parseFloat(totalVat.toFixed(2)),
      totalWithVat: parseFloat((totalAmount + totalVat).toFixed(2))
    };
  };

  const handleSubmit = async () => {
    try {
      setIsSubmitting(true);
      const values = await form.validateFields();
      const committeeId = userStore.currentUser?.committeeId;
      
      if (!committeeId) {
        throw new Error(t('common.error', 'לא נמצא מזהה ועדה'));
      }

      const invoiceData = {
        committeeId,
        customerId: values.customerId,
        date: values.date.format('YYYY-MM-DD'),
        dueDate: values.dueDate?.format('YYYY-MM-DD'),
        description: values.description,
        items: items.filter(item => item.description && item.quantity > 0 && item.unitPrice > 0)
      };

      await invoiceStore.createInvoice(invoiceData);
      antdMessage.success(t('invoices.createSuccess', 'חשבונית נוצרה בהצלחה'));
      onSuccess();
    } catch (error: any) {
      antdMessage.error(error.message || t('common.error', 'שגיאה'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const addItem = () => {
    setItems([...items, { description: '', quantity: 1, unitPrice: 0 }]);
  };

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const updateItem = (index: number, field: keyof InvoiceItem, value: any) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    setItems(newItems);
  };

  const renderStepContent = () => {
    const totals = calculateTotals();

    switch (currentStep) {
      case 0:
        return (
          <Form form={form} layout="vertical">
            <Form.Item name="date" label={t('invoices.date', 'תאריך')} rules={[{ required: true }]}>
              <DatePicker style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="dueDate" label={t('invoices.dueDate', 'תאריך תפוגה')}>
              <DatePicker style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="description" label={t('invoices.description', 'תיאור')}>
              <Input.TextArea rows={4} />
            </Form.Item>
          </Form>
        );

      case 1:
        return (
          <Form form={form} layout="vertical">
            <Form.Item name="customerId" label={t('invoices.customer', 'לקוח')}>
              <Select placeholder={t('invoices.selectCustomer', 'בחר לקוח')} showSearch optionFilterProp="children">
                {customerStore.customers.map(customer => (
                  <Select.Option key={customer.id} value={customer.id}>
                    {customer.name} {customer.taxId ? `(${customer.taxId})` : ''}
                  </Select.Option>
                ))}
              </Select>
            </Form.Item>
          </Form>
        );

      case 2:
        return (
          <div>
            <Space style={{ marginBottom: 16 }}>
              <Button icon={<PlusOutlined />} onClick={addItem}>{t('invoices.addItem', 'הוסף פריט')}</Button>
            </Space>
            <Table
              dataSource={items.map((item, index) => ({ ...item, key: index }))}
              columns={[
                {
                  title: t('invoices.itemDescription', 'תיאור'),
                  dataIndex: 'description',
                  render: (text: string, record: any, index: number) => (
                    <Input
                      value={text}
                      onChange={(e) => updateItem(index, 'description', e.target.value)}
                      placeholder={t('invoices.itemDescription', 'תיאור הפריט')}
                    />
                  )
                },
                {
                  title: t('invoices.quantity', 'כמות'),
                  dataIndex: 'quantity',
                  render: (quantity: number, record: any, index: number) => (
                    <InputNumber
                      value={quantity}
                      onChange={(value) => updateItem(index, 'quantity', value || 1)}
                      min={0.01}
                      step={0.01}
                      style={{ width: '100%' }}
                    />
                  )
                },
                {
                  title: t('invoices.unitPrice', 'מחיר יחידה'),
                  dataIndex: 'unitPrice',
                  render: (price: number, record: any, index: number) => (
                    <InputNumber
                      value={price}
                      onChange={(value) => updateItem(index, 'unitPrice', value || 0)}
                      min={0}
                      step={0.01}
                      style={{ width: '100%' }}
                    />
                  )
                },
                {
                  title: t('invoices.vatRate', 'מע"מ %'),
                  dataIndex: 'vatRate',
                  render: (rate: number, record: any, index: number) => (
                    <InputNumber
                      value={rate || 17}
                      onChange={(value) => updateItem(index, 'vatRate', value || 17)}
                      min={0}
                      max={100}
                      step={0.01}
                      style={{ width: '100%' }}
                    />
                  )
                },
                {
                  title: t('common.actions', 'פעולות'),
                  render: (_: any, record: any, index: number) => (
                    <Button 
                      danger 
                      icon={<DeleteOutlined />} 
                      onClick={() => removeItem(index)}
                    />
                  )
                }
              ]}
              pagination={false}
            />
            <Divider />
            <div style={{ textAlign: 'right' }}>
              <p>{t('invoices.totalBeforeVat', 'סך לפני מע"מ')}: ₪{totals.totalAmount.toFixed(2)}</p>
              <p>{t('invoices.vat', 'מע"מ')}: ₪{totals.totalVat.toFixed(2)}</p>
              <p><strong>{t('invoices.total', 'סה"כ')}: ₪{totals.totalWithVat.toFixed(2)}</strong></p>
            </div>
          </div>
        );

      case 3:
        return (
          <div>
            <Card>
              <Title level={4}>{t('invoices.summary', 'סיכום חשבונית')}</Title>
              <p>{t('invoices.date', 'תאריך')}: {form.getFieldValue('date')?.format('DD/MM/YYYY')}</p>
              <p>{t('invoices.dueDate', 'תאריך תפוגה')}: {form.getFieldValue('dueDate')?.format('DD/MM/YYYY')}</p>
              {form.getFieldValue('customerId') && (
                <p>{t('invoices.customer', 'לקוח')}: {customerStore.customers.find(c => c.id === form.getFieldValue('customerId'))?.name}</p>
              )}
              <Divider />
              <p>{t('invoices.totalBeforeVat', 'סך לפני מע"מ')}: ₪{totals.totalAmount.toFixed(2)}</p>
              <p>{t('invoices.vat', 'מע"מ')}: ₪{totals.totalVat.toFixed(2)}</p>
              <p><strong>{t('invoices.total', 'סה"כ')}: ₪{totals.totalWithVat.toFixed(2)}</strong></p>
            </Card>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <Modal
      title={t('invoices.create', 'יצירת חשבונית מס')}
      open={visible}
      onCancel={onCancel}
      width={800}
      footer={[
        <Button key="cancel" onClick={onCancel}>
          {t('common.cancel', 'ביטול')}
        </Button>,
        <Button
          key="prev"
          disabled={currentStep === 0}
          icon={<ArrowLeftOutlined />}
          onClick={() => setCurrentStep(currentStep - 1)}
        >
          {t('common.previous', 'קודם')}
        </Button>,
        <Button
          key="next"
          type="primary"
          disabled={currentStep === steps.length - 1}
          onClick={() => setCurrentStep(currentStep + 1)}
        >
          {t('common.next', 'הבא')}
          <ArrowRightOutlined />
        </Button>,
        <Button
          key="submit"
          type="primary"
          loading={isSubmitting}
          disabled={currentStep !== steps.length - 1}
          onClick={handleSubmit}
        >
          {t('invoices.create', 'צור חשבונית')}
        </Button>
      ]}
    >
      <Steps current={currentStep} items={steps} />
      <Divider />
      {renderStepContent()}
    </Modal>
  );
});

