import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import { userStore } from '../stores/Users/user.store';
import { businessStore } from '../stores/Businesses/business.store';
import { 
  Steps, 
  Form, 
  Input, 
  Button, 
  Card, 
  Typography, 
  Space, 
  message,
  App,
  Select,
  Modal
} from 'antd';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { VATRateSelector } from '../components/VATRateSelector';
import { BusinessTypeSelector } from '../components/BusinessTypeSelector';

const { Title, Text } = Typography;
const { Step } = Steps;

const WizardContainer = styled(Card)`
  max-width: 900px;
  margin: 40px auto;
  background: ${props => props.theme.colors.surface};
  border-radius: 15px;
`;

export const BusinessSetupWizard = observer(() => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { message: antdMessage } = App.useApp();
  const [currentStep, setCurrentStep] = useState(0);
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [businessType, setBusinessType] = useState<string>('');

  useEffect(() => {
    // Get businessType from localStorage (set during registration) or from existing committee
    const pendingBusinessType = localStorage.getItem('pendingBusinessType');
    if (pendingBusinessType) {
      setBusinessType(pendingBusinessType);
      localStorage.removeItem('pendingBusinessType');
    }

    // Fetch current user's business to get business type and pre-fill data
    const fetchBusiness = async () => {
      try {
        const businessId = userStore.currentUser?.currentBusinessId;
        if (businessId) {
          await businessStore.loadCurrentBusiness();
          const business = businessStore.currentBusiness;
          if (business) {
            setBusinessType(business.type || '');
            // Pre-fill form with existing data if available
            if (business.name) {
              form.setFieldsValue({
                basic: {
                  businessName: business.name,
                  businessAddress: business.businessAddress,
                  taxId: business.taxId,
                  businessIdentifier: business.businessIdentifier,
                },
                vat: {
                  vatReportingPeriod: business.vatReportingPeriod,
                  vatRate: business.vatRate,
                },
                contact: {
                  contactName: business.contactName,
                  contactPhone: business.contactPhone,
                  contactEmail: business.contactEmail,
                },
                bank: {
                  bankName: business.bankName,
                  bankAccountNumber: business.bankAccountNumber,
                  bankBranch: business.bankBranch,
                },
              });
            }
          }
        }
      } catch (error) {
        console.error('Error fetching business:', error);
      }
    };

    if (userStore.currentUser?.currentBusinessId) {
      fetchBusiness();
    }
  }, [form]);

  const needsBusinessTypeSelection = !businessType || (businessType !== 'authorized_dealer' && businessType !== 'exempt_dealer');
  const isAuthorizedDealer = businessType === 'authorized_dealer';

  const steps = [
    ...(needsBusinessTypeSelection ? [{
      title: t('business.setupSteps.selectBusinessType', 'בחירת סוג עסק'),
      content: 'selectType',
    }] : []),
    {
      title: t('business.setupSteps.basicInfo', 'פרטי עסק בסיסיים'),
      content: 'basic',
    },
    ...(isAuthorizedDealer ? [{
      title: t('business.setupSteps.vatSettings', 'הגדרות מע"מ'),
      content: 'vat',
    }] : []),
    {
      title: t('business.setupSteps.contactInfo', 'פרטי קשר'),
      content: 'contact',
    },
    {
      title: t('business.setupSteps.bankInfo', 'פרטי בנק'),
      content: 'bank',
    },
  ];

  const handleBusinessTypeSelection = (selectedType: 'authorized_dealer' | 'exempt_dealer') => {
    setBusinessType(selectedType);
    localStorage.setItem('pendingBusinessType', selectedType);
    setCurrentStep(1); // Move to basic info step
  };

  const handleBasicInfo = async (values: any) => {
    form.setFieldsValue({ basic: values });
    const baseStep = needsBusinessTypeSelection ? 1 : 0;
    if (isAuthorizedDealer) {
      setCurrentStep(baseStep + 1); // Go to VAT settings
    } else {
      setCurrentStep(baseStep + 1); // Skip VAT step for exempt dealers - go directly to contact info
    }
  };

  const handleVATSettings = async (values: any) => {
    form.setFieldsValue({ vat: values });
    const baseStep = needsBusinessTypeSelection ? 1 : 0;
    setCurrentStep(baseStep + 2);
  };

  const handleContactInfo = async (values: any) => {
    form.setFieldsValue({ contact: values });
    const baseStep = needsBusinessTypeSelection ? 1 : 0;
    if (isAuthorizedDealer) {
      setCurrentStep(baseStep + 3);
    } else {
      setCurrentStep(baseStep + 2);
    }
  };

  const handleFinish = async () => {
    try {
      setLoading(true);

      if (!businessType || (businessType !== 'authorized_dealer' && businessType !== 'exempt_dealer')) {
        antdMessage.error(t('business.businessTypeRequired', 'נא לבחור סוג עסק'));
        return;
      }

      const basicData = form.getFieldValue('basic') || {};
      const vatData = form.getFieldValue('vat') || {};
      const contactData = form.getFieldValue('contact') || {};
      const bankData = form.getFieldValue('bank') || {};

      if (!basicData.businessIdentifier) {
        antdMessage.error(t('business.businessIdentifierRequired', 'מזהה עסק הוא שדה חובה'));
        return;
      }

      const setupData = {
        name: basicData.businessName,
        businessAddress: basicData.businessAddress,
        taxId: basicData.taxId,
        businessIdentifier: basicData.businessIdentifier,
        type: businessType as 'authorized_dealer' | 'exempt_dealer',
        vatReportingPeriod: vatData.vatReportingPeriod || 'monthly',
        vatRate: vatData.vatRate || 18.00,
        contactName: contactData.contactName,
        contactPhone: contactData.contactPhone,
        contactEmail: contactData.contactEmail,
        bankName: bankData.bankName,
        bankAccountNumber: bankData.bankAccountNumber,
        bankBranch: bankData.bankBranch,
      };

      await businessStore.createBusiness(setupData);

      antdMessage.success(t('business.setupComplete', 'הגדרת העסק הושלמה בהצלחה!'));
      
      // Refresh user data to get the new business
      await userStore.fetchCurrentUser();
      
      navigate('/business-dashboard');
    } catch (error: any) {
      console.error('Business setup error:', error);
      antdMessage.error(error.response?.data?.error || t('common.error', 'שגיאה'));
    } finally {
      setLoading(false);
    }
  };

  const renderBusinessTypeSelection = () => (
    <div style={{ textAlign: 'center', padding: '40px 20px' }}>
      <Title level={3} style={{ marginBottom: 24 }}>
        {t('business.selectBusinessType', 'בחר סוג עסק')}
      </Title>
      <Text type="secondary" style={{ display: 'block', marginBottom: 32 }}>
        {t('business.selectBusinessTypeDescription', 'אנא בחר את סוג העסק שברצונך ליצור')}
      </Text>
      <Space direction="vertical" size="large" style={{ width: '100%', maxWidth: 400, margin: '0 auto' }}>
        <Card
          hoverable
          onClick={() => handleBusinessTypeSelection('authorized_dealer')}
          style={{ cursor: 'pointer', textAlign: 'center' }}
        >
          <Title level={4}>{t('business.authorizedDealer', 'עוסק מורשה')}</Title>
          <Text type="secondary">
            {t('business.authorizedDealerDescription', 'עוסק המחויב בדיווח מע"מ')}
          </Text>
        </Card>
        <Card
          hoverable
          onClick={() => handleBusinessTypeSelection('exempt_dealer')}
          style={{ cursor: 'pointer', textAlign: 'center' }}
        >
          <Title level={4}>{t('business.exemptDealer', 'עוסק פטור')}</Title>
          <Text type="secondary">
            {t('business.exemptDealerDescription', 'עוסק פטור מדיווח מע"מ')}
          </Text>
        </Card>
      </Space>
    </div>
  );

  const renderBasicInfo = () => (
    <Form form={form} layout="vertical" onFinish={handleBasicInfo}>
      <Form.Item
        name={['basic', 'businessName']}
        label={t('business.businessName', 'שם העסק')}
        rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
      >
        <Input size="large" />
      </Form.Item>

      <Form.Item
        name={['basic', 'businessAddress']}
        label={t('business.businessAddress', 'כתובת העסק')}
        rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
      >
        <Input.TextArea rows={3} size="large" />
      </Form.Item>

      <Form.Item
        name={['basic', 'taxId']}
        label={t('business.taxId', 'מספר עוסק מורשה / ח.פ. / ת.ז.')}
        rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
      >
        <Input size="large" />
      </Form.Item>

      <Form.Item
        name={['basic', 'businessIdentifier']}
        label={t('business.businessIdentifier', 'מזהה עסק ייחודי')}
        rules={[{ required: true, message: t('business.businessIdentifierRequired', 'מזהה עסק הוא שדה חובה') }]}
        tooltip={t('business.businessIdentifierTooltip', 'מזהה ייחודי לעסק זה (למשל: שם עסק + מספר עוסק + סיומת)')}
      >
        <Input size="large" />
      </Form.Item>

      <Form.Item>
        <Space direction="vertical" style={{ width: '100%' }}>
          <Button type="primary" htmlType="submit" size="large" block>
            {t('common.next', 'הבא')}
          </Button>
          <Button 
            onClick={() => {
              Modal.confirm({
                title: t('business.cancelSetup', 'ביטול הגדרת עסק'),
                content: t('business.cancelSetupConfirm', 'האם אתה בטוח שברצונך לבטל את תהליך ההגדרה? כל הנתונים שלא נשמרו יאבדו.'),
                okText: t('common.yes', 'כן'),
                cancelText: t('common.no', 'לא'),
                onOk: () => {
                  navigate('/account-home');
                }
              });
            }}
            size="large"
            block
          >
            {t('common.cancel', 'ביטול')}
          </Button>
        </Space>
      </Form.Item>
    </Form>
  );

  const renderVATSettings = () => (
    <Form form={form} layout="vertical" onFinish={handleVATSettings}>
      <Form.Item
        name={['vat', 'vatReportingPeriod']}
        label={t('business.vatReportingPeriod', 'תקופת דיווח מע"מ')}
        rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
      >
        <Select size="large">
          <Select.Option value="monthly">{t('vat.monthly', 'חודשי')}</Select.Option>
          <Select.Option value="bi_monthly">{t('vat.biMonthly', 'דו-חודשי')}</Select.Option>
          <Select.Option value="quarterly">{t('vat.quarterly', 'רבעוני')}</Select.Option>
        </Select>
      </Form.Item>

      <Form.Item
        name={['vat', 'vatRate']}
        label={t('business.vatRate', 'שיעור מע"מ')}
        rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
      >
        <VATRateSelector />
      </Form.Item>

      <Form.Item>
        <Space direction="vertical" style={{ width: '100%' }}>
          <Button type="primary" htmlType="submit" size="large" block>
            {t('common.next', 'הבא')}
          </Button>
          <Button 
            onClick={() => {
              Modal.confirm({
                title: t('business.cancelSetup', 'ביטול הגדרת עסק'),
                content: t('business.cancelSetupConfirm', 'האם אתה בטוח שברצונך לבטל את תהליך ההגדרה? כל הנתונים שלא נשמרו יאבדו.'),
                okText: t('common.yes', 'כן'),
                cancelText: t('common.no', 'לא'),
                onOk: () => {
                  navigate('/account-home');
                }
              });
            }}
            size="large"
            block
          >
            {t('common.cancel', 'ביטול')}
          </Button>
        </Space>
      </Form.Item>
    </Form>
  );

  const renderContactInfo = () => (
    <Form form={form} layout="vertical" onFinish={handleContactInfo}>
      <Form.Item
        name={['contact', 'contactName']}
        label={t('business.contactName', 'שם איש קשר')}
      >
        <Input size="large" />
      </Form.Item>

      <Form.Item
        name={['contact', 'contactPhone']}
        label={t('business.contactPhone', 'טלפון')}
      >
        <Input size="large" />
      </Form.Item>

      <Form.Item
        name={['contact', 'contactEmail']}
        label={t('business.contactEmail', 'אימייל')}
        rules={[{ type: 'email', message: t('auth.emailInvalid', 'אימייל לא תקין') }]}
      >
        <Input size="large" />
      </Form.Item>

      <Form.Item>
        <Space direction="vertical" style={{ width: '100%' }}>
          <Button type="primary" htmlType="submit" size="large" block>
            {t('common.next', 'הבא')}
          </Button>
          <Button 
            onClick={() => {
              Modal.confirm({
                title: t('business.cancelSetup', 'ביטול הגדרת עסק'),
                content: t('business.cancelSetupConfirm', 'האם אתה בטוח שברצונך לבטל את תהליך ההגדרה? כל הנתונים שלא נשמרו יאבדו.'),
                okText: t('common.yes', 'כן'),
                cancelText: t('common.no', 'לא'),
                onOk: () => {
                  navigate('/account-home');
                }
              });
            }}
            size="large"
            block
          >
            {t('common.cancel', 'ביטול')}
          </Button>
        </Space>
      </Form.Item>
    </Form>
  );

  const renderBankInfo = () => (
    <Form form={form} layout="vertical" onFinish={handleFinish}>
      <Form.Item
        name={['bank', 'bankName']}
        label={t('business.bankName', 'שם הבנק')}
      >
        <Input size="large" />
      </Form.Item>

      <Form.Item
        name={['bank', 'bankAccountNumber']}
        label={t('business.bankAccountNumber', 'מספר חשבון')}
      >
        <Input size="large" />
      </Form.Item>

      <Form.Item
        name={['bank', 'bankBranch']}
        label={t('business.bankBranch', 'סניף')}
      >
        <Input size="large" />
      </Form.Item>

      <Form.Item>
        <Space direction="vertical" style={{ width: '100%' }}>
          <Button 
            type="primary" 
            htmlType="submit" 
            size="large" 
            block
            loading={loading}
          >
            {loading ? t('common.loading', 'טוען...') : t('common.finish', 'סיום')}
          </Button>
          <Button 
            onClick={() => {
              Modal.confirm({
                title: t('business.cancelSetup', 'ביטול הגדרת עסק'),
                content: t('business.cancelSetupConfirm', 'האם אתה בטוח שברצונך לבטל את תהליך ההגדרה? כל הנתונים שלא נשמרו יאבדו.'),
                okText: t('common.yes', 'כן'),
                cancelText: t('common.no', 'לא'),
                onOk: () => {
                  navigate('/account-home');
                }
              });
            }}
            size="large"
            block
            disabled={loading}
          >
            {t('common.cancel', 'ביטול')}
          </Button>
        </Space>
      </Form.Item>
    </Form>
  );

  const renderStepContent = () => {
    const stepIndex = currentStep;
    
    // If business type selection is needed, handle it first
    if (needsBusinessTypeSelection && stepIndex === 0) {
      return renderBusinessTypeSelection();
    }
    
    // Adjust step index if business type selection was shown
    const adjustedStepIndex = needsBusinessTypeSelection ? stepIndex - 1 : stepIndex;
    
    if (isAuthorizedDealer) {
      switch (adjustedStepIndex) {
        case 0:
          return renderBasicInfo();
        case 1:
          return renderVATSettings();
        case 2:
          return renderContactInfo();
        case 3:
          return renderBankInfo();
        default:
          return null;
      }
    } else {
      switch (adjustedStepIndex) {
        case 0:
          return renderBasicInfo();
        case 1:
          return renderContactInfo();
        case 2:
          return renderBankInfo();
        default:
          return null;
      }
    }
  };

  const handleCancel = () => {
    Modal.confirm({
      title: t('business.cancelSetup', 'ביטול הגדרת עסק'),
      content: t('business.cancelSetupConfirm', 'האם אתה בטוח שברצונך לבטל את תהליך ההגדרה? כל הנתונים שלא נשמרו יאבדו.'),
      okText: t('common.yes', 'כן'),
      cancelText: t('common.no', 'לא'),
      onOk: () => {
        navigate('/account-home');
      }
    });
  };

  return (
    <WizardContainer>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
        <Title level={2} style={{ margin: 0 }}>
          {t('business.setupTitle', 'הגדרת עסק')}
        </Title>
        <Button 
          onClick={handleCancel}
          type="text"
          danger
        >
          {t('common.cancel', 'ביטול')}
        </Button>
      </div>

      <Steps current={currentStep} style={{ marginBottom: 32 }}>
        {steps.map((step, index) => (
          <Step key={index} title={step.title} />
        ))}
      </Steps>

      <div style={{ minHeight: 400 }}>
        {renderStepContent()}
      </div>

      {currentStep > 0 && (
        <Button
          onClick={() => setCurrentStep(currentStep - 1)}
          style={{ marginTop: 16 }}
        >
          {t('common.back', 'חזור')}
        </Button>
      )}
    </WizardContainer>
  );
});

