import { useState, useEffect } from 'react';
import { Modal, Form, Input, Button, Space, Typography, Divider } from 'antd';
import { UserOutlined, InfoCircleOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { observer } from 'mobx-react-lite';
import { customerStore } from '../../stores/Customers/customer.store';
import { userStore } from '../../stores/Users/user.store';
import { App, message } from 'antd';
import { useNavigate } from 'react-router-dom';

const { Text } = Typography;

interface CreateCustomerModalProps {
  visible: boolean;
  onCancel: () => void;
  onSuccess: (customerId: string) => void;
  onMoreDetails: () => void;
}

export const CreateCustomerModal = observer(({ 
  visible, 
  onCancel, 
  onSuccess,
  onMoreDetails 
}: CreateCustomerModalProps) => {
  const { t } = useTranslation();
  const { message: antdMessage } = App.useApp();
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      form.resetFields();
    }
  }, [visible, form]);

  const handleSubmit = async () => {
    try {
      setIsSubmitting(true);
      const values = await form.validateFields();
      const businessId = userStore.currentUser?.currentBusinessId;
      
      if (!businessId) {
        antdMessage.error(t('customers.noBusinessId', 'לא נמצא מזהה עסק'));
        return;
      }

      const customer = await customerStore.createCustomer({
        ...values,
        businessId
      });

      antdMessage.success(t('customers.createSuccess', 'לקוח נוצר בהצלחה'));
      onSuccess(customer.id);
    } catch (error: any) {
      antdMessage.error(error.message || t('common.error', 'שגיאה'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      title={
        <div style={{ textAlign: 'center' }}>
          <Text strong style={{ fontSize: 18 }}>
            {t('documents.newCustomer', 'לקוח חדש')}
          </Text>
        </div>
      }
      open={visible}
      onCancel={onCancel}
      footer={null}
      width={600}
      destroyOnClose
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        initialValues={{
          preferredLanguage: 'he'
        }}
      >
        <Form.Item
          name="name"
          label={
            <span>
              {t('customers.name', 'שם הלקוח')} <Text type="danger">*</Text>
            </span>
          }
          rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
        >
          <Input 
            prefix={<UserOutlined />} 
            placeholder={t('customers.namePlaceholder', 'הזן שם לקוח')}
            size="large"
          />
        </Form.Item>

        <Form.Item
          name="taxId"
          label={
            <span>
              {t('customers.taxId', 'ת.ז./ע.מ./ח.פ.')} <InfoCircleOutlined style={{ marginLeft: 4 }} />
            </span>
          }
        >
          <Input 
            placeholder={t('customers.taxIdPlaceholder', 'תעודת זהות / ח.פ. / ע.מ.')}
            size="large"
          />
        </Form.Item>

        <Form.Item
          name="email"
          label={t('customers.email', 'דוא"ל')}
        >
          <Input 
            type="email"
            placeholder={t('customers.emailPlaceholder', 'הזן כתובת אימייל')}
            size="large"
          />
        </Form.Item>

        <Form.Item
          name="phone"
          label={t('customers.phone', 'טלפון')}
        >
          <Input 
            placeholder={t('customers.phonePlaceholder', 'הזן מספר טלפון')}
            size="large"
          />
        </Form.Item>

        <Form.Item
          name="mobilePhone"
          label={t('customers.mobilePhone', 'טלפון נייד')}
        >
          <Input 
            placeholder={t('customers.mobilePhonePlaceholder', 'הזן מספר טלפון נייד')}
            size="large"
          />
        </Form.Item>

        <Divider />

        <Form.Item>
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <Button
              type="link"
              onClick={onMoreDetails}
              style={{ width: '100%', textAlign: 'center' }}
            >
              {t('documents.moreDetails', 'פרטים נוספים')}
            </Button>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={onCancel} disabled={isSubmitting}>
                {t('common.cancel', 'ביטול')}
              </Button>
              <Button 
                type="primary" 
                htmlType="submit"
                loading={isSubmitting}
              >
                {t('common.add', 'הוסף')}
              </Button>
            </Space>
          </Space>
        </Form.Item>
      </Form>
    </Modal>
  );
});

