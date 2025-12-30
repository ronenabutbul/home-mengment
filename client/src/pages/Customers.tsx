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
  Typography
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { Layout } from '../components/Layout';
import { customerStore } from '../stores/Customers/customer.store';
import { userStore } from '../stores/Users/user.store';

const { Title } = Typography;

export const CustomersPage = observer(() => {
  const { t } = useTranslation();
  const [modalVisible, setModalVisible] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<string | null>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    customerStore.loadCustomers();
  }, []);

  const handleCreate = async () => {
    try {
      const values = await form.validateFields();
      const businessId = userStore.currentUser?.currentBusinessId;
      if (!businessId) {
        message.error(t('customers.noBusinessId', 'לא נמצא מזהה עסק'));
        return;
      }

      if (editingCustomer) {
        await customerStore.updateCustomer(editingCustomer, {
          ...values,
          businessId
        });
        message.success(t('customers.updateSuccess', 'לקוח עודכן בהצלחה'));
      } else {
        await customerStore.createCustomer({
          ...values,
          businessId
        });
        message.success(t('customers.createSuccess', 'לקוח נוצר בהצלחה'));
      }
      setModalVisible(false);
      form.resetFields();
      setEditingCustomer(null);
    } catch (error: any) {
      message.error(error.message || t('common.error', 'שגיאה'));
    }
  };

  const handleEdit = (customer: any) => {
    setEditingCustomer(customer.id);
    form.setFieldsValue(customer);
    setModalVisible(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await customerStore.deleteCustomer(id);
      message.success(t('customers.deleteSuccess', 'לקוח נמחק בהצלחה'));
    } catch (error: any) {
      message.error(t('customers.deleteError', 'שגיאה במחיקת לקוח'));
    }
  };

  const columns = [
    { title: t('customers.name', 'שם'), dataIndex: 'name', key: 'name' },
    { title: t('customers.email', 'אימייל'), dataIndex: 'email', key: 'email' },
    { title: t('customers.phone', 'טלפון'), dataIndex: 'phone', key: 'phone' },
    { title: t('customers.taxId', 'ת.ז./ח.פ.'), dataIndex: 'taxId', key: 'taxId' },
    { title: t('customers.city', 'עיר'), dataIndex: 'city', key: 'city' },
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
          <Title level={2}>{t('customers.title', 'לקוחות')}</Title>
          <Button 
            type="primary" 
            icon={<PlusOutlined />}
            onClick={() => {
              setEditingCustomer(null);
              form.resetFields();
              setModalVisible(true);
            }}
          >
            {t('customers.add', 'הוסף לקוח')}
          </Button>
        </Space>

        <Table
          dataSource={customerStore.customers}
          columns={columns}
          loading={customerStore.isLoading}
          rowKey="id"
        />

        <Modal
          title={editingCustomer ? t('customers.edit', 'ערוך לקוח') : t('customers.add', 'הוסף לקוח')}
          open={modalVisible}
          onCancel={() => {
            setModalVisible(false);
            setEditingCustomer(null);
            form.resetFields();
          }}
          onOk={handleCreate}
        >
          <Form form={form} layout="vertical">
            <Form.Item name="name" label={t('customers.name', 'שם')} rules={[{ required: true }]}>
              <Input />
            </Form.Item>
            <Form.Item name="email" label={t('customers.email', 'אימייל')}>
              <Input type="email" />
            </Form.Item>
            <Form.Item name="phone" label={t('customers.phone', 'טלפון')}>
              <Input />
            </Form.Item>
            <Form.Item name="idNumber" label={t('customers.idNumber', 'תעודת זהות')}>
              <Input />
            </Form.Item>
            <Form.Item name="taxId" label={t('customers.taxId', 'ח.פ./מע"מ')}>
              <Input />
            </Form.Item>
            <Form.Item name="address" label={t('customers.address', 'כתובת')}>
              <Input.TextArea />
            </Form.Item>
            <Form.Item name="city" label={t('customers.city', 'עיר')}>
              <Input />
            </Form.Item>
            <Form.Item name="postalCode" label={t('customers.postalCode', 'מיקוד')}>
              <Input />
            </Form.Item>
          </Form>
        </Modal>
      </Card>
    </Layout>
  );
});

