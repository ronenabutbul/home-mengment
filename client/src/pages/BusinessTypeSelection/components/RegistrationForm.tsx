import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import { Radio, Button, Space, Typography, Form, Input, App } from 'antd';
import { MailOutlined, LockOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { userStore } from '../../../stores/Users/user.store';
import axios from 'axios';

const { Title, Text } = Typography;

interface RegistrationFormProps {
  onBack: () => void;
}

interface RegistrationFormValues {
  email: string;
  password: string;
  confirmPassword: string;
}

type RegistrationType = 'new-committee' | 'join-committee' | 'owner';

interface AxiosErrorResponse {
  response?: {
    data?: {
      error?: string;
    };
  };
  message?: string;
}

export const RegistrationForm = observer(function RegistrationForm({ onBack }: RegistrationFormProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [registrationType, setRegistrationType] = useState<RegistrationType>('new-committee');
  const [inviteCode, setInviteCode] = useState('');
  const [verifyingCode, setVerifyingCode] = useState(false);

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
    } catch (error) {
      const axiosError = error as AxiosErrorResponse;
      message.error(axiosError.response?.data?.error || t('auth.inviteCodeInvalid', 'קוד הזמנה לא תקין'));
    } finally {
      setVerifyingCode(false);
    }
  };

  const handleRegister = async (values: RegistrationFormValues) => {
    try {
      const role = registrationType === 'owner' ? 'Owner' : 'CommitteeMember';
      await userStore.register(values.email, values.password, role);
      
      if (registrationType === 'join-committee' || registrationType === 'owner') {
        if (!inviteCode) {
          message.error(t('auth.inviteCodeRequired', 'נא להזין קוד הזמנה'));
          return;
        }

        try {
          const token = localStorage.getItem('token');
          if (token && !axios.defaults.headers.common['Authorization']) {
            axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
          }
          
          await axios.post(
            '/api/committee/join',
            { inviteCode, role }
          );
          message.success(t('auth.joinedCommittee', 'הצטרפת לועד בהצלחה!'));
        } catch (error) {
          const axiosError = error as AxiosErrorResponse;
          console.error('Join committee error:', error);
          message.error(axiosError.response?.data?.error || t('common.error', 'שגיאה'));
        }
      }

      message.success(t('auth.registrationSuccess', 'הרשמה הושלמה בהצלחה!'));
      const targetPath = registrationType === 'new-committee' ? '/committee-setup' : '/committee-dashboard';
      navigate(targetPath);
    } catch (error) {
      const axiosError = error as AxiosErrorResponse;
      message.error(axiosError.message || t('common.error', 'שגיאה'));
    }
  };

  return (
    <Container>
      <div className="register-card">
        <div className="header">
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
          <Form.Item
            label={t('auth.registrationType', 'סוג הרשמה')}
            required
          >
            <Radio.Group
              value={registrationType}
              onChange={(e) => setRegistrationType(e.target.value)}
              className="registration-type-group"
            >
              <Space direction="vertical" className="registration-options">
                <Radio value="new-committee">
                  {t('auth.newCommittee', 'נציג ועד בית חדש')}
                </Radio>
                <Radio value="join-committee">
                  {t('auth.joinCommittee', 'הצטרפות לועד קיים')}
                </Radio>
                <Radio value="owner">
                  {t('auth.owner', 'דייר')}
                </Radio>
              </Space>
            </Radio.Group>
          </Form.Item>

          {(registrationType === 'join-committee' || registrationType === 'owner') && (
            <Form.Item
              label={t('auth.inviteCode', 'קוד הזמנה')}
              required
            >
              <Space.Compact className="invite-code-input">
                <Input
                  placeholder={t('auth.enterInviteCode', 'הזן קוד הזמנה')}
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  size="large"
                />
                <Button
                  onClick={handleVerifyInviteCode}
                  loading={verifyingCode}
                  size="large"
                >
                  {t('auth.verify', 'אמת')}
                </Button>
              </Space.Compact>
            </Form.Item>
          )}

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

          {registrationType === 'new-committee' && (
            <Form.Item>
              <Text type="secondary">
                {t('auth.newCommitteeDesc', 'לאחר ההרשמה תועבר להגדרת ועד הבית החדש')}
              </Text>
            </Form.Item>
          )}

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
        </Form>

        <div className="footer">
          <Space direction="vertical" size="small">
            <Text>
              {t('auth.alreadyHaveAccount')} <Link to="/login">{t('auth.loginHere')}</Link>
            </Text>
            <Button type="link" onClick={onBack}>
              {t('common.back', 'חזור')}
            </Button>
          </Space>
        </div>
      </div>
    </Container>
  );
});

interface ThemeType {
  mode?: string;
}

const Container = styled.div<{ theme?: ThemeType }>`
  min-height: 100vh;
  background: ${props => (props.theme as ThemeType)?.mode === 'dark'
    ? 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)'
    : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'};
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;

  .register-card {
    width: 100%;
    max-width: 450px;
    border-radius: 15px;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
    background: ${props => (props.theme as ThemeType)?.mode === 'dark' ? '#1f1f1f' : '#ffffff'};
    padding: 32px;
  }

  .header {
    text-align: center;
    margin-bottom: 30px;
  }

  .registration-type-group {
    width: 100%;
  }

  .registration-options {
    width: 100%;
  }

  .invite-code-input {
    width: 100%;
  }

  .footer {
    text-align: center;
    margin-top: 20px;
  }
`;

