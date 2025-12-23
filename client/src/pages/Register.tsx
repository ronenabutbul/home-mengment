import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import { Form, Input, Button, Select, Card, Typography, Space, App, Radio } from 'antd';
import { MailOutlined, LockOutlined, UserOutlined } from '@ant-design/icons';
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
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [registrationType, setRegistrationType] = useState<'new-committee' | 'join-committee' | 'owner'>('new-committee');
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
    } catch (error: any) {
      message.error(error.response?.data?.error || t('auth.inviteCodeInvalid', 'קוד הזמנה לא תקין'));
    } finally {
      setVerifyingCode(false);
    }
  };

  const handleRegister = async (values: any) => {
    try {
      let role = values.role;
      
      // Determine role based on registration type
      if (registrationType === 'new-committee') {
        role = 'CommitteeMember';
      } else if (registrationType === 'join-committee' || registrationType === 'owner') {
        role = registrationType === 'owner' ? 'Owner' : 'CommitteeMember';
      }

      // Register user
      await userStore.register(values.email, values.password, role);
      
      // If joining existing committee, join after registration
      if (registrationType === 'join-committee' || registrationType === 'owner') {
        if (!inviteCode) {
          message.error(t('auth.inviteCodeRequired', 'נא להזין קוד הזמנה'));
          return;
        }

        try {
          // Ensure token is set in axios defaults
          const token = localStorage.getItem('token');
          if (token && !axios.defaults.headers.common['Authorization']) {
            axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
          }
          
          await axios.post(
            '/api/committee/join',
            { inviteCode, role: registrationType === 'owner' ? 'Owner' : 'CommitteeMember' }
          );
          message.success(t('auth.joinedCommittee', 'הצטרפת לועד בהצלחה!'));
        } catch (error: any) {
          console.error('Join committee error:', error);
          message.error(error.response?.data?.error || t('common.error', 'שגיאה'));
        }
      }

      // If new committee, redirect to setup wizard
      if (registrationType === 'new-committee') {
        message.success(t('auth.registrationSuccess', 'הרשמה הושלמה בהצלחה!'));
        navigate('/committee/setup');
      } else {
        message.success(t('auth.registrationSuccess', 'הרשמה הושלמה בהצלחה!'));
        navigate('/dashboard');
      }
    } catch (error: any) {
      message.error(error.message || t('common.error', 'שגיאה'));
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
          <Form.Item
            label={t('auth.registrationType', 'סוג הרשמה')}
            required
          >
            <Radio.Group
              value={registrationType}
              onChange={(e) => setRegistrationType(e.target.value)}
              style={{ width: '100%' }}
            >
              <Space direction="vertical" style={{ width: '100%' }}>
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
              <Space.Compact style={{ width: '100%' }}>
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
