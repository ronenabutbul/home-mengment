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
  Tag
} from 'antd';
import { 
  PlusOutlined, 
  EditOutlined, 
  DeleteOutlined
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { Layout } from '../../components/Layout';
import { allocationNumberStore } from '../../stores/AllocationNumbers/allocation-number.store';
import { userStore } from '../../stores/Users/user.store';
import { invoiceStore } from '../../stores/Invoices/invoice.store';
import dayjs from 'dayjs';

const { Title } = Typography;

export const AllocationNumbersPage = observer(() => {
  const { t } = useTranslation();
  const [modalVisible, setModalVisible] = useState(false);
  const [editingAllocationNumber, setEditingAllocationNumber] = useState<string | null>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    const loadData = async () => {
      try {
        await allocationNumberStore.loadAllocationNumbers();
        await invoiceStore.loadInvoices();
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
        message.error(t('allocationNumbers.noBusinessId', 'לא נמצא מזהה עסק'));
        return;
      }

      if (editingAllocationNumber) {
        await allocationNumberStore.updateAllocationNumber(editingAllocationNumber, {
          ...values,
          businessId,
          issueDate: values.issueDate?.toISOString(),
          expiryDate: values.expiryDate?.toISOString()
        });
        message.success(t('allocationNumbers.updateSuccess', 'מספר הקצאה עודכן בהצלחה'));
      } else {
        await allocationNumberStore.createAllocationNumber({
          ...values,
          businessId,
          issueDate: values.issueDate?.toISOString(),
          expiryDate: values.expiryDate?.toISOString()
        });
        message.success(t('allocationNumbers.createSuccess', 'מספר הקצאה נוצר בהצלחה'));
      }
      setModalVisible(false);
      form.resetFields();
      setEditingAllocationNumber(null);
    } catch (error: any) {
      message.error(error.message || t('common.error', 'שגיאה'));
    }
  };

  const handleEdit = (allocationNumber: any) => {
    setEditingAllocationNumber(allocationNumber.id);
    form.setFieldsValue({
      ...allocationNumber,
      issueDate: allocationNumber.issueDate ? dayjs(allocationNumber.issueDate) : undefined,
      expiryDate: allocationNumber.expiryDate ? dayjs(allocationNumber.expiryDate) : undefined,
      invoiceId: allocationNumber.invoiceId
    });
    setModalVisible(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await allocationNumberStore.deleteAllocationNumber(id);
      message.success(t('allocationNumbers.deleteSuccess', 'מספר הקצאה נמחק בהצלחה'));
    } catch (error: any) {
      message.error(t('allocationNumbers.deleteError', 'שגיאה במחיקת מספר הקצאה'));
    }
  };

  const columns = [
    { 
      title: t('allocationNumbers.allocationNumber', 'מספר הקצאה'), 
      dataIndex: 'allocationNumber', 
      key: 'allocationNumber',
      sorter: (a: any, b: any) => a.allocationNumber.localeCompare(b.allocationNumber)
    },
    { 
      title: t('allocationNumbers.issueDate', 'תאריך הנפקה'), 
      dataIndex: 'issueDate', 
      key: 'issueDate',
      render: (date: Date) => dayjs(date).format('DD/MM/YYYY'),
      sorter: (a: any, b: any) => new Date(a.issueDate).getTime() - new Date(b.issueDate).getTime()
    },
    { 
      title: t('allocationNumbers.expiryDate', 'תאריך תפוגה'), 
      dataIndex: 'expiryDate', 
      key: 'expiryDate',
      render: (date: Date | undefined) => date ? dayjs(date).format('DD/MM/YYYY') : '-'
    },
    { 
      title: t('allocationNumbers.invoice', 'חשבונית'), 
      key: 'invoice',
      render: (_: any, record: any) => {
        if (record.invoice) {
          return `#${record.invoice.number} - ₪${record.invoice.totalAmount.toFixed(2)}`;
        }
        return '-';
      }
    },
    { 
      title: t('allocationNumbers.status', 'סטטוס'), 
      dataIndex: 'status', 
      key: 'status',
      render: (status: string) => {
        const colors: Record<string, string> = {
          active: 'green',
          used: 'blue',
          expired: 'orange',
          cancelled: 'red'
        };
        return <Tag color={colors[status]}>{t(`allocationNumbers.status.${status}`, status)}</Tag>;
      }
    },
    {
      title: t('common.actions', 'פעולות'),
      key: 'actions',
      render: (_: any, record: any) => (
        <Space>
          <Button icon={<EditOutlined />} onClick={() => handleEdit(record)} />
          <Button 
            danger 
            icon={<DeleteOutlined />} 
            onClick={() => handleDelete(record.id)} 
          />
        </Space>
      )
    }
  ];

  const availableInvoices = invoiceStore.invoices.filter(
    inv => inv.documentType === 'invoice' && !inv.isCancellation && inv.status !== 'cancelled'
  );

  return (
    <Layout>
      <Card>
        <Space style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }}>
          <Title level={2}>{t('allocationNumbers.title', 'מספרי הקצאה')}</Title>
          <Button 
            type="primary" 
            icon={<PlusOutlined />}
            onClick={() => {
              setEditingAllocationNumber(null);
              form.resetFields();
              setModalVisible(true);
            }}
          >
            {t('allocationNumbers.add', 'הוסף מספר הקצאה')}
          </Button>
        </Space>

        <Table
          dataSource={allocationNumberStore.allocationNumbers}
          columns={columns}
          loading={allocationNumberStore.isLoading}
          rowKey="id"
          pagination={{ pageSize: 20 }}
        />

        <Modal
          title={editingAllocationNumber ? t('allocationNumbers.edit', 'ערוך מספר הקצאה') : t('allocationNumbers.add', 'הוסף מספר הקצאה')}
          open={modalVisible}
          onCancel={() => {
            setModalVisible(false);
            setEditingAllocationNumber(null);
            form.resetFields();
          }}
          onOk={handleCreate}
          width={600}
        >
          <Form form={form} layout="vertical">
            <Form.Item name="allocationNumber" label={t('allocationNumbers.allocationNumber', 'מספר הקצאה')} rules={[{ required: true }]}>
              <Input placeholder={t('allocationNumbers.enterAllocationNumber', 'הכנס מספר הקצאה')} />
            </Form.Item>
            <Form.Item name="issueDate" label={t('allocationNumbers.issueDate', 'תאריך הנפקה')} rules={[{ required: true }]}>
              <DatePicker style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="expiryDate" label={t('allocationNumbers.expiryDate', 'תאריך תפוגה')}>
              <DatePicker style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="invoiceId" label={t('allocationNumbers.invoice', 'חשבונית')}>
              <Select placeholder={t('allocationNumbers.selectInvoice', 'בחר חשבונית')} allowClear>
                {availableInvoices.map(invoice => (
                  <Select.Option key={invoice.id} value={invoice.id}>
                    #{invoice.number} - {dayjs(invoice.date).format('DD/MM/YYYY')} - ₪{invoice.totalAmount.toFixed(2)}
                  </Select.Option>
                ))}
              </Select>
            </Form.Item>
            <Form.Item name="status" label={t('allocationNumbers.status', 'סטטוס')} rules={[{ required: true }]}>
              <Select>
                <Select.Option value="active">{t('allocationNumbers.status.active', 'פעיל')}</Select.Option>
                <Select.Option value="used">{t('allocationNumbers.status.used', 'משומש')}</Select.Option>
                <Select.Option value="expired">{t('allocationNumbers.status.expired', 'פג תוקף')}</Select.Option>
                <Select.Option value="cancelled">{t('allocationNumbers.status.cancelled', 'בוטל')}</Select.Option>
              </Select>
            </Form.Item>
            <Form.Item name="notes" label={t('allocationNumbers.notes', 'הערות')}>
              <Input.TextArea rows={3} />
            </Form.Item>
          </Form>
        </Modal>
      </Card>
    </Layout>
  );
});



