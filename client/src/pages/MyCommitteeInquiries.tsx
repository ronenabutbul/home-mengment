import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { Table, Typography, Spin, Card, Tag, Modal, Badge } from 'antd';
import { committeeInquiryStore } from '../stores/CommitteeInquiries/committee-inquiry.store';
import { userStore } from '../stores/Users/user.store';
import { Layout } from '../components/Layout';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { CommitteeInquirySubject } from '../stores/CommitteeInquiries/committee-inquiry.interface';

const { Title, Text } = Typography;

const PageContainer = styled(Card)`
  background: ${props => props.theme.colors.surface};
  border-radius: 15px;
`;

const ContentBox = styled.div`
  margin-top: 8px;
  padding: 12px;
  background: ${props => props.theme.mode === 'dark' ? '#2d2d2d' : '#f5f5f5'};
  border-radius: 4px;
  color: ${props => props.theme.colors.text};
`;

export const MyCommitteeInquiries = observer(() => {
  const { t } = useTranslation();
  const [selectedInquiry, setSelectedInquiry] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      if (userStore.currentUser?.ownerId) {
        await Promise.all([
          committeeInquiryStore.loadOwnerInquiries(),
          committeeInquiryStore.loadUnreadCount()
        ]);
      } else if (userStore.currentUser && !userStore.currentUser.ownerId) {
        await userStore.fetchCurrentUser();
        if (userStore.currentUser?.ownerId) {
          await Promise.all([
            committeeInquiryStore.loadOwnerInquiries(),
            committeeInquiryStore.loadUnreadCount()
          ]);
        }
      }
    };
    
    loadData();
    // No polling here - OwnerLayout handles it
  }, [userStore.currentUser?.ownerId]);

  const handleViewDetails = async (id: string) => {
    try {
      await committeeInquiryStore.markAsViewed(id);
      setSelectedInquiry(id);
      setModalVisible(true);
      // Reload unread count
      await committeeInquiryStore.loadUnreadCount();
    } catch (error: any) {
      console.error('Failed to mark inquiry as viewed:', error);
    }
  };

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
      render: (isRead: boolean) => (
        <Tag color={isRead ? 'green' : 'red'}>
          {isRead ? t('common.yes', 'כן') : t('common.no', 'לא')}
        </Tag>
      ),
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
    {
      title: t('common.actions', 'פעולות'),
      key: 'actions',
      render: (_: any, record: any) => (
        <a onClick={() => handleViewDetails(record.id)}>
          {t('common.view', 'צפה')}
        </a>
      ),
    },
  ];

  const inquiry = selectedInquiry 
    ? committeeInquiryStore.inquiries.find(i => i.id === selectedInquiry)
    : null;

  if (!userStore.currentUser) {
    return (
      <Layout>
        <PageContainer>
          <Title level={2}>{t('committee.inquiries', 'פניות מהועד')}</Title>
        </PageContainer>
      </Layout>
    );
  }

  return (
    <Layout>
      <PageContainer>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Title level={2} style={{ margin: 0 }}>{t('committee.inquiries', 'פניות מהועד')}</Title>
            {committeeInquiryStore.unreadCount > 0 && (
              <Badge count={committeeInquiryStore.unreadCount} showZero={false}>
                <span></span>
              </Badge>
            )}
          </div>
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

        <Modal
          title={inquiry ? getSubjectLabel(inquiry.subject) : ''}
          open={modalVisible}
          onCancel={() => {
            setModalVisible(false);
            setSelectedInquiry(null);
            // Reload unread count after closing
            committeeInquiryStore.loadUnreadCount();
          }}
          footer={null}
          width={600}
        >
          {inquiry && (
            <div>
              <div style={{ marginBottom: 16 }}>
                <Text type="secondary">
                  {new Date(inquiry.createdAt).toLocaleDateString('he-IL', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </Text>
              </div>
              <ContentBox>
                <Text style={{ whiteSpace: 'pre-wrap' }}>{inquiry.content}</Text>
              </ContentBox>
            </div>
          )}
        </Modal>
      </PageContainer>
    </Layout>
  );
});


