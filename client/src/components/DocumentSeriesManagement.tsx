import { useState, useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import { Table, Button, Modal, Form, Input, Select, message, Space } from 'antd';
import { PlusOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { documentSeriesStore } from '../stores/DocumentSeries/document-series.store';
import { userStore } from '../stores/Users/user.store';

export const DocumentSeriesManagement = observer(() => {
  const { t } = useTranslation();
  const [modalVisible, setModalVisible] = useState(false);
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadSeries();
  }, []);

  const loadSeries = async () => {
    setLoading(true);
    try {
      await documentSeriesStore.loadSeries();
    } catch (error: any) {
      message.error(t('documentSeries.loadError', 'שגיאה בטעינת סדרות מספור'));
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (seriesId: string, documentType: string, seriesName: string) => {
    try {
      const committeeId = userStore.currentUser?.committeeId;
      if (!committeeId) {
        message.error(t('documentSeries.noCommitteeId', 'לא נמצא מזהה ועדה'));
        return;
      }

      const result = await documentSeriesStore.verifySeries(
        committeeId,
        documentType,
        seriesName
      );

      if (result.valid) {
        message.success(t('documentSeries.verifySuccess', 'המספור תקין'));
      } else {
        message.warning(`${t('documentSeries.verifyIssues', 'נמצאו בעיות')}: ${result.issues.join(', ')}`);
      }
    } catch (error: any) {
      message.error(t('documentSeries.verifyError', 'שגיאה בבדיקת המספור'));
    }
  };

  const handleCreate = async () => {
    try {
      const values = await form.validateFields();
      const committeeId = userStore.currentUser?.committeeId;
      if (!committeeId) {
        message.error(t('documentSeries.noCommitteeId', 'לא נמצא מזהה ועדה'));
        return;
      }

      await documentSeriesStore.createSeries({
        ...values,
        committeeId
      });
      message.success(t('documentSeries.createSuccess', 'סדרה נוצרה בהצלחה'));
      setModalVisible(false);
      form.resetFields();
      loadSeries();
    } catch (error: any) {
      message.error(t('documentSeries.createError', 'שגיאה ביצירת סדרה'));
    }
  };

  const columns = [
    { title: t('documentSeries.documentType', 'סוג מסמך'), dataIndex: 'documentType', key: 'documentType' },
    { title: t('documentSeries.seriesName', 'שם סדרה'), dataIndex: 'seriesName', key: 'seriesName' },
    { title: t('documentSeries.prefix', 'קידומת'), dataIndex: 'prefix', key: 'prefix' },
    { title: t('documentSeries.currentNumber', 'מספר נוכחי'), dataIndex: 'currentNumber', key: 'currentNumber' },
    {
      title: t('common.actions', 'פעולות'),
      key: 'actions',
      render: (_: any, record: any) => (
        <Button 
          icon={<CheckCircleOutlined />}
          onClick={() => handleVerify(record.id, record.documentType, record.seriesName)}
        >
          {t('documentSeries.verify', 'בדוק מספור')}
        </Button>
      )
    }
  ];

  const filteredSeries = documentSeriesStore.series.filter(
    s => s.committeeId === userStore.currentUser?.committeeId
  );

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <Button 
          type="primary" 
          icon={<PlusOutlined />}
          onClick={() => setModalVisible(true)}
        >
          {t('documentSeries.add', 'הוסף סדרת מספור')}
        </Button>
      </Space>
      
      <Table
        dataSource={filteredSeries}
        columns={columns}
        loading={loading}
        rowKey="id"
      />
      
      <Modal
        title={t('documentSeries.add', 'הוסף סדרת מספור')}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        onOk={handleCreate}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="documentType" label={t('documentSeries.documentType', 'סוג מסמך')} rules={[{ required: true }]}>
            <Select>
              <Select.Option value="receipt">{t('receipts.title', 'קבלה')}</Select.Option>
              <Select.Option value="invoice">{t('invoices.title', 'חשבונית מס')}</Select.Option>
              <Select.Option value="invoice_receipt">{t('invoices.title', 'חשבונית מס')}/{t('receipts.title', 'קבלה')}</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="seriesName" label={t('documentSeries.seriesName', 'שם סדרה')} rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="prefix" label={t('documentSeries.prefix', 'קידומת')}>
            <Input />
          </Form.Item>
          <Form.Item name="startNumber" label={t('documentSeries.startNumber', 'מספר התחלה')} rules={[{ required: true }]}>
            <Input type="number" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
});

