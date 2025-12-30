import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { 
  Table, 
  Button, 
  Modal, 
  Form, 
  Input, 
  InputNumber,
  Select,
  Space, 
  message,
  Card,
  Typography
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { Layout } from '../components/Layout';
import { productServiceStore } from '../stores/ProductsServices/product-service.store';
import { userStore } from '../stores/Users/user.store';

const { Title } = Typography;

export const ProductsServicesPage = observer(() => {
  const { t } = useTranslation();
  const [modalVisible, setModalVisible] = useState(false);
  const [editingProduct, setEditingProduct] = useState<string | null>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    productServiceStore.loadProductsServices();
  }, []);

  const handleCreate = async () => {
    try {
      const values = await form.validateFields();
      const businessId = userStore.currentUser?.currentBusinessId;
      if (!businessId) {
        message.error(t('productsServices.noBusinessId', 'לא נמצא מזהה עסק'));
        return;
      }

      if (editingProduct) {
        await productServiceStore.updateProductService(editingProduct, {
          ...values,
          businessId
        });
        message.success(t('productsServices.updateSuccess', 'מוצר/שירות עודכן בהצלחה'));
      } else {
        await productServiceStore.createProductService({
          ...values,
          businessId
        });
        message.success(t('productsServices.createSuccess', 'מוצר/שירות נוצר בהצלחה'));
      }
      setModalVisible(false);
      form.resetFields();
      setEditingProduct(null);
    } catch (error: any) {
      message.error(error.message || t('common.error', 'שגיאה'));
    }
  };

  const handleEdit = (product: any) => {
    setEditingProduct(product.id);
    form.setFieldsValue(product);
    setModalVisible(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await productServiceStore.deleteProductService(id);
      message.success(t('productsServices.deleteSuccess', 'מוצר/שירות נמחק בהצלחה'));
    } catch (error: any) {
      message.error(t('productsServices.deleteError', 'שגיאה במחיקת מוצר/שירות'));
    }
  };

  const columns = [
    { title: t('productsServices.name', 'שם'), dataIndex: 'name', key: 'name' },
    { title: t('productsServices.type', 'סוג'), dataIndex: 'type', key: 'type', render: (type: string) => type === 'product' ? t('productsServices.product', 'מוצר') : t('productsServices.service', 'שירות') },
    { title: t('productsServices.unitPrice', 'מחיר יחידה'), dataIndex: 'unitPrice', key: 'unitPrice', render: (price: number) => `₪${price.toFixed(2)}` },
    { title: t('productsServices.vatRate', 'מע"מ'), dataIndex: 'vatRate', key: 'vatRate', render: (rate: number) => `${rate}%` },
    { title: t('productsServices.unit', 'יחידה'), dataIndex: 'unit', key: 'unit' },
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
          <Title level={2}>{t('productsServices.title', 'מוצרים ושירותים')}</Title>
          <Button 
            type="primary" 
            icon={<PlusOutlined />}
            onClick={() => {
              setEditingProduct(null);
              form.resetFields();
              setModalVisible(true);
            }}
          >
            {t('productsServices.add', 'הוסף מוצר/שירות')}
          </Button>
        </Space>

        <Table
          dataSource={productServiceStore.productsServices}
          columns={columns}
          loading={productServiceStore.isLoading}
          rowKey="id"
        />

        <Modal
          title={editingProduct ? t('productsServices.edit', 'ערוך מוצר/שירות') : t('productsServices.add', 'הוסף מוצר/שירות')}
          open={modalVisible}
          onCancel={() => {
            setModalVisible(false);
            setEditingProduct(null);
            form.resetFields();
          }}
          onOk={handleCreate}
        >
          <Form form={form} layout="vertical">
            <Form.Item name="name" label={t('productsServices.name', 'שם')} rules={[{ required: true }]}>
              <Input />
            </Form.Item>
            <Form.Item name="type" label={t('productsServices.type', 'סוג')} rules={[{ required: true }]}>
              <Select>
                <Select.Option value="product">{t('productsServices.product', 'מוצר')}</Select.Option>
                <Select.Option value="service">{t('productsServices.service', 'שירות')}</Select.Option>
              </Select>
            </Form.Item>
            <Form.Item name="description" label={t('productsServices.description', 'תיאור')}>
              <Input.TextArea />
            </Form.Item>
            <Form.Item name="sku" label={t('productsServices.sku', 'מק"ט')}>
              <Input />
            </Form.Item>
            <Form.Item name="unitPrice" label={t('productsServices.unitPrice', 'מחיר יחידה')} rules={[{ required: true }]}>
              <InputNumber min={0} step={0.01} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="vatRate" label={t('productsServices.vatRate', 'שיעור מע"מ')} rules={[{ required: true }]}>
              <InputNumber min={0} max={100} step={0.01} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="unit" label={t('productsServices.unit', 'יחידה')}>
              <Input />
            </Form.Item>
          </Form>
        </Modal>
      </Card>
    </Layout>
  );
});

