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

export const BusinessReceiptsPage = observer(() => {
  const { t } = useTranslation();
  const [modalVisible, setModalVisible] = useState(false);
  const [viewModalVisible, setViewModalVisible] = useState(false);
  const [cancelModalVisible, setCancelModalVisible] = useState(false);
  const [editingReceipt, setEditingReceipt] = useState<string | null>(null);
  const [selectedReceipt, setSelectedReceipt] = useState<any>(null);
  const [form] = Form.useForm();
  const [filters, setFilters] = useState({
    status: 'all',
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
        message.error(t('receipts.noBusinessId', 'לא נמצא מזהה עסק'));
        return;
      }

      if (editingReceipt) {
        await invoiceStore.updateInvoice(editingReceipt, {
          ...values,
          businessId,
          date: values.date?.toISOString(),
          documentType: 'receipt'
        });
        message.success(t('receipts.updateSuccess', 'קבלה עודכנה בהצלחה'));
      } else {
        await invoiceStore.createInvoice({
          ...values,
          businessId,
          date: values.date?.toISOString(),
          documentType: 'receipt'
        });
        message.success(t('receipts.createSuccess', 'קבלה נוצרה בהצלחה'));
      }
      setModalVisible(false);
      form.resetFields();
      setEditingReceipt(null);
    } catch (error: any) {
      message.error(error.message || t('common.error', 'שגיאה'));
    }
  };

  const handleEdit = (receipt: any) => {
    if (receipt.status !== 'draft') {
      message.warning(t('receipts.cannotEdit', 'ניתן לערוך רק קבלות בטיוטה'));
      return;
    }
    setEditingReceipt(receipt.id);
    form.setFieldsValue({
      ...receipt,
      date: receipt.date ? dayjs(receipt.date) : undefined,
      customerId: receipt.customerId
    });
    setModalVisible(true);
  };

  const handleView = (receipt: any) => {
    setSelectedReceipt(receipt);
    setViewModalVisible(true);
  };

  const handleCancel = async (receipt: any) => {
    setSelectedReceipt(receipt);
    setCancelModalVisible(true);
  };

  const confirmCancel = async () => {
    if (!selectedReceipt) return;
    
    try {
      const businessId = userStore.currentUser?.currentBusinessId;
      if (!businessId) {
        message.error(t('receipts.noBusinessId', 'לא נמצא מזהה עסק'));
        return;
      }

      // Create cancellation receipt (negative amounts)
      await invoiceStore.createInvoice({
        businessId,
        customerId: selectedReceipt.customerId,
        number: 0, // Will be set by series
        date: new Date().toISOString(),
        amount: -Math.abs(selectedReceipt.amount),
        vatAmount: -Math.abs(selectedReceipt.vatAmount || 0),
        totalAmount: -Math.abs(selectedReceipt.totalAmount),
        description: `ביטול קבלה ${selectedReceipt.number}`,
        status: 'sent',
        paymentStatus: 'unpaid',
        documentType: 'receipt',
        cancelledDocumentId: selectedReceipt.id,
        isCancellation: true,
        cancellationDate: new Date().toISOString()
      });

      // Update original receipt status
      await invoiceStore.updateInvoice(selectedReceipt.id, {
        status: 'cancelled'
      });

      message.success(t('receipts.cancelSuccess', 'קבלה בוטלה בהצלחה'));
      setCancelModalVisible(false);
      setSelectedReceipt(null);
    } catch (error: any) {
      message.error(error.message || t('receipts.cancelError', 'שגיאה בביטול קבלה'));
    }
  };

  const filteredReceipts = invoiceStore.invoices.filter(inv => {
    if (inv.documentType !== 'receipt') return false;
    if (filters.status !== 'all' && inv.status !== filters.status) return false;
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
      title: t('receipts.number', 'מספר'), 
      dataIndex: 'number', 
      key: 'number',
      sorter: (a: any, b: any) => a.number - b.number
    },
    { 
      title: t('receipts.date', 'תאריך'), 
      dataIndex: 'date', 
      key: 'date',
      render: (date: Date) => dayjs(date).format('DD/MM/YYYY'),
      sorter: (a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime()
    },
    { 
      title: t('receipts.customer', 'לקוח'), 
      key: 'customer',
      render: (_: any, record: any) => record.customer?.name || '-'
    },
    { 
      title: t('receipts.amount', 'סכום'), 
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
      title: t('receipts.total', 'סך הכל'), 
      dataIndex: 'totalAmount', 
      key: 'totalAmount',
      render: (total: number, record: any) => (
        <span style={{ color: record.isCancellation ? '#f5222d' : undefined, fontWeight: 'bold' }}>
          ₪{Math.abs(total).toFixed(2)}
        </span>
      )
    },
    { 
      title: t('receipts.status', 'סטטוס'), 
      dataIndex: 'status', 
      key: 'status',
      render: (status: string, record: any) => {
        if (record.isCancellation) {
          return <Tag color="red">{t('receipts.cancellation', 'ביטול')}</Tag>;
        }
        const colors: Record<string, string> = {
          draft: 'default',
          sent: 'blue',
          paid: 'green',
          cancelled: 'red'
        };
        return <Tag color={colors[status]}>{t(`receipts.status.${status}`, status)}</Tag>;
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
              title={t('receipts.confirmCancel', 'האם אתה בטוח שברצונך לבטל קבלה זו?')}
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
          <Title level={2}>{t('receipts.title', 'קבלות')}</Title>
          <Button 
            type="primary" 
            icon={<PlusOutlined />}
            onClick={() => {
              setEditingReceipt(null);
              form.resetFields();
              setModalVisible(true);
            }}
          >
            {t('receipts.add', 'הוסף קבלה')}
          </Button>
        </Space>

        <Space direction="vertical" size="middle" style={{ width: '100%', marginBottom: 16 }}>
          <Space wrap>
            <Input
              placeholder={t('receipts.search', 'חיפוש...')}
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
              <Select.Option value="draft">{t('receipts.status.draft', 'טיוטה')}</Select.Option>
              <Select.Option value="sent">{t('receipts.status.sent', 'נשלחה')}</Select.Option>
              <Select.Option value="paid">{t('receipts.status.paid', 'שולמה')}</Select.Option>
              <Select.Option value="cancelled">{t('receipts.status.cancelled', 'בוטלה')}</Select.Option>
            </Select>
            <Select
              value={filters.customerId}
              onChange={(value) => setFilters({ ...filters, customerId: value })}
              placeholder={t('receipts.filterByCustomer', 'סינון לפי לקוח')}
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
          dataSource={filteredReceipts}
          columns={columns}
          loading={invoiceStore.isLoading}
          rowKey="id"
          pagination={{ pageSize: 20 }}
          rowClassName={(record) => record.isCancellation ? 'cancellation-row' : ''}
        />

        <Modal
          title={editingReceipt ? t('receipts.edit', 'ערוך קבלה') : t('receipts.add', 'הוסף קבלה')}
          open={modalVisible}
          onCancel={() => {
            setModalVisible(false);
            setEditingReceipt(null);
            form.resetFields();
          }}
          onOk={handleCreate}
          width={800}
        >
          <Form form={form} layout="vertical">
            <Form.Item name="customerId" label={t('receipts.customer', 'לקוח')} rules={[{ required: true }]}>
              <Select placeholder={t('receipts.selectCustomer', 'בחר לקוח')}>
                {customerStore.customers.map(customer => (
                  <Select.Option key={customer.id} value={customer.id}>
                    {customer.name}
                  </Select.Option>
                ))}
              </Select>
            </Form.Item>
            <Form.Item name="date" label={t('receipts.date', 'תאריך')} rules={[{ required: true }]}>
              <DatePicker style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="description" label={t('receipts.description', 'תיאור')}>
              <Input.TextArea rows={3} />
            </Form.Item>
            <Form.Item name="amount" label={t('receipts.amount', 'סכום')} rules={[{ required: true }]}>
              <InputNumber min={0} step={0.01} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="vatAmount" label={t('receipts.vat', 'מע"מ')}>
              <InputNumber min={0} step={0.01} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="totalAmount" label={t('receipts.total', 'סך הכל')} rules={[{ required: true }]}>
              <InputNumber min={0} step={0.01} style={{ width: '100%' }} />
            </Form.Item>
          </Form>
        </Modal>

        <Modal
          title={t('receipts.view', 'צפייה בקבלה')}
          open={viewModalVisible}
          onCancel={() => {
            setViewModalVisible(false);
            setSelectedReceipt(null);
          }}
          footer={[
            <Button key="close" onClick={() => setViewModalVisible(false)}>
              {t('common.close', 'סגור')}
            </Button>
          ]}
          width={800}
        >
          {selectedReceipt && (
            <div>
              <p><strong>{t('receipts.number', 'מספר')}:</strong> {selectedReceipt.number}</p>
              <p><strong>{t('receipts.date', 'תאריך')}:</strong> {dayjs(selectedReceipt.date).format('DD/MM/YYYY')}</p>
              <p><strong>{t('receipts.customer', 'לקוח')}:</strong> {selectedReceipt.customer?.name || '-'}</p>
              <p><strong>{t('receipts.amount', 'סכום')}:</strong> ₪{Math.abs(selectedReceipt.amount).toFixed(2)}</p>
              <p><strong>{t('receipts.total', 'סך הכל')}:</strong> ₪{Math.abs(selectedReceipt.totalAmount).toFixed(2)}</p>
              {selectedReceipt.isCancellation && (
                <Tag color="red">{t('receipts.cancellation', 'מסמך ביטול')}</Tag>
              )}
            </div>
          )}
        </Modal>

        <Modal
          title={t('receipts.cancel', 'ביטול קבלה')}
          open={cancelModalVisible}
          onCancel={() => {
            setCancelModalVisible(false);
            setSelectedReceipt(null);
          }}
          onOk={confirmCancel}
          okText={t('receipts.confirmCancel', 'אשר ביטול')}
          cancelText={t('common.cancel', 'ביטול')}
        >
          {selectedReceipt && (
            <div>
              <p>{t('receipts.cancelWarning', 'האם אתה בטוח שברצונך לבטל קבלה זו?')}</p>
              <p><strong>{t('receipts.number', 'מספר')}:</strong> {selectedReceipt.number}</p>
              <p><strong>{t('receipts.total', 'סך הכל')}:</strong> ₪{selectedReceipt.totalAmount.toFixed(2)}</p>
              <p style={{ color: '#f5222d' }}>
                {t('receipts.cancelNote', 'פעולה זו תיצור קבלה שלילית ותשנה את סטטוס הקבלה המקורית לבוטלה.')}
              </p>
            </div>
          )}
        </Modal>
      </Card>
    </Layout>
  );
});



