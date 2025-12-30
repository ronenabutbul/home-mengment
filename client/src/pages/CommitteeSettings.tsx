import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { 
  Card, 
  Form, 
  Input, 
  InputNumber,
  Button, 
  Typography, 
  Space, 
  Spin,
  App,
  Divider,
  Row,
  Col,
  Alert,
  Empty
} from 'antd';
import { 
  SettingOutlined, 
  SaveOutlined,
  BankOutlined,
  HomeOutlined,
  PlusOutlined
} from '@ant-design/icons';
import { BusinessTypeSelector } from '../components/BusinessTypeSelector';
import { VATRateSelector } from '../components/VATRateSelector';
import { useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { committeeStore } from '../stores/Committees/committee.store';
import { buildingStore } from '../stores/Buildings/building.store';
import { userStore } from '../stores/Users/user.store';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

const { Title } = Typography;

const PageContainer = styled(Card)`
  border-radius: 15px;
`;

const SectionTitle = styled(Title)`
  margin-top: 30px !important;
  margin-bottom: 20px !important;
`;

export const CommitteeSettings = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { message: antdMessage } = App.useApp();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [buildings, setBuildings] = useState<any[]>([]);
  const [hasCommittee, setHasCommittee] = useState(false);

  useEffect(() => {
    loadData().catch((error) => {
      console.error('Error in loadData:', error);
    });
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // First, ensure current user is loaded
      if (!userStore.currentUser) {
        await userStore.fetchCurrentUser();
      }
      
      const committeeId = userStore.currentUser?.committeeId;
      
      if (committeeId) {
        try {
          // Use loadCurrentCommittee which handles loading logic
          await committeeStore.loadCurrentCommittee();
          const committee = committeeStore.currentCommittee || committeeStore.getCommitteeById(committeeId);
          
          if (committee) {
            setHasCommittee(true);
            committeeStore.setCurrentCommittee(committee);
            form.setFieldsValue({
              name: committee.name,
              address: committee.address,
              contactName: committee.contactName,
              contactPhone: committee.contactPhone,
              contactEmail: committee.contactEmail,
              taxId: committee.taxId,
              bankName: committee.bankName,
              bankAccountNumber: committee.bankAccountNumber,
              bankBranch: committee.bankBranch,
              retroactiveMonths: committee.retroactiveMonths,
              businessType: committee.businessType || 'building_committee',
              businessName: committee.businessName,
              businessAddress: committee.businessAddress,
              vatRate: committee.vatRate,
              vatReportingPeriod: committee.vatReportingPeriod,
            });
            try {
              await buildingStore.loadBuildings(committeeId);
              setBuildings(buildingStore.buildings);
            } catch (buildingsError: any) {
              console.error('Failed to load buildings:', buildingsError);
              // Don't fail the whole load if buildings fail
              setBuildings([]);
            }
          } else {
            console.error('CommitteeSettings - Committee not found after loadCurrentCommittee');
            setHasCommittee(false);
          }
        } catch (error: any) {
          console.error('Failed to load committee:', error);
          console.error('Error details:', error.response?.data || error.message || error);
          setHasCommittee(false);
        }
        } else {
          setHasCommittee(false);
        }
    } catch (error: any) {
      console.error('Load data error:', error);
      setHasCommittee(false);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (values: any) => {
    try {
      setLoading(true);
      const committeeId = userStore.currentUser?.committeeId;
      if (!committeeId) {
        antdMessage.error(t('committee.noCommittee', 'לא נמצא ועד בית'));
        return;
      }

      await committeeStore.updateCommittee(committeeId, values);
      antdMessage.success(t('common.saved', 'נשמר בהצלחה'));
    } catch (error: any) {
      antdMessage.error(error.message || t('common.error', 'שגיאה'));
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <PageContainer>
          <Spin size="large" style={{ display: 'block', textAlign: 'center', padding: '50px' }} />
        </PageContainer>
      </Layout>
    );
  }

  if (!hasCommittee) {
    return (
      <Layout>
        <PageContainer>
          <Title level={2}>
            <SettingOutlined style={{ marginLeft: 10 }} />
            {t('committee.settings', 'הגדרות ועד הבית')}
          </Title>
          <Empty
            description={
              <div>
                <Alert
                  message={t('committee.noCommittee', 'אין לך ועד בית מקושר')}
                  description={
                    <div>
                      <p>{t('committee.noCommitteeDesc', 'על מנת לנהל את ועד הבית, עליך ליצור ועד חדש או להצטרף לועד קיים.')}</p>
                      <Space style={{ marginTop: 16 }}>
                        <Button 
                          type="primary" 
                          icon={<PlusOutlined />}
                          onClick={() => navigate('/committee/setup')}
                        >
                          {t('dashboard.createCommittee', 'צור ועד חדש')}
                        </Button>
                        <Button onClick={() => navigate('/register')}>
                          {t('dashboard.joinCommittee', 'הצטרף לועד קיים')}
                        </Button>
                      </Space>
                    </div>
                  }
                  type="warning"
                  showIcon
                  style={{ marginTop: 20 }}
                />
              </div>
            }
          />
        </PageContainer>
      </Layout>
    );
  }

  return (
    <Layout>
      <PageContainer>
        <Title level={2}>
          <SettingOutlined style={{ marginLeft: 10 }} />
          {t('committee.settings', 'הגדרות ועד הבית')}
        </Title>

        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          style={{ maxWidth: 800 }}
        >
          <SectionTitle level={4}>
            <BankOutlined style={{ marginLeft: 10 }} />
            {t('committee.basicInfo', 'פרטים בסיסיים')}
          </SectionTitle>

          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="name"
                label={t('committee.name', 'שם הועד')}
                rules={[{ required: true, message: t('committee.nameRequired', 'שם הועד חובה') }]}
              >
                <Input placeholder={t('committee.namePlaceholder', 'הזן שם ועד בית')} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="address"
                label={t('committee.address', 'כתובת')}
              >
                <Input placeholder={t('committee.addressPlaceholder', 'הזן כתובת')} />
              </Form.Item>
            </Col>
          </Row>
          
          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="businessType"
                label={t('business.businessType', 'סוג עסק')}
                rules={[{ required: true }]}
              >
                <BusinessTypeSelector />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="taxId"
                label={t('committee.taxId', 'מספר עוסק מורשה/ח.פ.')}
              >
                <Input placeholder={t('committee.taxIdPlaceholder', 'הזן מספר עוסק מורשה או ח.פ.')} />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            noStyle
            shouldUpdate={(prevValues, currentValues) => prevValues.businessType !== currentValues.businessType}
          >
            {({ getFieldValue }) => {
              const businessType = getFieldValue('businessType');
              if (businessType === 'authorized_dealer' || businessType === 'exempt_dealer') {
                return (
                  <>
                    <SectionTitle level={4}>{t('business.businessDetails', 'פרטי עסק')}</SectionTitle>
                    <Row gutter={16}>
                      <Col xs={24}>
                        <Form.Item name="businessName" label={t('business.businessName', 'שם העסק')}>
                          <Input />
                        </Form.Item>
                      </Col>
                    </Row>
                    <Row gutter={16}>
                      <Col xs={24}>
                        <Form.Item name="businessAddress" label={t('business.businessAddress', 'כתובת העסק')}>
                          <Input.TextArea />
                        </Form.Item>
                      </Col>
                    </Row>
                    {businessType === 'authorized_dealer' && (
                      <Row gutter={16}>
                        <Col xs={24} sm={12}>
                          <Form.Item name="vatRate" label={t('business.vatRate', 'שיעור מע"מ')}>
                            <VATRateSelector />
                          </Form.Item>
                        </Col>
                        <Col xs={24} sm={12}>
                          <Form.Item name="vatReportingPeriod" label={t('business.vatReportingPeriod', 'תקופת דיווח מע"מ')}>
                            <Select>
                              <Select.Option value="monthly">{t('vat.monthly', 'חודשי')}</Select.Option>
                              <Select.Option value="bi_monthly">{t('vat.biMonthly', 'דו-חודשי')}</Select.Option>
                              <Select.Option value="quarterly">{t('vat.quarterly', 'רבעוני')}</Select.Option>
                            </Select>
                          </Form.Item>
                        </Col>
                      </Row>
                    )}
                  </>
                );
              }
              return null;
            }}
          </Form.Item>

          <SectionTitle level={4}>
            {t('committee.contactInfo', 'פרטי קשר')}
          </SectionTitle>

          <Row gutter={16}>
            <Col xs={24} sm={8}>
              <Form.Item
                name="contactName"
                label={t('committee.contactName', 'שם איש קשר')}
              >
                <Input placeholder={t('committee.contactNamePlaceholder', 'שם איש קשר')} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item
                name="contactPhone"
                label={t('committee.contactPhone', 'טלפון')}
              >
                <Input placeholder={t('committee.contactPhonePlaceholder', 'מספר טלפון')} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item
                name="contactEmail"
                label={t('committee.contactEmail', 'אימייל')}
                rules={[{ type: 'email', message: t('common.invalidEmail', 'אימייל לא תקין') }]}
              >
                <Input placeholder={t('committee.contactEmailPlaceholder', 'כתובת אימייל')} />
              </Form.Item>
            </Col>
          </Row>

          <SectionTitle level={4}>
            <BankOutlined style={{ marginLeft: 10 }} />
            {t('committee.bankInfo', 'פרטי בנק')}
          </SectionTitle>

          <Row gutter={16}>
            <Col xs={24} sm={8}>
              <Form.Item
                name="bankName"
                label={t('committee.bankName', 'שם הבנק')}
              >
                <Input placeholder={t('committee.bankNamePlaceholder', 'שם הבנק')} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item
                name="bankAccountNumber"
                label={t('committee.bankAccountNumber', 'מספר חשבון')}
              >
                <Input placeholder={t('committee.bankAccountNumberPlaceholder', 'מספר חשבון')} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item
                name="bankBranch"
                label={t('committee.bankBranch', 'סניף')}
              >
                <Input placeholder={t('committee.bankBranchPlaceholder', 'מספר סניף')} />
              </Form.Item>
            </Col>
          </Row>

          <SectionTitle level={4}>
            {t('committee.retroactiveSettings', 'הגדרות רטרואקטיביות')}
          </SectionTitle>

          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="retroactiveMonths"
                label={t('committee.retroactiveMonths', 'מספר חודשים רטרואקטיביים')}
                tooltip={t('committee.retroactiveMonthsTooltip', 'כמה חודשים אחורה להציג חודשים שלא שולמו (השאר ריק ללא הגבלה)')}
              >
                <InputNumber
                  min={0}
                  max={120}
                  style={{ width: '100%' }}
                  placeholder={t('committee.noLimit', 'ללא הגבלה')}
                />
              </Form.Item>
            </Col>
          </Row>

          <Divider />

          <SectionTitle level={4}>
            <HomeOutlined style={{ marginLeft: 10 }} />
            {t('committee.buildings', 'מבנים')}
          </SectionTitle>

          <div style={{ marginBottom: 20 }}>
            <p>{t('committee.buildingsCount', 'מספר מבנים')}: <strong>{buildings.length}</strong></p>
            <p style={{ color: 'var(--text-secondary-color, #666)', fontSize: '0.9rem' }}>
              {t('committee.buildingsNote', 'ניהול מבנים ודירות מתבצע בעמוד ניהול ועד הבית')}
            </p>
          </div>

          <Form.Item>
            <Space>
              <Button 
                type="primary" 
                htmlType="submit" 
                icon={<SaveOutlined />}
                loading={loading}
              >
                {t('common.save', 'שמור')}
              </Button>
              <Button onClick={() => form.resetFields()}>
                {t('common.reset', 'איפוס')}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </PageContainer>
    </Layout>
  );
});

