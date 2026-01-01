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

export const InvoiceReceiptsPage = observer(() => {
  const { t } = useTranslation();
  const [modalVisible, setModalVisible] = useState(false);
  const [viewModalVisible, setViewModalVisible] = useState(false);
  const [cancelModalVisible, setCancelModalVisible] = useState(false);
  const [editingInvoiceReceipt, setEditingInvoiceReceipt] = useState<string | null>(null);
  const [selectedInvoiceReceipt, setSelectedInvoiceReceipt] = useState<any>(null);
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
        message.error(t('invoiceReceipts.noBusinessId', 'לא נמצא מזהה עסק'));
        return;
      }

      if (editingInvoiceReceipt) {
        await invoiceStore.updateInvoice(editingInvoiceReceipt, {
          ...values,
          businessId,
          date: values.date?.toISOString(),
          dueDate: values.dueDate?.toISOString(),
          documentType: 'invoice_receipt'
        });
        message.success(t('invoiceReceipts.updateSuccess', 'חשבונית מס קבלה עודכנה בהצלחה'));
      } else {
        await invoiceStore.createInvoice({
          ...values,
          businessId,
          date: values.date?.toISOString(),
          dueDate: values.dueDate?.toISOString(),
          documentType: 'invoice_receipt'
        });
        message.success(t('invoiceReceipts.createSuccess', 'חשבונית מס קבלה נוצרה בהצלחה'));
      }
      setModalVisible(false);
      form.resetFields();
      setEditingInvoiceReceipt(null);
    } catch (error: any) {
      message.error(error.message || t('common.error', 'שגיאה'));
    }
  };

  const handleEdit = (invoiceReceipt: any) => {
    if (invoiceReceipt.status !== 'draft') {
      message.warning(t('invoiceReceipts.cannotEdit', 'ניתן לערוך רק חשבוניות מס קבלה בטיוטה'));
      return;
    }
    setEditingInvoiceReceipt(invoiceReceipt.id);
    form.setFieldsValue({
      ...invoiceReceipt,
      date: invoiceReceipt.date ? dayjs(invoiceReceipt.date) : undefined,
      dueDate: invoiceReceipt.dueDate ? dayjs(invoiceReceipt.dueDate) : undefined,
      customerId: invoiceReceipt.customerId
    });
    setModalVisible(true);
  };

  const handleView = (invoiceReceipt: any) => {
    setSelectedInvoiceReceipt(invoiceReceipt);
    setViewModalVisible(true);
  };

  const handleCancel = async (invoiceReceipt: any) => {
    setSelectedInvoiceReceipt(invoiceReceipt);
    setCancelModalVisible(true);
  };

  const confirmCancel = async () => {
    if (!selectedInvoiceReceipt) return;
    
    try {
      const businessId = userStore.currentUser?.currentBusinessId;
      if (!businessId) {
        message.error(t('invoiceReceipts.noBusinessId', 'לא נמצא מזהה עסק'));
        return;
      }

      // Create cancellation invoice receipt (negative amounts)
      await invoiceStore.createInvoice({
        businessId,
        customerId: selectedInvoiceReceipt.customerId,
        number: 0, // Will be set by series
        date: new Date().toISOString(),
        amount: -Math.abs(selectedInvoiceReceipt.amount),
        vatAmount: -Math.abs(selectedInvoiceReceipt.vatAmount),
        totalAmount: -Math.abs(selectedInvoiceReceipt.totalAmount),
        description: `ביטול חשבונית מס קבלה ${selectedInvoiceReceipt.number}`,
        status: 'sent',
        paymentStatus: 'unpaid',
        documentType: 'invoice_receipt',
        cancelledDocumentId: selectedInvoiceReceipt.id,
        isCancellation: true,
        cancellationDate: new Date().toISOString(),
        items: selectedInvoiceReceipt.items?.map((item: any) => ({
          ...item,
          quantity: -Math.abs(item.quantity),
          unitPrice: -Math.abs(item.unitPrice),
          vatAmount: -Math.abs(item.vatAmount),
          totalAmount: -Math.abs(item.totalAmount)
        }))
      });

      // Update original invoice receipt status
      await invoiceStore.updateInvoice(selectedInvoiceReceipt.id, {
        status: 'cancelled'
      });

      message.success(t('invoiceReceipts.cancelSuccess', 'חשבונית מס קבלה בוטלה בהצלחה'));
      setCancelModalVisible(false);
      setSelectedInvoiceReceipt(null);
    } catch (error: any) {
      message.error(error.message || t('invoiceReceipts.cancelError', 'שגיאה בביטול חשבונית מס קבלה'));
    }
  };

  const filteredInvoiceReceipts = invoiceStore.invoices.filter(inv => {
    if (inv.documentType !== 'invoice_receipt') return false;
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
      title: t('invoiceReceipts.number', 'מספר'), 
      dataIndex: 'number', 
      key: 'number',
      sorter: (a: any, b: any) => a.number - b.number
    },
    { 
      title: t('invoiceReceipts.date', 'תאריך'), 
      dataIndex: 'date', 
      key: 'date',
      render: (date: Date) => dayjs(date).format('DD/MM/YYYY'),
      sorter: (a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime()
    },
    { 
      title: t('invoiceReceipts.customer', 'לקוח'), 
      key: 'customer',
      render: (_: any, record: any) => record.customer?.name || '-'
    },
    { 
      title: t('invoiceReceipts.amount', 'סכום'), 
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
      title: t('invoiceReceipts.vat', 'מע"מ'), 
      dataIndex: 'vatAmount', 
      key: 'vatAmount',
      render: (vat: number) => `₪${Math.abs(vat).toFixed(2)}`
    },
    { 
      title: t('invoiceReceipts.total', 'סך הכל'), 
      dataIndex: 'totalAmount', 
      key: 'totalAmount',
      render: (total: number, record: any) => (
        <span style={{ color: record.isCancellation ? '#f5222d' : undefined, fontWeight: 'bold' }}>
          ₪{Math.abs(total).toFixed(2)}
        </span>
      )
    },
    { 
      title: t('invoiceReceipts.status', 'סטטוס'), 
      dataIndex: 'status', 
      key: 'status',
      render: (status: string, record: any) => {
        if (record.isCancellation) {
          return <Tag color="red">{t('invoiceReceipts.cancellation', 'ביטול')}</Tag>;
        }
        const colors: Record<string, string> = {
          draft: 'default',
          sent: 'blue',
          paid: 'green',
          cancelled: 'red'
        };
        return <Tag color={colors[status]}>{t(`invoiceReceipts.status.${status}`, status)}</Tag>;
      }
    },
    { 
      title: t('invoiceReceipts.paymentStatus', 'תשלום'), 
      dataIndex: 'paymentStatus', 
      key: 'paymentStatus',
      render: (status: string) => {
        const colors: Record<string, string> = {
          unpaid: 'red',
          partial: 'orange',
          paid: 'green'
        };
        return <Tag color={colors[status]}>{t(`invoiceReceipts.payment.${status}`, status)}</Tag>;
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
              title={t('invoiceReceipts.confirmCancel', 'האם אתה בטוח שברצונך לבטל חשבונית מס קבלה זו?')}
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
          <Title level={2}>{t('invoiceReceipts.title', 'חשבוניות מס קבלה')}</Title>
          <Button 
            type="primary" 
            icon={<PlusOutlined />}
            onClick={() => {
              setEditingInvoiceReceipt(null);
              form.resetFields();
              setModalVisible(true);
            }}
          >
            {t('invoiceReceipts.add', 'הוסף חשבונית מס קבלה')}
          </Button>
        </Space>

        <Space direction="vertical" size="middle" style={{ width: '100%', marginBottom: 16 }}>
          <Space wrap>
            <Input
              placeholder={t('invoiceReceipts.search', 'חיפוש...')}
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
              <Select.Option value="draft">{t('invoiceReceipts.status.draft', 'טיוטה')}</Select.Option>
              <Select.Option value="sent">{t('invoiceReceipts.status.sent', 'נשלחה')}</Select.Option>
              <Select.Option value="paid">{t('invoiceReceipts.status.paid', 'שולמה')}</Select.Option>
              <Select.Option value="cancelled">{t('invoiceReceipts.status.cancelled', 'בוטלה')}</Select.Option>
            </Select>
            <Select
              value={filters.paymentStatus}
              onChange={(value) => setFilters({ ...filters, paymentStatus: value })}
              style={{ width: 150 }}
            >
              <Select.Option value="all">{t('common.all', 'הכל')}</Select.Option>
              <Select.Option value="unpaid">{t('invoiceReceipts.payment.unpaid', 'לא שולם')}</Select.Option>
              <Select.Option value="partial">{t('invoiceReceipts.payment.partial', 'חלקי')}</Select.Option>
              <Select.Option value="paid">{t('invoiceReceipts.payment.paid', 'שולם')}</Select.Option>
            </Select>
            <Select
              value={filters.customerId}
              onChange={(value) => setFilters({ ...filters, customerId: value })}
              placeholder={t('invoiceReceipts.filterByCustomer', 'סינון לפי לקוח')}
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
          dataSource={filteredInvoiceReceipts}
          columns={columns}
          loading={invoiceStore.isLoading}
          rowKey="id"
          pagination={{ pageSize: 20 }}
          rowClassName={(record) => record.isCancellation ? 'cancellation-row' : ''}
        />

        <Modal
          title={editingInvoiceReceipt ? t('invoiceReceipts.edit', 'ערוך חשבונית מס קבלה') : t('invoiceReceipts.add', 'הוסף חשבונית מס קבלה')}
          open={modalVisible}
          onCancel={() => {
            setModalVisible(false);
            setEditingInvoiceReceipt(null);
            form.resetFields();
          }}
          onOk={handleCreate}
          width={800}
        >
          <Form form={form} layout="vertical">
            <Form.Item name="customerId" label={t('invoiceReceipts.customer', 'לקוח')} rules={[{ required: true }]}>
              <Select placeholder={t('invoiceReceipts.selectCustomer', 'בחר לקוח')}>
                {customerStore.customers.map(customer => (
                  <Select.Option key={customer.id} value={customer.id}>
                    {customer.name}
                  </Select.Option>
                ))}
              </Select>
            </Form.Item>
            <Form.Item name="date" label={t('invoiceReceipts.date', 'תאריך')} rules={[{ required: true }]}>
              <DatePicker style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="dueDate" label={t('invoiceReceipts.dueDate', 'תאריך תשלום')}>
              <DatePicker style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="description" label={t('invoiceReceipts.description', 'תיאור')}>
              <Input.TextArea rows={3} />
            </Form.Item>
            <Form.Item name="amount" label={t('invoiceReceipts.amount', 'סכום')} rules={[{ required: true }]}>
              <InputNumber min={0} step={0.01} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="vatAmount" label={t('invoiceReceipts.vat', 'מע"מ')} rules={[{ required: true }]}>
              <InputNumber min={0} step={0.01} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="totalAmount" label={t('invoiceReceipts.total', 'סך הכל')} rules={[{ required: true }]}>
              <InputNumber min={0} step={0.01} style={{ width: '100%' }} />
            </Form.Item>
          </Form>
        </Modal>

        <Modal
          title={t('invoiceReceipts.view', 'צפייה בחשבונית מס קבלה')}
          open={viewModalVisible}
          onCancel={() => {
            setViewModalVisible(false);
            setSelectedInvoiceReceipt(null);
          }}
          footer={[
            <Button key="close" onClick={() => setViewModalVisible(false)}>
              {t('common.close', 'סגור')}
            </Button>
          ]}
          width={800}
        >
          {selectedInvoiceReceipt && (
            <div>
              <p><strong>{t('invoiceReceipts.number', 'מספר')}:</strong> {selectedInvoiceReceipt.number}</p>
              <p><strong>{t('invoiceReceipts.date', 'תאריך')}:</strong> {dayjs(selectedInvoiceReceipt.date).format('DD/MM/YYYY')}</p>
              <p><strong>{t('invoiceReceipts.customer', 'לקוח')}:</strong> {selectedInvoiceReceipt.customer?.name || '-'}</p>
              <p><strong>{t('invoiceReceipts.amount', 'סכום')}:</strong> ₪{Math.abs(selectedInvoiceReceipt.amount).toFixed(2)}</p>
              <p><strong>{t('invoiceReceipts.vat', 'מע"מ')}:</strong> ₪{Math.abs(selectedInvoiceReceipt.vatAmount).toFixed(2)}</p>
              <p><strong>{t('invoiceReceipts.total', 'סך הכל')}:</strong> ₪{Math.abs(selectedInvoiceReceipt.totalAmount).toFixed(2)}</p>
              {selectedInvoiceReceipt.isCancellation && (
                <Tag color="red">{t('invoiceReceipts.cancellation', 'מסמך ביטול')}</Tag>
              )}
            </div>
          )}
        </Modal>

        <Modal
          title={t('invoiceReceipts.cancel', 'ביטול חשבונית מס קבלה')}
          open={cancelModalVisible}
          onCancel={() => {
            setCancelModalVisible(false);
            setSelectedInvoiceReceipt(null);
          }}
          onOk={confirmCancel}
          okText={t('invoiceReceipts.confirmCancel', 'אשר ביטול')}
          cancelText={t('common.cancel', 'ביטול')}
        >
          {selectedInvoiceReceipt && (
            <div>
              <p>{t('invoiceReceipts.cancelWarning', 'האם אתה בטוח שברצונך לבטל חשבונית מס קבלה זו?')}</p>
              <p><strong>{t('invoiceReceipts.number', 'מספר')}:</strong> {selectedInvoiceReceipt.number}</p>
              <p><strong>{t('invoiceReceipts.total', 'סך הכל')}:</strong> ₪{selectedInvoiceReceipt.totalAmount.toFixed(2)}</p>
              <p style={{ color: '#f5222d' }}>
                {t('invoiceReceipts.cancelNote', 'פעולה זו תיצור חשבונית מס קבלה שלילית ותשנה את סטטוס החשבונית המקורית לבוטלה.')}
              </p>
            </div>
          )}
        </Modal>
      </Card>
    </Layout>
  );
});



