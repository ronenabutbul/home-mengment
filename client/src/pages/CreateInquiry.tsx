import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useNavigate } from 'react-router-dom';
import { Form, Input, Select, Button, Card, Typography, message, Spin } from 'antd';
import { ownerInquiryStore } from '../stores/OwnerInquiries/owner-inquiry.store';
import { ownerStore } from '../stores/Owners/owner.store';
import { userStore } from '../stores/Users/user.store';
import { Layout } from '../components/Layout';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { InquirySubject } from '../stores/OwnerInquiries/owner-inquiry.interface';

const { Title } = Typography;
const { TextArea } = Input;

const PageContainer = styled(Card)`
  background: ${props => props.theme.colors.surface};
  border-radius: 15px;
  max-width: 800px;
  margin: 0 auto;
`;

const ApartmentInfoBox = styled.div`
  margin-bottom: 16px;
  padding: 12px;
  background: ${props => props.theme.mode === 'dark' ? '#2d2d2d' : '#f5f5f5'};
  border-radius: 4px;
  color: ${props => props.theme.colors.text};
`;

export const CreateInquiry = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [selectedSubject, setSelectedSubject] = useState<string>('');

  useEffect(() => {
    const loadData = async () => {
      if (userStore.currentUser?.ownerId) {
        await ownerStore.loadOwnerInfo();
      } else if (userStore.currentUser && !userStore.currentUser.ownerId) {
        await userStore.fetchCurrentUser();
        if (userStore.currentUser?.ownerId) {
          await ownerStore.loadOwnerInfo();
        }
      }
    };
    
    loadData();
  }, [userStore.currentUser?.ownerId]);

  const handleSubmit = async (values: any) => {
    // Use first apartment automatically
    if (ownerStore.ownerApartments.length === 0) {
      message.error(t('inquiries.noApartments', 'לא נמצאו דירות לשיוך'));
      return;
    }
    
    const firstApartment = ownerStore.ownerApartments[0];
    
    try {
      await ownerInquiryStore.createInquiry({
        apartmentId: firstApartment.id,
        subject: values.subject,
        customSubject: values.subject === InquirySubject.Other ? values.customSubject : undefined,
        content: values.content,
      });
      
      message.success(t('inquiries.created', 'הפנייה נוצרה בהצלחה'));
      navigate('/my-inquiries');
    } catch (error: any) {
      message.error(error.response?.data?.error || error.message || t('common.error', 'שגיאה ביצירת הפנייה'));
    }
  };

  const subjectOptions = [
    { value: InquirySubject.Maintenance, label: 'תחזוקה ותיקונים' },
    { value: InquirySubject.Cleaning, label: 'ניקיון' },
    { value: InquirySubject.Safety, label: 'בטיחות' },
    { value: InquirySubject.Neighbors, label: 'בעיות שכנים' },
    { value: InquirySubject.Payments, label: 'תשלומים וחשבונות' },
    { value: InquirySubject.Parking, label: 'בעיות חניה' },
    { value: InquirySubject.Elevator, label: 'בעיות מעלית' },
    { value: InquirySubject.Utilities, label: 'בעיות מים/חשמל/גז' },
    { value: InquirySubject.Gardening, label: 'בעיות גינון' },
    { value: InquirySubject.Security, label: 'בעיות אבטחה' },
    { value: InquirySubject.Other, label: 'אחר' },
  ];

  if (!userStore.currentUser) {
    return (
      <Layout>
        <PageContainer>
          <Title level={2}>{t('inquiries.create', 'יצירת פנייה')}</Title>
        </PageContainer>
      </Layout>
    );
  }

  if (ownerStore.isLoadingOwnerInfo) {
    return (
      <Layout>
        <PageContainer>
          <Spin />
        </PageContainer>
      </Layout>
    );
  }

  if (ownerStore.ownerApartments.length === 0) {
    return (
      <Layout>
        <PageContainer>
          <Title level={2}>{t('inquiries.create', 'יצירת פנייה')}</Title>
          <p>{t('inquiries.noApartments', 'לא נמצאו דירות לשיוך')}</p>
        </PageContainer>
      </Layout>
    );
  }

  const firstApartment = ownerStore.ownerApartments[0];
  const apartmentDisplay = `דירה ${firstApartment.apartmentNumber}${ownerStore.totalBuildings > 1 ? ` - בניין ${firstApartment.buildingName}` : ''}`;

  return (
    <Layout>
      <PageContainer>
        <Title level={2}>{t('inquiries.create', 'יצירת פנייה לועד הבית')}</Title>
        
        <ApartmentInfoBox>
          <strong>{t('inquiries.apartment', 'דירה')}: </strong>{apartmentDisplay}
        </ApartmentInfoBox>
        
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          style={{ marginTop: 24 }}
        >

          <Form.Item
            name="subject"
            label={t('inquiries.subject', 'נושא')}
            rules={[{ required: true, message: t('inquiries.subjectRequired', 'יש לבחור נושא') }]}
          >
            <Select
              placeholder={t('inquiries.selectSubject', 'בחר נושא')}
              options={subjectOptions}
              onChange={(value) => setSelectedSubject(value)}
            />
          </Form.Item>

          {selectedSubject === InquirySubject.Other && (
            <Form.Item
              name="customSubject"
              label={t('inquiries.customSubject', 'נושא מותאם')}
              rules={[{ required: true, message: t('inquiries.customSubjectRequired', 'יש להזין נושא מותאם') }]}
            >
              <Input placeholder={t('inquiries.enterCustomSubject', 'הזן נושא')} />
            </Form.Item>
          )}

          <Form.Item
            name="content"
            label={t('inquiries.content', 'תוכן הפנייה')}
            rules={[
              { required: true, message: t('inquiries.contentRequired', 'יש להזין תוכן') },
              { min: 10, message: t('inquiries.contentMinLength', 'התוכן חייב להכיל לפחות 10 תווים') }
            ]}
          >
            <TextArea
              rows={6}
              placeholder={t('inquiries.enterContent', 'הזן את תוכן הפנייה')}
            />
          </Form.Item>

          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              loading={ownerInquiryStore.isLoading}
              block
              size="large"
            >
              {t('inquiries.submit', 'שלח פנייה')}
            </Button>
          </Form.Item>
        </Form>
      </PageContainer>
    </Layout>
  );
});

