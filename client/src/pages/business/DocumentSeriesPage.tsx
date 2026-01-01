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
  InputNumber,
  Tag,
  Switch
} from 'antd';
import { 
  PlusOutlined, 
  EditOutlined, 
  DeleteOutlined
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { Layout } from '../../components/Layout';
import { documentSeriesStore } from '../../stores/DocumentSeries/document-series.store';
import { userStore } from '../../stores/Users/user.store';

const { Title } = Typography;

export const DocumentSeriesPage = observer(() => {
  const { t } = useTranslation();
  const [modalVisible, setModalVisible] = useState(false);
  const [editingSeries, setEditingSeries] = useState<string | null>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    documentSeriesStore.loadDocumentSeries();
  }, []);

  const handleCreate = async () => {
    try {
      const values = await form.validateFields();
      const businessId = userStore.currentUser?.currentBusinessId;
      if (!businessId) {
        message.error(t('documentSeries.noBusinessId', 'לא נמצא מזהה עסק'));
        return;
      }

      if (editingSeries) {
        await documentSeriesStore.updateDocumentSeries(editingSeries, {
          ...values,
          businessId
        });
        message.success(t('documentSeries.updateSuccess', 'סדרת מסמכים עודכנה בהצלחה'));
      } else {
        await documentSeriesStore.createDocumentSeries({
          ...values,
          businessId
        });
        message.success(t('documentSeries.createSuccess', 'סדרת מסמכים נוצרה בהצלחה'));
      }
      setModalVisible(false);
      form.resetFields();
      setEditingSeries(null);
    } catch (error: any) {
      message.error(error.message || t('common.error', 'שגיאה'));
    }
  };

  const handleEdit = (series: any) => {
    setEditingSeries(series.id);
    form.setFieldsValue(series);
    setModalVisible(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await documentSeriesStore.deleteDocumentSeries(id);
      message.success(t('documentSeries.deleteSuccess', 'סדרת מסמכים נמחקה בהצלחה'));
    } catch (error: any) {
      message.error(t('documentSeries.deleteError', 'שגיאה במחיקת סדרת מסמכים'));
    }
  };

  const filteredSeries = (documentSeriesStore.series || []).filter(
    s => s.businessId === userStore.currentUser?.currentBusinessId
  );

  const columns = [
    { 
      title: t('documentSeries.seriesName', 'שם סדרה'), 
      dataIndex: 'seriesName', 
      key: 'seriesName',
      sorter: (a: any, b: any) => a.seriesName.localeCompare(b.seriesName)
    },
    { 
      title: t('documentSeries.documentType', 'סוג מסמך'), 
      dataIndex: 'documentType', 
      key: 'documentType',
      render: (type: string) => {
        const labels: Record<string, string> = {
          receipt: t('documentSeries.type.receipt', 'קבלה'),
          invoice: t('documentSeries.type.invoice', 'חשבונית מס'),
          invoice_receipt: t('documentSeries.type.invoiceReceipt', 'חשבונית מס קבלה'),
          credit_note: t('documentSeries.type.creditNote', 'הערת זיכוי'),
          business_document: t('documentSeries.type.businessDocument', 'מסמך עסקי')
        };
        return labels[type] || type;
      }
    },
    { 
      title: t('documentSeries.prefix', 'קידומת'), 
      dataIndex: 'prefix', 
      key: 'prefix',
      render: (prefix: string) => prefix || '-'
    },
    { 
      title: t('documentSeries.currentNumber', 'מספר נוכחי'), 
      dataIndex: 'currentNumber', 
      key: 'currentNumber'
    },
    { 
      title: t('documentSeries.startNumber', 'מספר התחלה'), 
      dataIndex: 'startNumber', 
      key: 'startNumber'
    },
    { 
      title: t('documentSeries.isActive', 'פעיל'), 
      dataIndex: 'isActive', 
      key: 'isActive',
      render: (isActive: boolean) => (
        <Tag color={isActive ? 'green' : 'red'}>
          {isActive ? t('common.yes', 'כן') : t('common.no', 'לא')}
        </Tag>
      )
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

  return (
    <Layout>
      <Card>
        <Space style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }}>
          <Title level={2}>{t('documentSeries.title', 'סדרות מסמכים')}</Title>
          <Button 
            type="primary" 
            icon={<PlusOutlined />}
            onClick={() => {
              setEditingSeries(null);
              form.resetFields();
              setModalVisible(true);
            }}
          >
            {t('documentSeries.add', 'הוסף סדרת מסמכים')}
          </Button>
        </Space>

        <Table
          dataSource={filteredSeries}
          columns={columns}
          loading={documentSeriesStore.isLoading}
          rowKey="id"
          pagination={{ pageSize: 20 }}
        />

        <Modal
          title={editingSeries ? t('documentSeries.edit', 'ערוך סדרת מסמכים') : t('documentSeries.add', 'הוסף סדרת מסמכים')}
          open={modalVisible}
          onCancel={() => {
            setModalVisible(false);
            setEditingSeries(null);
            form.resetFields();
          }}
          onOk={handleCreate}
          width={600}
        >
          <Form form={form} layout="vertical">
            <Form.Item name="seriesName" label={t('documentSeries.seriesName', 'שם סדרה')} rules={[{ required: true }]}>
              <Input placeholder={t('documentSeries.enterSeriesName', 'הכנס שם סדרה')} />
            </Form.Item>
            <Form.Item name="documentType" label={t('documentSeries.documentType', 'סוג מסמך')} rules={[{ required: true }]}>
              <Select>
                <Select.Option value="receipt">{t('documentSeries.type.receipt', 'קבלה')}</Select.Option>
                <Select.Option value="invoice">{t('documentSeries.type.invoice', 'חשבונית מס')}</Select.Option>
                <Select.Option value="invoice_receipt">{t('documentSeries.type.invoiceReceipt', 'חשבונית מס קבלה')}</Select.Option>
                <Select.Option value="credit_note">{t('documentSeries.type.creditNote', 'הערת זיכוי')}</Select.Option>
                <Select.Option value="business_document">{t('documentSeries.type.businessDocument', 'מסמך עסקי')}</Select.Option>
              </Select>
            </Form.Item>
            <Form.Item name="prefix" label={t('documentSeries.prefix', 'קידומת')}>
              <Input placeholder={t('documentSeries.enterPrefix', 'הכנס קידומת (אופציונלי)')} />
            </Form.Item>
            <Form.Item name="startNumber" label={t('documentSeries.startNumber', 'מספר התחלה')} rules={[{ required: true }]}>
              <InputNumber min={1} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="currentNumber" label={t('documentSeries.currentNumber', 'מספר נוכחי')} rules={[{ required: true }]}>
              <InputNumber min={0} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="isActive" label={t('documentSeries.isActive', 'פעיל')} valuePropName="checked">
              <Switch />
            </Form.Item>
          </Form>
        </Modal>
      </Card>
    </Layout>
  );
});



