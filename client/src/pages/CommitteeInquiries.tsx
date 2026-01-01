import { useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import { useNavigate } from 'react-router-dom';
import { Table, Typography, Spin, Card, Button, Space } from 'antd';
import { committeeInquiryStore } from '../stores/CommitteeInquiries/committee-inquiry.store';
import { userStore } from '../stores/Users/user.store';
import { Layout } from '../components/Layout';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { PlusOutlined } from '@ant-design/icons';
import { CommitteeInquirySubject } from '../stores/CommitteeInquiries/committee-inquiry.interface';

const { Title } = Typography;

const PageContainer = styled(Card)`
  background: ${props => props.theme.colors.surface};
  border-radius: 15px;
`;

export const CommitteeInquiries = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  useEffect(() => {
    const loadData = async () => {
      if (userStore.currentUser?.committeeId) {
        await committeeInquiryStore.loadAllInquiries();
      } else if (userStore.currentUser && !userStore.currentUser.committeeId) {
        await userStore.fetchCurrentUser();
        if (userStore.currentUser?.committeeId) {
          await committeeInquiryStore.loadAllInquiries();
        }
      }
    };
    
    loadData();
  }, [userStore.currentUser?.committeeId]);

  const getSubjectLabel = (subject: CommitteeInquirySubject) => {
    const subjectMap: Record<CommitteeInquirySubject, string> = {
      [CommitteeInquirySubject.Maintenance]: 'תחזוקה ותיקונים',
      [CommitteeInquirySubject.Cleaning]: 'ניקיון',
      [CommitteeInquirySubject.Safety]: 'בטיחות',
      [CommitteeInquirySubject.Neighbors]: 'בעיות שכנים',
      [CommitteeInquirySubject.Payments]: 'תשלומים וחשבונות',
      [CommitteeInquirySubject.Parking]: 'בעיות חניה',
      [CommitteeInquirySubject.Elevator]: 'בעיות מעלית',
      [CommitteeInquirySubject.Utilities]: 'בעיות מים/חשמל/גז',
      [CommitteeInquirySubject.Gardening]: 'בעיות גינון',
      [CommitteeInquirySubject.Security]: 'בעיות אבטחה',
      [CommitteeInquirySubject.Other]: 'אחר',
    };
    return subjectMap[subject] || 'אחר';
  };

  const columns = [
    {
      title: t('committee.owner', 'דייר'),
      dataIndex: 'ownerName',
      key: 'ownerName',
    },
    {
      title: t('committee.apartment', 'דירה'),
      key: 'apartment',
      render: (_: any, record: any) => 
        `${record.buildingName || ''} - ${record.apartmentNumber || ''}`,
    },
    {
      title: t('inquiries.subject', 'נושא'),
      dataIndex: 'subject',
      key: 'subject',
      render: (subject: CommitteeInquirySubject) => getSubjectLabel(subject),
    },
    {
      title: t('inquiries.content', 'תוכן'),
      dataIndex: 'content',
      key: 'content',
      render: (content: string) => content.length > 100 ? content.substring(0, 100) + '...' : content,
    },
    {
      title: t('inquiries.read', 'נקרא'),
      dataIndex: 'isRead',
      key: 'isRead',
      render: (isRead: boolean) => isRead ? t('common.yes', 'כן') : t('common.no', 'לא'),
    },
    {
      title: t('inquiries.date', 'תאריך'),
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: Date | string) => {
        const d = typeof date === 'string' ? new Date(date) : date;
        return d.toLocaleString('he-IL');
      },
    },
  ];

  if (!userStore.currentUser) {
    return (
      <Layout>
        <PageContainer>
          <Title level={2}>{t('committee.inquiries', 'פניות לדיירים')}</Title>
        </PageContainer>
      </Layout>
    );
  }

  return (
    <Layout>
      <PageContainer>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <Title level={2} style={{ margin: 0 }}>{t('committee.inquiries', 'פניות לדיירים')}</Title>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => navigate('/committee/create-inquiry')}
          >
            {t('committee.createInquiry', 'יצירת פנייה')}
          </Button>
        </div>

        {committeeInquiryStore.isLoading ? (
          <Spin />
        ) : (
          <Table
            dataSource={committeeInquiryStore.inquiries}
            columns={columns}
            rowKey="id"
            pagination={{ pageSize: 10 }}
          />
        )}
      </PageContainer>
    </Layout>
  );
});







