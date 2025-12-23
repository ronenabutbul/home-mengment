import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { 
  Card, 
  Form, 
  Input, 
  Button, 
  Typography, 
  Space, 
  Spin,
  App,
  Divider,
  Row,
  Col,
  Alert,
  Select
} from 'antd';
import { 
  UserOutlined, 
  SaveOutlined,
  LockOutlined
} from '@ant-design/icons';
import { Layout } from '../components/Layout';
import { userStore } from '../stores/Users/user.store';
import { ownerStore } from '../stores/Owners/owner.store';
import { ownerService } from '../stores/Owners/owner.service';
import { userService } from '../stores/Users/user.service';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

const { Title } = Typography;
const { Option } = Select;

const PageContainer = styled(Card)`
  background: ${props => props.theme.colors.surface};
  border-radius: 15px;
`;

const SectionTitle = styled(Title)`
  margin-top: 30px !important;
  margin-bottom: 20px !important;
`;

export const OwnerProfile = observer(() => {
  const { t } = useTranslation();
  const { message: antdMessage } = App.useApp();
  const [form] = Form.useForm();
  const [passwordForm] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [ownerData, setOwnerData] = useState<any>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Ensure current user is loaded
      if (!userStore.currentUser) {
        await userStore.fetchCurrentUser();
      }

      const ownerId = userStore.currentUser?.ownerId;
      if (!ownerId) {
        antdMessage.error(t('common.error', 'שגיאה'));
        return;
      }

      // Load owner data
      const owner = await ownerService.getById(ownerId);
      setOwnerData(owner);

      // Set form values
      form.setFieldsValue({
        // User fields
        email: userStore.currentUser?.email,
        language: userStore.currentUser?.language || 'he',
        // Owner fields
        name: owner.name,
        ownerEmail: owner.email,
        phone: owner.phone,
        idNumber: owner.idNumber,
        preferredLanguage: owner.preferredLanguage || 'he',
      });
    } catch (error: any) {
      console.error('Failed to load profile data:', error);
      antdMessage.error(error.response?.data?.error || t('common.error', 'שגיאה'));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (values: any) => {
    try {
      setSaving(true);
      const ownerId = userStore.currentUser?.ownerId;
      const userId = userStore.currentUser?.id;

      if (!ownerId || !userId) {
        antdMessage.error(t('common.error', 'שגיאה'));
        return;
      }

      // Update owner
      await ownerStore.updateOwner(ownerId, {
        name: values.name,
        email: values.ownerEmail,
        phone: values.phone,
        idNumber: values.idNumber,
        preferredLanguage: values.preferredLanguage,
      });

      // Update user
      await userStore.updateUser(userId, {
        email: values.email,
        language: values.language,
      });

      // Reload data
      await loadData();

      antdMessage.success(t('common.success', 'הצלחה'));
    } catch (error: any) {
      console.error('Failed to update profile:', error);
      antdMessage.error(error.response?.data?.error || t('common.error', 'שגיאה'));
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (values: any) => {
    try {
      setChangingPassword(true);
      await userService.changePassword(values.oldPassword, values.newPassword);
      passwordForm.resetFields();
      antdMessage.success(t('auth.passwordChanged', 'סיסמה שונתה בהצלחה'));
    } catch (error: any) {
      console.error('Failed to change password:', error);
      antdMessage.error(error.response?.data?.error || t('common.error', 'שגיאה'));
    } finally {
      setChangingPassword(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <PageContainer>
          <Spin size="large" />
        </PageContainer>
      </Layout>
    );
  }

  if (!userStore.currentUser || !userStore.currentUser.ownerId) {
    return (
      <Layout>
        <PageContainer>
          <Alert message={t('common.loginRequired', 'נא להתחבר')} type="warning" />
        </PageContainer>
      </Layout>
    );
  }

  return (
    <Layout>
      <PageContainer>
        <Title level={2}>
          <UserOutlined style={{ marginLeft: 10 }} />
          {t('ownerPortal.personalDetails', 'פרטים אישיים')}
        </Title>

        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          style={{ maxWidth: 800 }}
        >
          <SectionTitle level={4}>
            {t('common.userInfo', 'פרטי משתמש')}
          </SectionTitle>

          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="email"
                label={t('auth.email', 'אימייל')}
                rules={[
                  { required: true, message: t('auth.emailRequired', 'אימייל הוא שדה חובה') },
                  { type: 'email', message: t('auth.emailInvalid', 'אימייל לא תקין') }
                ]}
              >
                <Input placeholder={t('auth.email', 'אימייל')} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="language"
                label={t('common.language', 'שפה')}
                rules={[{ required: true }]}
              >
                <Select>
                  <Option value="he">עברית</Option>
                  <Option value="en">English</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <SectionTitle level={4}>
            {t('common.personalInfo', 'פרטים אישיים')}
          </SectionTitle>

          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="name"
                label={t('reports.name', 'שם')}
                rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
              >
                <Input placeholder={t('reports.name', 'שם')} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="ownerEmail"
                label={t('reports.email', 'אימייל')}
                rules={[
                  { type: 'email', message: t('auth.emailInvalid', 'אימייל לא תקין') }
                ]}
              >
                <Input placeholder={t('reports.email', 'אימייל')} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="phone"
                label={t('reports.phone', 'טלפון')}
              >
                <Input placeholder={t('reports.phone', 'טלפון')} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="idNumber"
                label={t('reports.idNumber', 'ת.ז.')}
              >
                <Input placeholder={t('reports.idNumber', 'ת.ז.')} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="preferredLanguage"
                label={t('common.preferredLanguage', 'שפה מועדפת')}
              >
                <Select>
                  <Option value="he">עברית</Option>
                  <Option value="en">English</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Form.Item>
            <Button 
              type="primary" 
              htmlType="submit" 
              icon={<SaveOutlined />}
              loading={saving}
            >
              {t('common.save', 'שמור')}
            </Button>
          </Form.Item>
        </Form>

        <Divider />

        <Title level={4}>
          <LockOutlined style={{ marginLeft: 10 }} />
          {t('auth.changePassword', 'שינוי סיסמה')}
        </Title>

        <Form
          form={passwordForm}
          layout="vertical"
          onFinish={handlePasswordChange}
          style={{ maxWidth: 800 }}
        >
          <Row gutter={16}>
            <Col xs={24} sm={8}>
              <Form.Item
                name="oldPassword"
                label={t('auth.oldPassword', 'סיסמה נוכחית')}
                rules={[{ required: true, message: t('auth.passwordRequired', 'סיסמה היא שדה חובה') }]}
              >
                <Input.Password placeholder={t('auth.oldPassword', 'סיסמה נוכחית')} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item
                name="newPassword"
                label={t('auth.newPassword', 'סיסמה חדשה')}
                rules={[
                  { required: true, message: t('auth.passwordRequired', 'סיסמה היא שדה חובה') },
                  { min: 6, message: t('auth.passwordMinLength', 'סיסמה חייבת להכיל לפחות 6 תווים') }
                ]}
              >
                <Input.Password placeholder={t('auth.newPassword', 'סיסמה חדשה')} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item
                name="confirmPassword"
                label={t('auth.confirmPassword', 'אימות סיסמה')}
                dependencies={['newPassword']}
                rules={[
                  { required: true, message: t('auth.passwordRequired', 'סיסמה היא שדה חובה') },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue('newPassword') === value) {
                        return Promise.resolve();
                      }
                      return Promise.reject(new Error(t('auth.passwordsNotMatch', 'הסיסמאות לא תואמות')));
                    },
                  }),
                ]}
              >
                <Input.Password placeholder={t('auth.confirmPassword', 'אימות סיסמה')} />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item>
            <Button 
              type="primary" 
              htmlType="submit" 
              icon={<LockOutlined />}
              loading={changingPassword}
            >
              {t('auth.changePassword', 'שינוי סיסמה')}
            </Button>
          </Form.Item>
        </Form>
      </PageContainer>
    </Layout>
  );
});

