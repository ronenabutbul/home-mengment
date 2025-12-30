import { useState, useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import { Table, Button, Modal, Form, Input, DatePicker, message, Space } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import dayjs, { Dayjs } from 'dayjs';
import { useTranslation } from 'react-i18next';
import { allocationNumberStore } from '../stores/AllocationNumbers/allocation-number.store';
import { userStore } from '../stores/Users/user.store';

export const AllocationNumberManagement = observer(() => {
  const { t } = useTranslation();
  const [modalVisible, setModalVisible] = useState(false);
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadAllocations();
  }, []);

  const loadAllocations = async () => {
    setLoading(true);
    try {
      const committeeId = userStore.currentUser?.committeeId;
      if (committeeId) {
        await allocationNumberStore.loadAllocationNumbers(committeeId);
      }
    } catch (error: any) {
      message.error(t('allocationNumbers.loadError', 'שגיאה בטעינת מספרי הקצאה'));
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    try {
      const values = await form.validateFields();
      const committeeId = userStore.currentUser?.committeeId;
      if (!committeeId) {
        message.error(t('allocationNumbers.noCommitteeId', 'לא נמצא מזהה ועדה'));
        return;
      }

      await allocationNumberStore.createAllocationNumber({
        ...values,
        committeeId,
        issueDate: values.issueDate.format('YYYY-MM-DD'),
        expiryDate: values.expiryDate?.format('YYYY-MM-DD')
      });
      message.success(t('allocationNumbers.createSuccess', 'מספר הקצאה נוצר בהצלחה'));
      setModalVisible(false);
      form.resetFields();
      loadAllocations();
    } catch (error: any) {
      message.error(error.response?.data?.error || t('allocationNumbers.createError', 'שגיאה ביצירת מספר הקצאה'));
    }
  };

  const columns = [
    { title: t('allocationNumbers.allocationNumber', 'מספר הקצאה'), dataIndex: 'allocationNumber', key: 'allocationNumber' },
    { 
      title: t('allocationNumbers.issueDate', 'תאריך הנפקה'), 
      dataIndex: 'issueDate', 
      key: 'issueDate',
      render: (date: string) => date ? new Date(date).toLocaleDateString('he-IL') : ''
    },
    { 
      title: t('allocationNumbers.expiryDate', 'תאריך תפוגה'), 
      dataIndex: 'expiryDate', 
      key: 'expiryDate',
      render: (date: string) => date ? new Date(date).toLocaleDateString('he-IL') : ''
    },
    { title: t('allocationNumbers.status', 'סטטוס'), dataIndex: 'status', key: 'status' },
    { title: t('allocationNumbers.invoice', 'חשבונית'), dataIndex: 'invoiceId', key: 'invoiceId' }
  ];

  const filteredAllocations = allocationNumberStore.allocationNumbers.filter(
    a => a.committeeId === userStore.currentUser?.committeeId
  );

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <Button 
          type="primary" 
          icon={<PlusOutlined />}
          onClick={() => setModalVisible(true)}
        >
          {t('allocationNumbers.add', 'הוסף מספר הקצאה')}
        </Button>
      </Space>
      
      <Table
        dataSource={filteredAllocations}
        columns={columns}
        loading={loading}
        rowKey="id"
      />
      
      <Modal
        title={t('allocationNumbers.add', 'הוסף מספר הקצאה')}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        onOk={handleCreate}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="allocationNumber"
            label={t('allocationNumbers.allocationNumber', 'מספר הקצאה')}
            rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
          >
            <Input placeholder={t('allocationNumbers.allocationNumberPlaceholder', 'הזן מספר הקצאה מרשות המיסים')} />
          </Form.Item>
          <Form.Item
            name="issueDate"
            label={t('allocationNumbers.issueDate', 'תאריך הנפקה')}
            rules={[{ required: true }]}
          >
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="expiryDate" label={t('allocationNumbers.expiryDate', 'תאריך תפוגה')}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="notes" label={t('allocationNumbers.notes', 'הערות')}>
            <Input.TextArea />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
});

