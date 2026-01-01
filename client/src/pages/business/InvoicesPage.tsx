import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { 
  Table, 
  Button, 
  Modal, 
  Form, 
  Input, 
  Space, 
  message,
  Card,
  Typography,
  Select,
  DatePicker,
  InputNumber,
  Tag,
  Popconfirm
} from 'antd';
import { 
  PlusOutlined, 
  EditOutlined, 
  DeleteOutlined,
  EyeOutlined,
  FilePdfOutlined,
  CloseCircleOutlined
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { Layout } from '../../components/Layout';
import { invoiceStore } from '../../stores/Invoices/invoice.store';
import { userStore } from '../../stores/Users/user.store';
import { customerStore } from '../../stores/Customers/customer.store';
import dayjs from 'dayjs';

const { Title } = Typography;
const { RangePicker } = DatePicker;

export const InvoicesPage = observer(() => {
  const { t } = useTranslation();
  const [modalVisible, setModalVisible] = useState(false);
  const [viewModalVisible, setViewModalVisible] = useState(false);
  const [cancelModalVisible, setCancelModalVisible] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<string | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const [form] = Form.useForm();
  const [filters, setFilters] = useState({
    status: 'all',
    paymentStatus: 'all',
    dateRange: null as [dayjs.Dayjs, dayjs.Dayjs] | null,
    customerId: undefined as string | undefined,
    search: ''
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        await invoiceStore.loadInvoices();
        await customerStore.loadCustomers();
      } catch (error) {
        console.error('Failed to load data:', error);
      }
    };
    loadData();
  }, []);

  const handleCreate = async () => {
    try {
      const values = await form.validateFields();
      const businessId = userStore.currentUser?.currentBusinessId;
      if (!businessId) {
        message.error(t('invoices.noBusinessId', 'לא נמצא מזהה עסק'));
        return;
      }

      if (editingInvoice) {
        await invoiceStore.updateInvoice(editingInvoice, {
          ...values,
          businessId,
          date: values.date?.toISOString(),
          dueDate: values.dueDate?.toISOString()
        });
        message.success(t('invoices.updateSuccess', 'חשבונית עודכנה בהצלחה'));
      } else {
        await invoiceStore.createInvoice({
          ...values,
          businessId,
          date: values.date?.toISOString(),
          dueDate: values.dueDate?.toISOString(),
          documentType: 'invoice'
        });
        message.success(t('invoices.createSuccess', 'חשבונית נוצרה בהצלחה'));
      }
      setModalVisible(false);
      form.resetFields();
      setEditingInvoice(null);
    } catch (error: any) {
      message.error(error.message || t('common.error', 'שגיאה'));
    }
  };

  const handleEdit = (invoice: any) => {
    if (invoice.status !== 'draft') {
      message.warning(t('invoices.cannotEdit', 'ניתן לערוך רק חשבוניות בטיוטה'));
      return;
    }
    setEditingInvoice(invoice.id);
    form.setFieldsValue({
      ...invoice,
      date: invoice.date ? dayjs(invoice.date) : undefined,
      dueDate: invoice.dueDate ? dayjs(invoice.dueDate) : undefined,
      customerId: invoice.customerId
    });
    setModalVisible(true);
  };

  const handleView = (invoice: any) => {
    setSelectedInvoice(invoice);
    setViewModalVisible(true);
  };

  const handleCancel = async (invoice: any) => {
    setSelectedInvoice(invoice);
    setCancelModalVisible(true);
  };

  const confirmCancel = async () => {
    if (!selectedInvoice) return;
    
    try {
      const businessId = userStore.currentUser?.currentBusinessId;
      if (!businessId) {
        message.error(t('invoices.noBusinessId', 'לא נמצא מזהה עסק'));
        return;
      }

      // Create cancellation invoice (negative amounts)
      await invoiceStore.createInvoice({
        businessId,
        customerId: selectedInvoice.customerId,
        number: 0, // Will be set by series
        date: new Date().toISOString(),
        amount: -Math.abs(selectedInvoice.amount),
        vatAmount: -Math.abs(selectedInvoice.vatAmount),
        totalAmount: -Math.abs(selectedInvoice.totalAmount),
        description: `ביטול חשבונית ${selectedInvoice.number}`,
        status: 'sent',
        paymentStatus: 'unpaid',
        documentType: 'invoice',
        cancelledDocumentId: selectedInvoice.id,
        isCancellation: true,
        cancellationDate: new Date().toISOString(),
        items: selectedInvoice.items?.map((item: any) => ({
          ...item,
          quantity: -Math.abs(item.quantity),
          unitPrice: -Math.abs(item.unitPrice),
          vatAmount: -Math.abs(item.vatAmount),
          totalAmount: -Math.abs(item.totalAmount)
        }))
      });

      // Update original invoice status
      await invoiceStore.updateInvoice(selectedInvoice.id, {
        status: 'cancelled'
      });

      message.success(t('invoices.cancelSuccess', 'חשבונית בוטלה בהצלחה'));
      setCancelModalVisible(false);
      setSelectedInvoice(null);
    } catch (error: any) {
      message.error(error.message || t('invoices.cancelError', 'שגיאה בביטול חשבונית'));
    }
  };

  const filteredInvoices = invoiceStore.invoices.filter(inv => {
    if (inv.documentType !== 'invoice') return false;
    if (filters.status !== 'all' && inv.status !== filters.status) return false;
    if (filters.paymentStatus !== 'all' && inv.paymentStatus !== filters.paymentStatus) return false;
    if (filters.customerId && inv.customerId !== filters.customerId) return false;
    if (filters.dateRange) {
      const invDate = dayjs(inv.date);
      if (invDate.isBefore(filters.dateRange[0]) || invDate.isAfter(filters.dateRange[1])) return false;
    }
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      const matchesNumber = inv.number.toString().includes(searchLower);
      const matchesCustomer = inv.customer?.name?.toLowerCase().includes(searchLower);
      if (!matchesNumber && !matchesCustomer) return false;
    }
    return true;
  });

  const columns = [
    { 
      title: t('invoices.number', 'מספר'), 
      dataIndex: 'number', 
      key: 'number',
      sorter: (a: any, b: any) => a.number - b.number
    },
    { 
      title: t('invoices.date', 'תאריך'), 
      dataIndex: 'date', 
      key: 'date',
      render: (date: Date) => dayjs(date).format('DD/MM/YYYY'),
      sorter: (a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime()
    },
    { 
      title: t('invoices.customer', 'לקוח'), 
      key: 'customer',
      render: (_: any, record: any) => record.customer?.name || '-'
    },
    { 
      title: t('invoices.amount', 'סכום'), 
      dataIndex: 'amount', 
      key: 'amount',
      render: (amount: number, record: any) => (
        <span style={{ color: record.isCancellation ? '#f5222d' : undefined }}>
          ₪{Math.abs(amount).toFixed(2)}
        </span>
      ),
      sorter: (a: any, b: any) => Math.abs(a.amount) - Math.abs(b.amount)
    },
    { 
      title: t('invoices.vat', 'מע"מ'), 
      dataIndex: 'vatAmount', 
      key: 'vatAmount',
      render: (vat: number) => `₪${Math.abs(vat).toFixed(2)}`
    },
    { 
      title: t('invoices.total', 'סך הכל'), 
      dataIndex: 'totalAmount', 
      key: 'totalAmount',
      render: (total: number, record: any) => (
        <span style={{ color: record.isCancellation ? '#f5222d' : undefined, fontWeight: 'bold' }}>
          ₪{Math.abs(total).toFixed(2)}
        </span>
      )
    },
    { 
      title: t('invoices.status', 'סטטוס'), 
      dataIndex: 'status', 
      key: 'status',
      render: (status: string, record: any) => {
        if (record.isCancellation) {
          return <Tag color="red">{t('invoices.cancellation', 'ביטול')}</Tag>;
        }
        const colors: Record<string, string> = {
          draft: 'default',
          sent: 'blue',
          paid: 'green',
          cancelled: 'red'
        };
        return <Tag color={colors[status]}>{t(`invoices.status.${status}`, status)}</Tag>;
      }
    },
    { 
      title: t('invoices.paymentStatus', 'תשלום'), 
      dataIndex: 'paymentStatus', 
      key: 'paymentStatus',
      render: (status: string) => {
        const colors: Record<string, string> = {
          unpaid: 'red',
          partial: 'orange',
          paid: 'green'
        };
        return <Tag color={colors[status]}>{t(`invoices.payment.${status}`, status)}</Tag>;
      }
    },
    {
      title: t('common.actions', 'פעולות'),
      key: 'actions',
      render: (_: any, record: any) => (
        <Space>
          <Button icon={<EyeOutlined />} onClick={() => handleView(record)} />
          {record.status === 'draft' && !record.isCancellation && (
            <Button icon={<EditOutlined />} onClick={() => handleEdit(record)} />
          )}
          {record.status !== 'cancelled' && !record.isCancellation && (
            <Popconfirm
              title={t('invoices.confirmCancel', 'האם אתה בטוח שברצונך לבטל חשבונית זו?')}
              onConfirm={() => handleCancel(record)}
              okText={t('common.yes', 'כן')}
              cancelText={t('common.no', 'לא')}
            >
              <Button danger icon={<CloseCircleOutlined />} />
            </Popconfirm>
          )}
          {record.pdfPath && (
            <Button icon={<FilePdfOutlined />} onClick={() => window.open(record.pdfPath, '_blank')} />
          )}
        </Space>
      )
    }
  ];

  return (
    <Layout>
      <Card>
        <Space style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }}>
          <Title level={2}>{t('invoices.title', 'חשבוניות מס')}</Title>
          <Button 
            type="primary" 
            icon={<PlusOutlined />}
            onClick={() => {
              setEditingInvoice(null);
              form.resetFields();
              setModalVisible(true);
            }}
          >
            {t('invoices.add', 'הוסף חשבונית')}
          </Button>
        </Space>

        <Space direction="vertical" size="middle" style={{ width: '100%', marginBottom: 16 }}>
          <Space wrap>
            <Input
              placeholder={t('invoices.search', 'חיפוש...')}
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              style={{ width: 200 }}
            />
            <Select
              value={filters.status}
              onChange={(value) => setFilters({ ...filters, status: value })}
              style={{ width: 150 }}
            >
              <Select.Option value="all">{t('common.all', 'הכל')}</Select.Option>
              <Select.Option value="draft">{t('invoices.status.draft', 'טיוטה')}</Select.Option>
              <Select.Option value="sent">{t('invoices.status.sent', 'נשלחה')}</Select.Option>
              <Select.Option value="paid">{t('invoices.status.paid', 'שולמה')}</Select.Option>
              <Select.Option value="cancelled">{t('invoices.status.cancelled', 'בוטלה')}</Select.Option>
            </Select>
            <Select
              value={filters.paymentStatus}
              onChange={(value) => setFilters({ ...filters, paymentStatus: value })}
              style={{ width: 150 }}
            >
              <Select.Option value="all">{t('common.all', 'הכל')}</Select.Option>
              <Select.Option value="unpaid">{t('invoices.payment.unpaid', 'לא שולם')}</Select.Option>
              <Select.Option value="partial">{t('invoices.payment.partial', 'חלקי')}</Select.Option>
              <Select.Option value="paid">{t('invoices.payment.paid', 'שולם')}</Select.Option>
            </Select>
            <Select
              value={filters.customerId}
              onChange={(value) => setFilters({ ...filters, customerId: value })}
              placeholder={t('invoices.filterByCustomer', 'סינון לפי לקוח')}
              allowClear
              style={{ width: 200 }}
            >
              {customerStore.customers.map(customer => (
                <Select.Option key={customer.id} value={customer.id}>
                  {customer.name}
                </Select.Option>
              ))}
            </Select>
            <RangePicker
              value={filters.dateRange}
              onChange={(dates) => setFilters({ ...filters, dateRange: dates as any })}
            />
          </Space>
        </Space>

        <Table
          dataSource={filteredInvoices}
          columns={columns}
          loading={invoiceStore.isLoading}
          rowKey="id"
          pagination={{ pageSize: 20 }}
          rowClassName={(record) => record.isCancellation ? 'cancellation-row' : ''}
        />

        <Modal
          title={editingInvoice ? t('invoices.edit', 'ערוך חשבונית') : t('invoices.add', 'הוסף חשבונית')}
          open={modalVisible}
          onCancel={() => {
            setModalVisible(false);
            setEditingInvoice(null);
            form.resetFields();
          }}
          onOk={handleCreate}
          width={800}
        >
          <Form form={form} layout="vertical">
            <Form.Item name="customerId" label={t('invoices.customer', 'לקוח')} rules={[{ required: true }]}>
              <Select placeholder={t('invoices.selectCustomer', 'בחר לקוח')}>
                {customerStore.customers.map(customer => (
                  <Select.Option key={customer.id} value={customer.id}>
                    {customer.name}
                  </Select.Option>
                ))}
              </Select>
            </Form.Item>
            <Form.Item name="date" label={t('invoices.date', 'תאריך')} rules={[{ required: true }]}>
              <DatePicker style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="dueDate" label={t('invoices.dueDate', 'תאריך תשלום')}>
              <DatePicker style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="description" label={t('invoices.description', 'תיאור')}>
              <Input.TextArea rows={3} />
            </Form.Item>
            <Form.Item name="amount" label={t('invoices.amount', 'סכום')} rules={[{ required: true }]}>
              <InputNumber min={0} step={0.01} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="vatAmount" label={t('invoices.vat', 'מע"מ')} rules={[{ required: true }]}>
              <InputNumber min={0} step={0.01} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="totalAmount" label={t('invoices.total', 'סך הכל')} rules={[{ required: true }]}>
              <InputNumber min={0} step={0.01} style={{ width: '100%' }} />
            </Form.Item>
          </Form>
        </Modal>

        <Modal
          title={t('invoices.view', 'צפייה בחשבונית')}
          open={viewModalVisible}
          onCancel={() => {
            setViewModalVisible(false);
            setSelectedInvoice(null);
          }}
          footer={[
            <Button key="close" onClick={() => setViewModalVisible(false)}>
              {t('common.close', 'סגור')}
            </Button>
          ]}
          width={800}
        >
          {selectedInvoice && (
            <div>
              <p><strong>{t('invoices.number', 'מספר')}:</strong> {selectedInvoice.number}</p>
              <p><strong>{t('invoices.date', 'תאריך')}:</strong> {dayjs(selectedInvoice.date).format('DD/MM/YYYY')}</p>
              <p><strong>{t('invoices.customer', 'לקוח')}:</strong> {selectedInvoice.customer?.name || '-'}</p>
              <p><strong>{t('invoices.amount', 'סכום')}:</strong> ₪{Math.abs(selectedInvoice.amount).toFixed(2)}</p>
              <p><strong>{t('invoices.vat', 'מע"מ')}:</strong> ₪{Math.abs(selectedInvoice.vatAmount).toFixed(2)}</p>
              <p><strong>{t('invoices.total', 'סך הכל')}:</strong> ₪{Math.abs(selectedInvoice.totalAmount).toFixed(2)}</p>
              {selectedInvoice.isCancellation && (
                <Tag color="red">{t('invoices.cancellation', 'מסמך ביטול')}</Tag>
              )}
            </div>
          )}
        </Modal>

        <Modal
          title={t('invoices.cancel', 'ביטול חשבונית')}
          open={cancelModalVisible}
          onCancel={() => {
            setCancelModalVisible(false);
            setSelectedInvoice(null);
          }}
          onOk={confirmCancel}
          okText={t('invoices.confirmCancel', 'אשר ביטול')}
          cancelText={t('common.cancel', 'ביטול')}
        >
          {selectedInvoice && (
            <div>
              <p>{t('invoices.cancelWarning', 'האם אתה בטוח שברצונך לבטל חשבונית זו?')}</p>
              <p><strong>{t('invoices.number', 'מספר')}:</strong> {selectedInvoice.number}</p>
              <p><strong>{t('invoices.total', 'סך הכל')}:</strong> ₪{selectedInvoice.totalAmount.toFixed(2)}</p>
              <p style={{ color: '#f5222d' }}>
                {t('invoices.cancelNote', 'פעולה זו תיצור חשבונית שלילית ותשנה את סטטוס החשבונית המקורית לבוטלה.')}
              </p>
            </div>
          )}
        </Modal>
      </Card>
    </Layout>
  );
});



