import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useNavigate } from 'react-router-dom';
import { Form, Input, Select, Button, Card, Typography, message, Spin, Alert, Radio } from 'antd';
import { committeeInquiryStore } from '../stores/CommitteeInquiries/committee-inquiry.store';
import { ownerStore } from '../stores/Owners/owner.store';
import { apartmentStore } from '../stores/Apartments/apartment.store';
import { userStore } from '../stores/Users/user.store';
import { Layout } from '../components/Layout';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { CommitteeInquirySubject } from '../stores/CommitteeInquiries/committee-inquiry.interface';

const { Title } = Typography;
const { TextArea } = Input;

const PageContainer = styled(Card)`
  background: ${props => props.theme.colors.surface};
  border-radius: 15px;
  max-width: 800px;
  margin: 0 auto;
`;

const OwnerInfoBox = styled.div`
  margin-bottom: 16px;
  padding: 12px;
  background: ${props => props.theme.mode === 'dark' ? '#2d2d2d' : '#f5f5f5'};
  border-radius: 4px;
  color: ${props => props.theme.colors.text};
`;

export const CreateCommitteeInquiry = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [selectionMode, setSelectionMode] = useState<'owner' | 'apartment'>('owner');
  const [selectedOwnerId, setSelectedOwnerId] = useState<string | null>(null);
  const [selectedApartmentId, setSelectedApartmentId] = useState<string | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<string>('');

  useEffect(() => {
    const loadData = async () => {
      if (userStore.currentUser?.committeeId) {
        await Promise.all([
          ownerStore.loadOwners(),
          apartmentStore.loadApartments()
        ]);
      } else if (userStore.currentUser && !userStore.currentUser.committeeId) {
        await userStore.fetchCurrentUser();
        if (userStore.currentUser?.committeeId) {
          await Promise.all([
            ownerStore.loadOwners(),
            apartmentStore.loadApartments()
          ]);
        }
      }
    };
    
    loadData();
  }, [userStore.currentUser?.committeeId]);

  const handleOwnerChange = (ownerId: string) => {
    setSelectedOwnerId(ownerId);
    // Find tenant's apartments (where tenantId = ownerId)
    const tenantApartments = apartmentStore.apartments.filter(a => a.tenantId === ownerId);
    // If tenant has exactly one apartment, select it automatically
    if (tenantApartments.length === 1) {
      setSelectedApartmentId(tenantApartments[0].id);
    } else {
      setSelectedApartmentId(null); // Reset apartment selection when tenant changes
    }
  };

  const handleApartmentChange = (apartmentId: string) => {
    setSelectedApartmentId(apartmentId);
    // Find tenant from apartment (tenant is who receives the inquiry)
    const apartment = apartmentStore.apartments.find(a => a.id === apartmentId);
    if (apartment && apartment.tenantId) {
      setSelectedOwnerId(apartment.tenantId);
    }
  };

  const handleSelectionModeChange = (mode: 'owner' | 'apartment') => {
    setSelectionMode(mode);
    setSelectedOwnerId(null);
    setSelectedApartmentId(null);
    form.setFieldsValue({ ownerId: undefined, apartmentId: undefined });
  };

  const handleSubmit = async (values: any) => {
    if (selectionMode === 'owner') {
      if (!selectedOwnerId) {
        message.error(t('committee.selectOwner', 'נא לבחור דייר'));
        return;
      }

      const tenantApartments = apartmentStore.apartments.filter(a => a.tenantId === selectedOwnerId);
      if (tenantApartments.length === 0) {
        message.error(t('committee.noApartments', 'לדייר זה אין דירות'));
        return;
      }

      // If tenant has multiple apartments, apartmentId must be selected
      if (tenantApartments.length > 1 && !selectedApartmentId) {
        message.error(t('committee.selectApartment', 'נא לבחור דירה ספציפית'));
        return;
      }

    } else {
      // Selection mode is 'apartment'
      if (!selectedApartmentId) {
        message.error(t('committee.selectApartment', 'נא לבחור דירה'));
        return;
      }

      if (!selectedOwnerId) {
        message.error(t('committee.noOwnerForApartment', 'לא נמצא דייר לדירה זו'));
        return;
      }
    }

    try {
      // Determine final apartmentId
      let finalApartmentId: string | undefined = undefined;
      if (selectionMode === 'apartment') {
        finalApartmentId = selectedApartmentId || undefined;
      } else {
        // Selection mode is 'owner' (actually tenant)
        const tenantApartments = apartmentStore.apartments.filter(a => a.tenantId === selectedOwnerId);
        if (tenantApartments.length === 1) {
          finalApartmentId = tenantApartments[0].id;
        } else if (selectedApartmentId) {
          finalApartmentId = selectedApartmentId;
        }
      }

      await committeeInquiryStore.createInquiry({
        ownerId: selectedOwnerId!,
        apartmentId: finalApartmentId,
        subject: values.subject,
        content: values.content,
      });
      
      message.success(t('committee.inquiryCreated', 'הפנייה נוצרה בהצלחה'));
      navigate('/committee/inquiries');
    } catch (error: any) {
      message.error(error.response?.data?.error || error.message || t('common.error', 'שגיאה ביצירת הפנייה'));
    }
  };

  const subjectOptions = [
    { value: CommitteeInquirySubject.Maintenance, label: 'תחזוקה ותיקונים' },
    { value: CommitteeInquirySubject.Cleaning, label: 'ניקיון' },
    { value: CommitteeInquirySubject.Safety, label: 'בטיחות' },
    { value: CommitteeInquirySubject.Neighbors, label: 'בעיות שכנים' },
    { value: CommitteeInquirySubject.Payments, label: 'תשלומים וחשבונות' },
    { value: CommitteeInquirySubject.Parking, label: 'בעיות חניה' },
    { value: CommitteeInquirySubject.Elevator, label: 'בעיות מעלית' },
    { value: CommitteeInquirySubject.Utilities, label: 'בעיות מים/חשמל/גז' },
    { value: CommitteeInquirySubject.Gardening, label: 'בעיות גינון' },
    { value: CommitteeInquirySubject.Security, label: 'בעיות אבטחה' },
    { value: CommitteeInquirySubject.Other, label: 'אחר' },
  ];

  const selectedOwner = selectedOwnerId 
    ? ownerStore.owners.find(o => o.id === selectedOwnerId)
    : null;

  const selectedOwnerApartments = selectedOwner
    ? apartmentStore.apartments.filter(a => a.ownerId === selectedOwnerId)
    : [];

  const selectedApartment = selectedApartmentId
    ? apartmentStore.apartments.find(a => a.id === selectedApartmentId)
    : null;

  // Format apartment display: "Building Name - Apartment Number"
  const formatApartmentDisplay = (apartment: typeof selectedApartment) => {
    if (!apartment) return '';
    return `${apartment.building?.name || ''} - דירה ${apartment.number}`;
  };

  if (!userStore.currentUser) {
    return (
      <Layout>
        <PageContainer>
          <Title level={2}>{t('committee.createInquiry', 'יצירת פנייה לדייר')}</Title>
        </PageContainer>
      </Layout>
    );
  }

  if (ownerStore.isLoading || apartmentStore.isLoading) {
    return (
      <Layout>
        <PageContainer>
          <Spin />
        </PageContainer>
      </Layout>
    );
  }

  return (
    <Layout>
      <PageContainer>
        <Title level={2}>{t('committee.createInquiry', 'יצירת פנייה לדייר')}</Title>

        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
        >
          <Form.Item
            label={t('committee.selectionMethod', 'שיטת בחירה')}
            rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
          >
            <Radio.Group
              value={selectionMode}
              onChange={(e) => handleSelectionModeChange(e.target.value)}
              style={{ width: '100%' }}
            >
              <Radio value="owner">{t('committee.selectByOwner', 'בחירה לפי דייר')}</Radio>
              <Radio value="apartment">{t('committee.selectByApartment', 'בחירה לפי דירה')}</Radio>
            </Radio.Group>
          </Form.Item>

          {selectionMode === 'owner' ? (
            <>
              <Form.Item
                name="ownerId"
                label={t('committee.selectOwner', 'בחר דייר')}
                rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
              >
                <Select
                  placeholder={t('committee.selectOwnerPlaceholder', 'בחר דייר מהרשימה')}
                  showSearch
                  optionFilterProp="children"
                  onChange={handleOwnerChange}
                  value={selectedOwnerId}
                  filterOption={(input, option) =>
                    (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                  }
                >
                  {ownerStore.owners.map((owner) => (
                    <Select.Option key={owner.id} value={owner.id} label={owner.name}>
                      {owner.name} {owner.email ? `(${owner.email})` : ''}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>

              {selectedOwner && selectedOwnerApartments.length > 0 && (
                <>
                  {selectedOwnerApartments.length > 1 ? (
                    <Form.Item
                      name="apartmentId"
                      label={t('committee.selectApartment', 'בחר דירה')}
                      rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
                    >
                      <Select
                        placeholder={t('committee.selectApartmentPlaceholder', 'בחר דירה')}
                        onChange={handleApartmentChange}
                        value={selectedApartmentId}
                      >
                        {selectedOwnerApartments.map((apartment) => (
                          <Select.Option key={apartment.id} value={apartment.id}>
                            {formatApartmentDisplay(apartment)}
                          </Select.Option>
                        ))}
                      </Select>
                    </Form.Item>
                  ) : (
                    <Form.Item>
                      <Alert
                        message={t('committee.singleApartment', 'דירה יחידה')}
                        description={formatApartmentDisplay(selectedOwnerApartments[0])}
                        type="info"
                        showIcon
                      />
                    </Form.Item>
                  )}
                </>
              )}

              {selectedOwner && (
                <OwnerInfoBox>
                  <div><strong>{t('committee.tenant', 'דייר')}:</strong> {selectedOwner.name}</div>
                  {selectedOwner.email && <div><strong>{t('common.email', 'אימייל')}:</strong> {selectedOwner.email}</div>}
                  {selectedOwner.phone && <div><strong>{t('common.phone', 'טלפון')}:</strong> {selectedOwner.phone}</div>}
                  {selectedApartment && (
                    <>
                      <div>
                        <strong>{t('committee.selectedApartment', 'דירה נבחרת')}:</strong> {formatApartmentDisplay(selectedApartment)}
                      </div>
                      {selectedApartment.owner && selectedApartment.owner.id !== selectedOwner.id && (
                        <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid #d9d9d9' }}>
                          <div><strong>{t('committee.propertyOwner', 'בעל הנכס')}:</strong> {selectedApartment.owner.name}</div>
                          {selectedApartment.owner.email && <div><strong>{t('common.email', 'אימייל')}:</strong> {selectedApartment.owner.email}</div>}
                          {selectedApartment.owner.phone && <div><strong>{t('common.phone', 'טלפון')}:</strong> {selectedApartment.owner.phone}</div>}
                        </div>
                      )}
                    </>
                  )}
                </OwnerInfoBox>
              )}
            </>
          ) : (
            <>
              <Form.Item
                name="apartmentId"
                label={t('committee.selectApartment', 'בחר דירה')}
                rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
              >
                <Select
                  placeholder={t('committee.selectApartmentPlaceholder', 'בחר דירה')}
                  showSearch
                  onChange={handleApartmentChange}
                  value={selectedApartmentId}
                  filterOption={(input, option) => {
                    const label = option?.label || '';
                    return label.toLowerCase().includes(input.toLowerCase());
                  }}
                >
                  {apartmentStore.apartments.map((apartment) => {
                    const displayText = formatApartmentDisplay(apartment);
                    return (
                      <Select.Option key={apartment.id} value={apartment.id} label={displayText}>
                        {displayText}
                      </Select.Option>
                    );
                  })}
                </Select>
              </Form.Item>

              {selectedApartment && selectedOwner && (
                <OwnerInfoBox>
                  <div><strong>{t('committee.selectedApartment', 'דירה נבחרת')}:</strong> {formatApartmentDisplay(selectedApartment)}</div>
                  <div><strong>{t('committee.tenant', 'דייר')}:</strong> {selectedOwner.name}</div>
                  {selectedOwner.email && <div><strong>{t('common.email', 'אימייל')}:</strong> {selectedOwner.email}</div>}
                  {selectedOwner.phone && <div><strong>{t('common.phone', 'טלפון')}:</strong> {selectedOwner.phone}</div>}
                  {selectedApartment.owner && selectedApartment.owner.id !== selectedOwner.id && (
                    <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid #d9d9d9' }}>
                      <div><strong>{t('committee.propertyOwner', 'בעל הנכס')}:</strong> {selectedApartment.owner.name}</div>
                      {selectedApartment.owner.email && <div><strong>{t('common.email', 'אימייל')}:</strong> {selectedApartment.owner.email}</div>}
                      {selectedApartment.owner.phone && <div><strong>{t('common.phone', 'טלפון')}:</strong> {selectedApartment.owner.phone}</div>}
                    </div>
                  )}
                </OwnerInfoBox>
              )}
            </>
          )}

          <Form.Item
            name="subject"
            label={t('inquiries.subject', 'נושא')}
            rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
          >
            <Select
              placeholder={t('inquiries.selectSubject', 'בחר נושא')}
              onChange={setSelectedSubject}
            >
              {subjectOptions.map(option => (
                <Select.Option key={option.value} value={option.value}>
                  {option.label}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="content"
            label={t('inquiries.content', 'תוכן')}
            rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
          >
            <TextArea
              rows={6}
              placeholder={t('inquiries.contentPlaceholder', 'הקלד את תוכן הפנייה...')}
            />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={committeeInquiryStore.isLoading} block>
              {t('committee.sendInquiry', 'שלח פנייה')}
            </Button>
          </Form.Item>
        </Form>
      </PageContainer>
    </Layout>
  );
});

