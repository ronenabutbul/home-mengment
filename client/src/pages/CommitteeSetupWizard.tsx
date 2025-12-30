import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import { userStore } from '../stores/Users/user.store';
import { 
  Steps, 
  Form, 
  Input, 
  InputNumber, 
  Button, 
  Card, 
  Typography, 
  Space, 
  Upload, 
  Table, 
  message,
  App,
  Divider
} from 'antd';
import { 
  UploadOutlined, 
  PlusOutlined, 
  DeleteOutlined,
  CheckCircleOutlined 
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import axios from 'axios';
import type { UploadFile } from 'antd/es/upload/interface';

const { Title, Text } = Typography;
const { Step } = Steps;

const WizardContainer = styled(Card)`
  max-width: 900px;
  margin: 40px auto;
  background: ${props => props.theme.colors.surface};
  border-radius: 15px;
`;

interface BuildingData {
  name: string;
  address: string;
  floors?: number;
  apartmentsCount?: number;
}

interface ApartmentData {
  buildingIndex: number;
  number: string;
  floor?: number;
  monthlyFee: number;
}

interface OwnerData {
  name: string;
  email?: string;
  phone?: string;
  idNumber?: string;
  apartmentIndex?: number;
}

export const CommitteeSetupWizard = observer(() => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { message: antdMessage } = App.useApp();
  const [currentStep, setCurrentStep] = useState(0);
  const [form] = Form.useForm();
  const [buildings, setBuildings] = useState<BuildingData[]>([]);
  const [apartments, setApartments] = useState<ApartmentData[]>([]);
  const [owners, setOwners] = useState<OwnerData[]>([]);
  const [uploadedOwners, setUploadedOwners] = useState<OwnerData[]>([]);
  const [loading, setLoading] = useState(false);
  const [buildingsCount, setBuildingsCount] = useState(1);

  const steps = [
    {
      title: t('wizard.committeeInfo', 'פרטי ועד הבית'),
      content: 'committee',
    },
    {
      title: t('wizard.buildings', 'בניינים'),
      content: 'buildings',
    },
    {
      title: t('wizard.apartments', 'דירות'),
      content: 'apartments',
    },
    {
      title: t('wizard.owners', 'דיירים'),
      content: 'owners',
    },
    {
      title: t('wizard.payments', 'תשלומים'),
      content: 'payments',
    },
  ];

  const handleCommitteeInfo = async (values: any) => {
    form.setFieldsValue({ committee: values });
    setCurrentStep(1);
  };

  const handleBuildings = (values: any) => {
    const buildingsData: BuildingData[] = [];
    const count = values.buildingsCount || buildingsCount;
    setBuildingsCount(count);
    for (let i = 0; i < count; i++) {
      buildingsData.push({
        name: values[`building_${i}_name`] || '',
        address: values[`building_${i}_address`] || '',
        floors: values[`building_${i}_floors`],
        apartmentsCount: values[`building_${i}_apartments`],
      });
    }
    setBuildings(buildingsData);
    setCurrentStep(2);
  };

  const handleApartments = (values: any) => {
    const apartmentsData: ApartmentData[] = [];
    buildings.forEach((building, buildingIndex) => {
      const count = building.apartmentsCount || 0;
      for (let i = 0; i < count; i++) {
        apartmentsData.push({
          buildingIndex,
          number: values[`apt_${buildingIndex}_${i}_number`] || `${i + 1}`,
          floor: values[`apt_${buildingIndex}_${i}_floor`],
          monthlyFee: values[`apt_${buildingIndex}_${i}_fee`] || values.defaultMonthlyFee || 0,
        });
      }
    });
    setApartments(apartmentsData);
    setCurrentStep(3);
  };

  const handleFileUpload = async (file: File) => {
    try {
      setLoading(true);
      const formData = new FormData();
      formData.append('file', file);

      const response = await axios.post('/api/committee/upload-owners', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
      });

      if (response.data.success) {
        setUploadedOwners(response.data.owners);
        antdMessage.success(t('wizard.fileUploaded', 'הקובץ נטען בהצלחה'));
      }
    } catch (error: any) {
      console.error('Upload error:', error);
      antdMessage.error(error.response?.data?.error || t('common.error', 'שגיאה'));
    } finally {
      setLoading(false);
    }
    return false; // Prevent auto upload
  };

  const handleOwners = (values: any) => {
    let finalOwners: OwnerData[] = [...uploadedOwners];
    
    // Add manually entered owners
    if (values.manualOwners) {
      values.manualOwners.forEach((owner: any, index: number) => {
        finalOwners.push({
          name: owner.name,
          email: owner.email,
          phone: owner.phone,
          idNumber: owner.idNumber,
          apartmentIndex: owner.apartmentIndex !== undefined ? owner.apartmentIndex : null,
        });
      });
    }

    setOwners(finalOwners);
    setCurrentStep(4);
  };

  const handlePayments = (values: any) => {
    // Update monthly fees if changed
    const updatedApartments = apartments.map((apt, index) => ({
      ...apt,
      monthlyFee: values[`apt_${index}_fee`] || apt.monthlyFee,
    }));
    setApartments(updatedApartments);
  };

  const handleFinish = async () => {
    try {
      setLoading(true);
      const committeeData = form.getFieldValue('committee');
      
      const setupData = {
        committee: committeeData,
        buildings,
        apartments,
        owners,
      };
      
      console.log('CommitteeSetupWizard - Sending setup data:', {
        committee: setupData.committee,
        buildingsCount: setupData.buildings.length,
        apartmentsCount: setupData.apartments.length,
        ownersCount: setupData.owners.length,
      });

      // Ensure token is set in axios defaults
      const token = localStorage.getItem('token');
      console.log('CommitteeSetupWizard - Token from localStorage:', token ? 'Present' : 'Missing');
      if (!token) {
        antdMessage.error(t('auth.notAuthenticated', 'נא להתחבר למערכת'));
        navigate('/login');
        return;
      }
      
      // Always set the token, even if it's already set (in case it changed)
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      console.log('CommitteeSetupWizard - Axios defaults set:', axios.defaults.headers.common['Authorization'] ? 'Yes' : 'No');
      
      const response = await axios.post('/api/committee/setup', setupData, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.data.success) {
        antdMessage.success(t('wizard.setupComplete', 'הגדרת ועד הבית הושלמה בהצלחה!'));
        // Update user with currentCommitteeId - wait for it to complete
        try {
          await userStore.fetchCurrentUser();
          await committeeStore.loadCommittees();
          console.log('User updated after committee setup:', userStore.currentUser);
        } catch (error) {
          console.error('Failed to fetch user after committee setup:', error);
        }
        // Navigate to committee dashboard
        navigate('/committee-dashboard');
      }
    } catch (error: any) {
      console.error('Setup error:', error);
      antdMessage.error(error.response?.data?.error || t('common.error', 'שגיאה'));
    } finally {
      setLoading(false);
    }
  };

  const renderCommitteeInfo = () => (
    <Form form={form} layout="vertical" onFinish={handleCommitteeInfo}>
      <Form.Item
        name={['committee', 'name']}
        label={t('committee.name', 'שם ועד הבית')}
        rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
      >
        <Input size="large" />
      </Form.Item>

      <Form.Item
        name={['committee', 'address']}
        label={t('committee.address', 'כתובת')}
      >
        <Input.TextArea rows={3} size="large" />
      </Form.Item>

      <Title level={4}>{t('committee.contactInfo', 'פרטי קשר')}</Title>
      
      <Form.Item
        name={['committee', 'contactName']}
        label={t('committee.contactName', 'שם איש קשר')}
      >
        <Input size="large" />
      </Form.Item>

      <Form.Item
        name={['committee', 'contactPhone']}
        label={t('committee.contactPhone', 'טלפון')}
      >
        <Input size="large" />
      </Form.Item>

      <Form.Item
        name={['committee', 'contactEmail']}
        label={t('committee.contactEmail', 'אימייל')}
        rules={[{ type: 'email', message: t('auth.emailInvalid', 'אימייל לא תקין') }]}
      >
        <Input size="large" />
      </Form.Item>

      <Title level={4}>{t('committee.bankInfo', 'פרטי בנק')}</Title>
      
      <Form.Item
        name={['committee', 'bankName']}
        label={t('committee.bankName', 'שם בנק')}
      >
        <Input size="large" />
      </Form.Item>

      <Form.Item
        name={['committee', 'bankAccountNumber']}
        label={t('committee.bankAccountNumber', 'מספר חשבון')}
      >
        <Input size="large" />
      </Form.Item>

      <Form.Item
        name={['committee', 'bankBranch']}
        label={t('committee.bankBranch', 'סניף')}
      >
        <Input size="large" />
      </Form.Item>

      <Title level={4}>{t('committee.retroactiveSettings', 'הגדרות רטרואקטיביות')}</Title>
      
      <Form.Item
        name={['committee', 'retroactiveMonths']}
        label={t('committee.retroactiveMonths', 'מספר חודשים רטרואקטיביים')}
        tooltip={t('committee.retroactiveMonthsTooltip', 'כמה חודשים אחורה להציג חודשים שלא שולמו (השאר ריק ללא הגבלה)')}
      >
        <InputNumber
          min={0}
          max={120}
          size="large"
          style={{ width: '100%' }}
          placeholder={t('committee.noLimit', 'ללא הגבלה')}
        />
      </Form.Item>

      <Form.Item>
        <Button type="primary" htmlType="submit" size="large" block>
          {t('common.next', 'הבא')}
        </Button>
      </Form.Item>
    </Form>
  );

  const renderBuildings = () => {
    return (
      <Form layout="vertical" onFinish={handleBuildings}>
        <Form.Item
          name="buildingsCount"
          label={t('wizard.buildingsCount', 'מספר בניינים')}
          initialValue={1}
          rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
        >
          <InputNumber
            min={1}
            max={50}
            size="large"
            style={{ width: '100%' }}
            onChange={(value) => setBuildingsCount(value || 1)}
          />
        </Form.Item>

        {Array.from({ length: buildingsCount }).map((_, index) => (
          <Card key={index} style={{ marginBottom: 16 }}>
            <Title level={4}>{t('wizard.building', 'בניין')} {index + 1}</Title>
            
            <Form.Item
              name={`building_${index}_name`}
              label={t('committee.name', 'שם')}
              rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
            >
              <Input size="large" />
            </Form.Item>

            <Form.Item
              name={`building_${index}_address`}
              label={t('committee.address', 'כתובת')}
              rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
            >
              <Input.TextArea rows={2} size="large" />
            </Form.Item>

            <Form.Item
              name={`building_${index}_floors`}
              label={t('committee.floors', 'מספר קומות')}
            >
              <InputNumber min={1} size="large" style={{ width: '100%' }} />
            </Form.Item>

            <Form.Item
              name={`building_${index}_apartments`}
              label={t('wizard.apartmentsCount', 'מספר דירות')}
              rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
            >
              <InputNumber min={1} size="large" style={{ width: '100%' }} />
            </Form.Item>
          </Card>
        ))}

        <Form.Item>
          <Button type="primary" htmlType="submit" size="large" block>
            {t('common.next', 'הבא')}
          </Button>
        </Form.Item>
      </Form>
    );
  };

  const renderApartments = () => {
    return (
      <Form layout="vertical" onFinish={handleApartments}>
        <Form.Item
          name="defaultMonthlyFee"
          label={t('wizard.defaultMonthlyFee', 'תשלום חודשי ברירת מחדל (ש"ח)')}
          initialValue={0}
        >
          <InputNumber min={0} size="large" style={{ width: '100%' }} />
        </Form.Item>

        <Divider />

        {buildings.map((building, buildingIndex) => (
          <Card key={buildingIndex} style={{ marginBottom: 16 }}>
            <Title level={4}>{building.name}</Title>
            <Text type="secondary">
              {t('wizard.apartmentsCount', 'מספר דירות')}: {building.apartmentsCount}
            </Text>

            {Array.from({ length: building.apartmentsCount || 0 }).map((_, aptIndex) => (
              <div key={aptIndex} style={{ marginTop: 16, padding: 12, background: '#f5f5f5', borderRadius: 8 }}>
                <Form.Item
                  name={`apt_${buildingIndex}_${aptIndex}_number`}
                  label={t('wizard.apartmentNumber', 'מספר דירה')}
                  initialValue={`${aptIndex + 1}`}
                >
                  <Input size="large" />
                </Form.Item>

                <Form.Item
                  name={`apt_${buildingIndex}_${aptIndex}_floor`}
                  label={t('wizard.floor', 'קומה')}
                >
                  <InputNumber min={0} size="large" style={{ width: '100%' }} />
                </Form.Item>

                <Form.Item
                  name={`apt_${buildingIndex}_${aptIndex}_fee`}
                  label={t('wizard.monthlyFee', 'תשלום חודשי (ש"ח)')}
                >
                  <InputNumber min={0} size="large" style={{ width: '100%' }} />
                </Form.Item>
              </div>
            ))}
          </Card>
        ))}

        <Form.Item>
          <Button type="primary" htmlType="submit" size="large" block>
            {t('common.next', 'הבא')}
          </Button>
        </Form.Item>
      </Form>
    );
  };

  const renderOwners = () => {
    return (
      <Form layout="vertical" onFinish={handleOwners}>
        <Title level={4}>{t('wizard.uploadFile', 'העלאת קובץ')}</Title>
        <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
          {t('wizard.uploadFileDesc', 'תוכל להעלות קובץ Excel או CSV עם פרטי הדיירים')}
        </Text>

        <Upload
          beforeUpload={handleFileUpload}
          accept=".xlsx,.xls,.csv"
          showUploadList={false}
        >
          <Button icon={<UploadOutlined />} size="large" loading={loading}>
            {t('wizard.upload', 'העלה קובץ')}
          </Button>
        </Upload>

        {uploadedOwners.length > 0 && (
          <div style={{ marginTop: 24 }}>
            <Text strong>
              {t('wizard.uploadedOwners', 'דיירים שנטענו')}: {uploadedOwners.length}
            </Text>
            <Table
              dataSource={uploadedOwners}
              rowKey={(record, index) => `uploaded-${index}`}
              pagination={false}
              size="small"
              style={{ marginTop: 8 }}
              columns={[
                { title: t('owner.name', 'שם'), dataIndex: 'name', key: 'name' },
                { title: t('owner.email', 'אימייל'), dataIndex: 'email', key: 'email' },
                { title: t('owner.phone', 'טלפון'), dataIndex: 'phone', key: 'phone' },
              ]}
            />
          </div>
        )}

        <Divider>{t('wizard.or', 'או')}</Divider>

        <Title level={4}>{t('wizard.addManually', 'הוסף ידנית')}</Title>

        <Form.List name="manualOwners">
          {(fields, { add, remove }) => (
            <>
              {fields.map((field, index) => (
                <Card key={field.key} style={{ marginBottom: 16 }}>
                  <Space style={{ width: '100%', justifyContent: 'space-between', marginBottom: 8 }}>
                    <Title level={5}>{t('wizard.owner', 'דייר')} {index + 1}</Title>
                    <Button
                      type="text"
                      danger
                      icon={<DeleteOutlined />}
                      onClick={() => remove(field.name)}
                    />
                  </Space>

                  <Form.Item
                    name={[field.name, 'name']}
                    label={t('owner.name', 'שם')}
                    rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
                  >
                    <Input size="large" />
                  </Form.Item>

                  <Form.Item
                    name={[field.name, 'email']}
                    label={t('owner.email', 'אימייל')}
                  >
                    <Input size="large" />
                  </Form.Item>

                  <Form.Item
                    name={[field.name, 'phone']}
                    label={t('owner.phone', 'טלפון')}
                  >
                    <Input size="large" />
                  </Form.Item>

                  <Form.Item
                    name={[field.name, 'idNumber']}
                    label={t('owner.idNumber', 'תעודת זהות')}
                  >
                    <Input size="large" />
                  </Form.Item>

                  <Form.Item
                    name={[field.name, 'apartmentIndex']}
                    label={t('wizard.linkToApartment', 'קישור לדירה (אופציונלי)')}
                  >
                    <InputNumber
                      min={0}
                      max={apartments.length - 1}
                      size="large"
                      style={{ width: '100%' }}
                      placeholder={t('wizard.apartmentIndex', 'אינדקס דירה')}
                    />
                  </Form.Item>
                </Card>
              ))}

              <Form.Item>
                <Button
                  type="dashed"
                  onClick={() => add()}
                  block
                  icon={<PlusOutlined />}
                  size="large"
                >
                  {t('wizard.addOwner', 'הוסף דייר')}
                </Button>
              </Form.Item>
            </>
          )}
        </Form.List>

        <Form.Item>
          <Button type="primary" htmlType="submit" size="large" block>
            {t('common.next', 'הבא')}
          </Button>
        </Form.Item>
      </Form>
    );
  };

  const renderPayments = () => {
    return (
      <Form layout="vertical" onFinish={handleFinish}>
        <Title level={4}>{t('wizard.monthlyFees', 'תשלומים חודשיים')}</Title>
        <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
          {t('wizard.monthlyFeesDesc', 'תוכל לעדכן את התשלום החודשי לכל דירה')}
        </Text>

        {apartments.map((apt, index) => {
          const building = buildings[apt.buildingIndex];
          return (
            <Card key={index} style={{ marginBottom: 8 }}>
              <Space style={{ width: '100%', justifyContent: 'space-between' }}>
                <div>
                  <Text strong>
                    {building.name} - {t('wizard.apartment', 'דירה')} {apt.number}
                  </Text>
                  {apt.floor && (
                    <Text type="secondary"> ({t('wizard.floor', 'קומה')} {apt.floor})</Text>
                  )}
                </div>
                <Form.Item
                  name={`apt_${index}_fee`}
                  initialValue={apt.monthlyFee}
                  style={{ margin: 0, width: 200 }}
                >
                  <InputNumber
                    min={0}
                    size="large"
                    style={{ width: '100%' }}
                    addonAfter={`ש"ח`}
                  />
                </Form.Item>
              </Space>
            </Card>
          );
        })}

        <Form.Item style={{ marginTop: 24 }}>
          <Button type="primary" htmlType="submit" size="large" block loading={loading}>
            {t('wizard.completeSetup', 'סיים הגדרה')}
          </Button>
        </Form.Item>
      </Form>
    );
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return renderCommitteeInfo();
      case 1:
        return renderBuildings();
      case 2:
        return renderApartments();
      case 3:
        return renderOwners();
      case 4:
        return renderPayments();
      default:
        return null;
    }
  };

  return (
    <WizardContainer>
      <Title level={2} style={{ textAlign: 'center', marginBottom: 32 }}>
        {t('wizard.setupCommittee', 'הגדרת ועד בית חדש')}
      </Title>

      <Steps current={currentStep} style={{ marginBottom: 32 }}>
        {steps.map((step) => (
          <Step key={step.title} title={step.title} />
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

