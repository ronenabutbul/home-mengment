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
        try {
          await userStore.fetchCurrentUser();
        } catch (error: any) {
          console.error('Failed to fetch current user:', error);
          // If user fetch fails, don't throw - just show error and return
          if (error.response?.status === 401) {
            // User not authenticated, redirect handled by ProtectedRoute
            return;
          }
          antdMessage.error(error.response?.data?.error || t('common.error', 'שגיאה'));
          return;
        }
      }

      const ownerId = userStore.currentUser?.ownerId;
      if (!ownerId) {
        // User doesn't have an owner - this is OK for business users
        antdMessage.warning(t('ownerProfile.noOwner', 'אין פרטי דייר למשתמש זה'));
        return;
      }

      // Load owner data
      try {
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
        console.error('Failed to load owner data:', error);
        // If owner not found (404), it's OK - user might be a business user
        if (error.response?.status === 404) {
          antdMessage.warning(t('ownerProfile.ownerNotFound', 'פרטי דייר לא נמצאו'));
        } else {
          antdMessage.error(error.response?.data?.error || t('common.error', 'שגיאה'));
        }
      }
    } catch (error: any) {
      console.error('Failed to load profile data:', error);
      // Don't show error if it's a 401 (handled by ProtectedRoute)
      if (error.response?.status !== 401) {
        antdMessage.error(error.response?.data?.error || t('common.error', 'שגיאה'));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (values: any) => {
    try {
      setSaving(true);
      const userId = userStore.currentUser?.id;

      if (!userId) {
        antdMessage.error(t('common.error', 'שגיאה'));
        return;
      }

      const ownerId = userStore.currentUser?.ownerId;
      
      // Update owner if exists
      if (ownerId && ownerData) {
        try {
          await ownerStore.updateOwner(ownerId, {
            name: values.name,
            email: values.ownerEmail,
            phone: values.phone,
            idNumber: values.idNumber,
            preferredLanguage: values.preferredLanguage,
          });
        } catch (error: any) {
          console.error('Failed to update owner:', error);
          // Continue to update user even if owner update fails
        }
      }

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

  if (!userStore.currentUser) {
    return (
      <Layout>
        <PageContainer>
          <Alert message={t('common.loginRequired', 'נא להתחבר')} type="warning" />
        </PageContainer>
      </Layout>
    );
  }

  // If user doesn't have ownerId, show a message but allow editing user info
  if (!userStore.currentUser.ownerId) {
    return (
      <Layout>
        <PageContainer>
          <Alert 
            message={t('ownerProfile.noOwnerData', 'אין פרטי דייר למשתמש זה. ניתן לערוך רק פרטי משתמש.')} 
            type="info" 
            style={{ marginBottom: 24 }}
          />
          <Card title={t('ownerProfile.userInfo', 'פרטי משתמש')}>
            <Form form={form} layout="vertical" onFinish={handleSubmit}>
              <Form.Item
                name="email"
                label={t('ownerProfile.email', 'אימייל')}
                rules={[
                  { required: true, message: t('auth.emailRequired') },
                  { type: 'email', message: t('auth.emailInvalid') }
                ]}
              >
                <Input size="large" />
              </Form.Item>

              <Form.Item
                name="language"
                label={t('ownerProfile.language', 'שפה')}
              >
                <Select size="large">
                  <Select.Option value="he">עברית</Select.Option>
                  <Select.Option value="en">English</Select.Option>
                </Select>
              </Form.Item>

              <Form.Item>
                <Button type="primary" htmlType="submit" loading={saving}>
                  {t('common.save', 'שמור')}
                </Button>
              </Form.Item>
            </Form>
          </Card>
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

