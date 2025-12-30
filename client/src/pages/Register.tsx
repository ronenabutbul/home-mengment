import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import { Form, Input, Button, Select, Card, Typography, Space, App, Radio } from 'antd';
import { MailOutlined, LockOutlined, UserOutlined, IdcardOutlined } from '@ant-design/icons';
import { userStore } from '../stores/Users/user.store';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import axios from 'axios';

const { Title, Text } = Typography;
const { Option } = Select;

const RegisterPage = styled.div`
  min-height: 100vh;
  background: ${props => props.theme.mode === 'dark'
    ? 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)'
    : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'};
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
`;

const RegisterCard = styled(Card)`
  width: 100%;
  max-width: 450px;
  border-radius: 15px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
`;

export const Register = observer(() => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [registrationType, setRegistrationType] = useState<'new-committee' | 'join-committee' | 'owner'>('new-committee');
  const [inviteCode, setInviteCode] = useState('');
  const [verifyingCode, setVerifyingCode] = useState(false);
  
  // Get query parameters
  const type = searchParams.get('type');
  const businessType = searchParams.get('businessType');
  
  // Determine if this is a business registration
  // Building committee registration is now handled in BusinessTypeSelection
  const isBusinessRegistration = type === 'business' && (businessType === 'authorized_dealer' || businessType === 'exempt_dealer');

  const handleVerifyInviteCode = async () => {
    if (!inviteCode) {
      message.warning(t('auth.inviteCodeRequired', 'נא להזין קוד הזמנה'));
      return;
    }

    try {
      setVerifyingCode(true);
      const response = await axios.get(`/api/committee/invite-code/${inviteCode}`);
      if (response.data.valid) {
        message.success(t('auth.inviteCodeValid', 'קוד הזמנה תקין'));
      }
    } catch (error: any) {
      message.error(error.response?.data?.error || t('auth.inviteCodeInvalid', 'קוד הזמנה לא תקין'));
    } finally {
      setVerifyingCode(false);
    }
  };

  const handleRegister = async (values: any) => {
    try {
      // If business registration, only register with email and password
      if (isBusinessRegistration) {
        const role = 'CommitteeMember';
        const result = await userStore.register(
          values.email, 
          values.password, 
          role
        );
        
        if (result.token) {
          message.success(t('auth.registrationSuccess', 'הרשמה הושלמה בהצלחה!'));
          // Store businessType in localStorage to use in BusinessSetupWizard
          if (businessType) {
            localStorage.setItem('pendingBusinessType', businessType);
          }
          // Redirect to business setup wizard
          navigate('/business-setup');
        }
        return;
      }
      
      // If no business type specified, redirect to business type selection
      if (!type) {
        navigate('/select-business-type');
        return;
      }
      
      message.error(t('common.error', 'שגיאה - סוג הרשמה לא נתמך'));
    } catch (error: any) {
      if (error.response?.status === 409 || error.response?.data?.code === 'USER_EXISTS') {
        // Save businessType to localStorage before redirect
        if (businessType) {
          localStorage.setItem('pendingBusinessType', businessType);
        }
        
        message.warning(
          t('auth.userExists', 'חשבון עם אימייל זה כבר קיים במערכת. אנא התחבר כדי ליצור עסק נוסף.'),
          3
        );
        
        // Redirect to login with redirect parameter
        setTimeout(() => {
          navigate('/login?redirect=business-setup');
        }, 2000);
        return;
      }
      message.error(error.response?.data?.error || error.message || t('common.error', 'שגיאה'));
    }
  };

  return (
    <RegisterPage>
      <RegisterCard>
        <div style={{ textAlign: 'center', marginBottom: 30 }}>
          <Title level={2}>{t('auth.registerTitle')}</Title>
          <Text type="secondary">{t('auth.registerSubtitle')}</Text>
        </div>

        <Form
          form={form}
          name="register"
          onFinish={handleRegister}
          layout="vertical"
          size="large"
        >
          {!isBusinessRegistration ? (
            <div style={{ textAlign: 'center', padding: 20 }}>
              <Text type="secondary">
                {t('auth.redirectToSelection', 'אנא בחר את סוג העסק שלך')}
              </Text>
              <br />
              <Button type="link" onClick={() => navigate('/select-business-type')} style={{ marginTop: 16 }}>
                {t('common.continue', 'המשך')}
              </Button>
            </div>
          ) : (
            <>
              <Form.Item
                name="email"
                rules={[
                  { required: true, message: t('auth.emailRequired') },
                  { type: 'email', message: t('auth.emailInvalid') }
                ]}
              >
                <Input
                  prefix={<MailOutlined />}
                  placeholder={t('auth.email')}
                />
              </Form.Item>

              <Form.Item
                name="password"
                rules={[
                  { required: true, message: t('auth.passwordRequired') },
                  { min: 6, message: t('auth.passwordMinLength') }
                ]}
              >
                <Input.Password
                  prefix={<LockOutlined />}
                  placeholder={t('auth.password')}
                  autoComplete="new-password"
                />
              </Form.Item>

              <Form.Item
                name="confirmPassword"
                dependencies={['password']}
                rules={[
                  { required: true, message: t('auth.passwordRequired') },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue('password') === value) {
                        return Promise.resolve();
                      }
                      return Promise.reject(new Error(t('auth.passwordsNotMatch')));
                    },
                  }),
                ]}
              >
                <Input.Password
                  prefix={<LockOutlined />}
                  placeholder={t('auth.confirmPassword')}
                  autoComplete="new-password"
                />
              </Form.Item>

              <Form.Item>
                <Text type="secondary">
                  {t('auth.businessRegistrationDesc', 'לאחר ההרשמה תועבר להגדרת העסק')}
                </Text>
              </Form.Item>

              <Form.Item>
                <Button
                  type="primary"
                  htmlType="submit"
                  block
                  loading={userStore.isLoading}
                >
                  {userStore.isLoading ? t('common.loading') : t('auth.registerButton')}
                </Button>
              </Form.Item>
            </>
          )}
        </Form>

        <div style={{ textAlign: 'center', marginTop: 20 }}>
          <Space direction="vertical" size="small">
            <Text>
              {t('auth.alreadyHaveAccount')} <Link to="/login">{t('auth.loginHere')}</Link>
            </Text>
            <Link to="/">{t('auth.backToHome')}</Link>
          </Space>
        </div>
      </RegisterCard>
    </RegisterPage>
  );
});
