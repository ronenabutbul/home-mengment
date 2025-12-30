import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import { Form, Input, Button, Checkbox, Card, Typography, Space, App } from 'antd';
import { UserOutlined, LockOutlined, MailOutlined } from '@ant-design/icons';
import { userStore } from '../stores/Users/user.store';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

const { Title, Text } = Typography;

const LoginPage = styled.div`
  min-height: 100vh;
  background: ${props => props.theme.mode === 'dark'
    ? 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)'
    : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'};
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
`;

const LoginCard = styled(Card)`
  width: 100%;
  max-width: 450px;
  border-radius: 15px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
`;

export const Login = observer(() => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [useOTP, setUseOTP] = useState(false);
  const [otpSent, setOtpSent] = useState(false);

  const redirectTo = searchParams.get('redirect');
  const businessType = searchParams.get('businessType');

  const handleLogin = async (values: any) => {
    try {
      if (useOTP) {
        if (!otpSent) {
          await userStore.requestOTP(values.email);
          setOtpSent(true);
          message.success(t('auth.otpSent', 'Code sent to your email'));
        } else {
          await userStore.verifyOTP(values.email, values.otpCode);
          message.success(t('common.success'));
          handleRedirect();
        }
      } else {
        await userStore.login(values.email, values.password);
        message.success(t('common.success'));
        handleRedirect();
      }
    } catch (error: any) {
      message.error(error.message || t('common.error'));
    }
  };

  const handleRedirect = () => {
    if (redirectTo === 'business-setup') {
      // Store businessType in localStorage if provided
      if (businessType) {
        localStorage.setItem('pendingBusinessType', businessType);
      }
      navigate('/business/setup');
    } else {
      navigate('/home');
    }
  };

  return (
    <LoginPage>
      <LoginCard>
        <div style={{ textAlign: 'center', marginBottom: 30 }}>
          <Title level={2}>{t('auth.loginTitle')}</Title>
          <Text type="secondary">{t('auth.loginSubtitle')}</Text>
        </div>

        {userStore.error && (
          <div style={{ marginBottom: 20, color: 'red' }}>
            {userStore.error}
          </div>
        )}

        <Form
          form={form}
          name="login"
          onFinish={handleLogin}
          layout="vertical"
          size="large"
        >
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

          {!useOTP ? (
            <Form.Item
              name="password"
              rules={[{ required: true, message: t('auth.passwordRequired') }]}
            >
              <Input.Password
                prefix={<LockOutlined />}
                placeholder={t('auth.password')}
                autoComplete="current-password"
              />
            </Form.Item>
          ) : (
            otpSent && (
              <Form.Item
                name="otpCode"
                rules={[{ required: true, message: t('auth.otpCode') + ' ' + t('auth.required', 'required') }]}
              >
                <Input
                  placeholder={t('auth.otpCode')}
                  maxLength={6}
                />
              </Form.Item>
            )
          )}

          <Form.Item>
            <Checkbox
              checked={useOTP}
              onChange={(e) => {
                setUseOTP(e.target.checked);
                setOtpSent(false);
                form.setFieldsValue({ otpCode: undefined });
              }}
            >
              {t('auth.useOTP')}
            </Checkbox>
          </Form.Item>

          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              block
              loading={userStore.isLoading}
            >
              {userStore.isLoading
                ? t('common.loading')
                : useOTP && !otpSent
                ? t('auth.sendCode')
                : t('auth.loginButton')}
            </Button>
          </Form.Item>
        </Form>

        <div style={{ textAlign: 'center', marginTop: 20 }}>
          <Space direction="vertical" size="small">
            <Text>
              {t('auth.noAccount')} <Link to="/register">{t('auth.registerHere')}</Link>
            </Text>
            <Link to="/">{t('auth.backToHome')}</Link>
          </Space>
        </div>
      </LoginCard>
    </LoginPage>
  );
});
