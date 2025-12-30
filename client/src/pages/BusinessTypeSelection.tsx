import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import { Card, Radio, Button, Space, Typography, Form, Input, App, Space as AntSpace } from 'antd';
import { MailOutlined, LockOutlined, IdcardOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { userStore } from '../stores/Users/user.store';
import axios from 'axios';

const { Title, Text } = Typography;

const SelectionCard = styled(Card)`
  max-width: 600px;
  margin: 50px auto;
  text-align: center;
`;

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

const BusinessTypeCard = styled(Card)`
  margin: 16px 0;
  cursor: pointer;
  transition: all 0.3s;
  border: 2px solid transparent;
  
  &:hover {
    border-color: #1890ff;
    box-shadow: 0 4px 12px rgba(24, 144, 255, 0.15);
  }
  
  &.selected {
    border-color: #1890ff;
    background-color: #e6f7ff;
  }
`;

export const BusinessTypeSelection = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { message } = App.useApp();
  const [searchParams] = useSearchParams();
  const [selectedType, setSelectedType] = useState<string>('');
  const [showBuildingCommitteeForm, setShowBuildingCommitteeForm] = useState(false);
  const [form] = Form.useForm();
  const [registrationType, setRegistrationType] = useState<'new-committee' | 'join-committee' | 'owner'>('new-committee');
  const [inviteCode, setInviteCode] = useState('');
  const [verifyingCode, setVerifyingCode] = useState(false);

  // Handle query parameter for pre-selecting business type
  useEffect(() => {
    const typeParam = searchParams.get('type');
    if (typeParam === 'business') {
      // For business, navigate directly to business setup (user is already logged in)
      navigate('/business-setup');
    } else if (typeParam === 'committee') {
      // For building committee, show the form directly
      setSelectedType('building_committee');
      setShowBuildingCommitteeForm(true);
    }
  }, [searchParams, navigate]);

  const handleContinue = () => {
    if (!selectedType) {
      return;
    }

    if (selectedType === 'building_committee') {
      setShowBuildingCommitteeForm(true);
    } else {
      // For business types, navigate to register page
      navigate(`/register?type=business&businessType=${selectedType}`);
    }
  };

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
      let role = 'CommitteeMember';
      
      if (registrationType === 'new-committee') {
        role = 'CommitteeMember';
      } else if (registrationType === 'join-committee' || registrationType === 'owner') {
        role = registrationType === 'owner' ? 'Owner' : 'CommitteeMember';
      }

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
            { inviteCode, role: registrationType === 'owner' ? 'Owner' : 'CommitteeMember' }
          );
          message.success(t('auth.joinedCommittee', 'הצטרפת לועד בהצלחה!'));
        } catch (error: any) {
          console.error('Join committee error:', error);
          message.error(error.response?.data?.error || t('common.error', 'שגיאה'));
        }
      }

      if (registrationType === 'new-committee') {
        message.success(t('auth.registrationSuccess', 'הרשמה הושלמה בהצלחה!'));
        navigate('/committee-setup');
      } else {
        message.success(t('auth.registrationSuccess', 'הרשמה הושלמה בהצלחה!'));
        navigate('/committee-dashboard');
      }
    } catch (error: any) {
      message.error(error.message || t('common.error', 'שגיאה'));
    }
  };

  // If building committee form should be shown, render the registration form
  if (showBuildingCommitteeForm) {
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
              <Button type="link" onClick={() => setShowBuildingCommitteeForm(false)}>
                {t('common.back', 'חזור')}
              </Button>
            </Space>
          </div>
        </RegisterCard>
      </RegisterPage>
    );
  }

  // Show business type selection
  return (
    <SelectionCard>
      <Title level={2}>{t('auth.selectBusinessType', 'בחר סוג עסק')}</Title>
      <Text type="secondary" style={{ display: 'block', marginBottom: 24 }}>
        {t('auth.selectBusinessTypeDescription', 'אנא בחר את סוג העסק שלך כדי להתחיל')}
      </Text>

      <Space direction="vertical" style={{ width: '100%' }} size="large">
        <BusinessTypeCard
          className={selectedType === 'building_committee' ? 'selected' : ''}
          onClick={() => setSelectedType('building_committee')}
        >
          <Radio checked={selectedType === 'building_committee'}>
            <Title level={4} style={{ margin: 0 }}>
              {t('business.buildingCommittee', 'ועד בית')}
            </Title>
            <Text type="secondary" style={{ display: 'block', marginTop: 8 }}>
              {t('business.buildingCommitteeDescription', 'ניהול ועד בית עם דיירים, בניינים ותשלומים')}
            </Text>
          </Radio>
        </BusinessTypeCard>

        <BusinessTypeCard
          className={selectedType === 'authorized_dealer' ? 'selected' : ''}
          onClick={() => setSelectedType('authorized_dealer')}
        >
          <Radio checked={selectedType === 'authorized_dealer'}>
            <Title level={4} style={{ margin: 0 }}>
              {t('business.authorizedDealer', 'עוסק מורשה')}
            </Title>
            <Text type="secondary" style={{ display: 'block', marginTop: 8 }}>
              {t('business.authorizedDealerDescription', 'עוסק מורשה גובה מע"מ מלקוחותיו וזכאי לקזז מע"מ מתשומות')}
            </Text>
          </Radio>
        </BusinessTypeCard>

        <BusinessTypeCard
          className={selectedType === 'exempt_dealer' ? 'selected' : ''}
          onClick={() => setSelectedType('exempt_dealer')}
        >
          <Radio checked={selectedType === 'exempt_dealer'}>
            <Title level={4} style={{ margin: 0 }}>
              {t('business.exemptDealer', 'עוסק פטור')}
            </Title>
            <Text type="secondary" style={{ display: 'block', marginTop: 8 }}>
              {t('business.exemptDealerDescription', 'עוסק פטור אינו גובה מע"מ מלקוחותיו ואינו זכאי לקזז מע"מ מתשומות')}
            </Text>
          </Radio>
        </BusinessTypeCard>
      </Space>

      <Button
        type="primary"
        size="large"
        block
        onClick={handleContinue}
        disabled={!selectedType}
        style={{ marginTop: 24 }}
      >
        {t('common.continue', 'המשך')}
      </Button>
    </SelectionCard>
  );
});

