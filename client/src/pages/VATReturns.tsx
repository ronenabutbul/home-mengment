import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { 
  Table, 
  Button, 
  Modal, 
  Form, 
  Select,
  InputNumber,
  Space, 
  message,
  Card,
  Typography,
  DatePicker
} from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import dayjs, { Dayjs } from 'dayjs';
import { useTranslation } from 'react-i18next';
import { Layout } from '../components/Layout';
import { vatStore } from '../stores/VAT/vat.store';
import { userStore } from '../stores/Users/user.store';

const { Title } = Typography;

export const VATReturnPage = observer(() => {
  const { t } = useTranslation();
  const [modalVisible, setModalVisible] = useState(false);
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    vatStore.loadVATReturns();
  }, []);

  const handleGenerate = async () => {
    try {
      const values = await form.validateFields();
      const businessId = userStore.currentUser?.currentBusinessId;
      if (!businessId) {
        message.error(t('vat.noBusinessId', 'לא נמצא מזהה עסק'));
        return;
      }

      setLoading(true);
      await vatStore.generateReturn(businessId, {
        type: values.periodType,
        month: values.periodMonth,
        year: values.periodYear,
        quarter: values.periodQuarter
      });
      message.success(t('vat.createSuccess', 'דיווח מע"מ נוצר בהצלחה'));
      setModalVisible(false);
      form.resetFields();
    } catch (error: any) {
      message.error(error.message || t('vat.createError', 'שגיאה ביצירת דיווח מע"מ'));
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { 
      title: t('vat.period', 'תקופה'), 
      key: 'period',
      render: (_: any, record: any) => {
        if (record.periodType === 'monthly') {
          return `${record.periodMonth}/${record.periodYear}`;
        } else if (record.periodType === 'quarterly') {
          return `${t('vat.periodQuarter', 'רבעון')} ${record.periodQuarter}/${record.periodYear}`;
        } else {
          return `${record.periodYear}`;
        }
      }
    },
    { title: t('vat.totalSales', 'סך מכירות'), dataIndex: 'totalSales', key: 'totalSales', render: (val: number) => `₪${val.toFixed(2)}` },
    { title: t('vat.vatCollected', 'מע"מ שגבה'), dataIndex: 'totalVatCollected', key: 'totalVatCollected', render: (val: number) => `₪${val.toFixed(2)}` },
    { title: t('vat.totalPurchases', 'סך רכישות'), dataIndex: 'totalPurchases', key: 'totalPurchases', render: (val: number) => `₪${val.toFixed(2)}` },
    { title: t('vat.vatPaid', 'מע"מ שולם'), dataIndex: 'totalVatPaid', key: 'totalVatPaid', render: (val: number) => `₪${val.toFixed(2)}` },
    { title: t('vat.vatOwed', 'מע"מ לתשלום'), dataIndex: 'vatOwed', key: 'vatOwed', render: (val: number) => `₪${val.toFixed(2)}` },
    { title: t('vat.status', 'סטטוס'), dataIndex: 'status', key: 'status' }
  ];

  const filteredReturns = vatStore.vatReturns.filter(
    v => v.businessId === userStore.currentUser?.currentBusinessId
  );

  return (
    <Layout>
      <Card>
        <Space style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }}>
          <Title level={2}>{t('vat.title', 'דיווחי מע"מ')}</Title>
          <Button 
            type="primary" 
            icon={<PlusOutlined />}
            onClick={() => setModalVisible(true)}
          >
            {t('vat.createReturn', 'צור דיווח מע"מ')}
          </Button>
        </Space>

        <Table
          dataSource={filteredReturns}
          columns={columns}
          loading={vatStore.isLoading}
          rowKey="id"
        />

        <Modal
          title={t('vat.createReturn', 'צור דיווח מע"מ')}
          open={modalVisible}
          onCancel={() => {
            setModalVisible(false);
            form.resetFields();
          }}
          onOk={handleGenerate}
          confirmLoading={loading}
        >
          <Form form={form} layout="vertical">
            <Form.Item name="periodType" label={t('vat.periodType', 'סוג תקופה')} rules={[{ required: true }]}>
              <Select>
                <Select.Option value="monthly">{t('vat.monthly', 'חודשי')}</Select.Option>
                <Select.Option value="bi_monthly">{t('vat.biMonthly', 'דו-חודשי')}</Select.Option>
                <Select.Option value="quarterly">{t('vat.quarterly', 'רבעוני')}</Select.Option>
              </Select>
            </Form.Item>
            <Form.Item 
              noStyle 
              shouldUpdate={(prevValues, currentValues) => prevValues.periodType !== currentValues.periodType}
            >
              {({ getFieldValue }) => {
                const periodType = getFieldValue('periodType');
                if (periodType === 'monthly' || periodType === 'bi_monthly') {
                  return (
                    <>
                      <Form.Item name="periodMonth" label={t('vat.periodMonth', 'חודש')} rules={[{ required: true }]}>
                        <InputNumber min={1} max={12} style={{ width: '100%' }} />
                      </Form.Item>
                    </>
                  );
                } else if (periodType === 'quarterly') {
                  return (
                    <Form.Item name="periodQuarter" label={t('vat.periodQuarter', 'רבעון')} rules={[{ required: true }]}>
                      <InputNumber min={1} max={4} style={{ width: '100%' }} />
                    </Form.Item>
                  );
                }
                return null;
              }}
            </Form.Item>
            <Form.Item name="periodYear" label={t('vat.periodYear', 'שנה')} rules={[{ required: true }]}>
              <InputNumber min={2020} max={2100} style={{ width: '100%' }} />
            </Form.Item>
          </Form>
        </Modal>
      </Card>
    </Layout>
  );
});

