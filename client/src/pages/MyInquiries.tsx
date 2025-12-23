import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useNavigate } from 'react-router-dom';
import { Table, Typography, Spin, Card, Tag, Modal, Button, Space, message, Tabs } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { ownerInquiryStore } from '../stores/OwnerInquiries/owner-inquiry.store';
import { inquiryMessageStore } from '../stores/InquiryMessages/inquiry-message.store';
import { userStore } from '../stores/Users/user.store';
import { Badge } from 'antd';
import { Layout } from '../components/Layout';
import { InquiryThread } from '../components/InquiryThread';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { InquiryStatus } from '../stores/OwnerInquiries/owner-inquiry.interface';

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

const ResponseBox = styled.div`
  margin-top: 8px;
  padding: 12px;
  background: ${props => props.theme.mode === 'dark' ? '#1a3a5a' : '#e6f7ff'};
  border-radius: 4px;
  color: ${props => props.theme.colors.text};
`;

export const MyInquiries = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [selectedInquiry, setSelectedInquiry] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      if (userStore.currentUser?.ownerId) {
        await Promise.all([
          ownerInquiryStore.loadOwnerInquiries(),
          inquiryMessageStore.loadUnreadCount(true),
          inquiryMessageStore.loadStatusChangesCount()
        ]);
      } else if (userStore.currentUser && !userStore.currentUser.ownerId) {
        await userStore.fetchCurrentUser();
        if (userStore.currentUser?.ownerId) {
          await Promise.all([
            ownerInquiryStore.loadOwnerInquiries(),
            inquiryMessageStore.loadUnreadCount(true),
            inquiryMessageStore.loadStatusChangesCount()
          ]);
        }
      }
    };
    
    loadData();
    // No polling here - OwnerLayout handles it
  }, [userStore.currentUser?.ownerId]);

  const getStatusColor = (status: InquiryStatus) => {
    switch (status) {
      case InquiryStatus.Open:
        return 'blue';
      case InquiryStatus.InProgress:
        return 'orange';
      case InquiryStatus.Closed:
        return 'green';
      default:
        return 'default';
    }
  };

  const columns = [
    {
      title: t('inquiries.subject', 'נושא'),
      key: 'subject',
      render: (_: any, record: any) => record.displaySubject,
    },
    {
      title: t('inquiries.apartment', 'דירה'),
      key: 'apartment',
      render: (_: any, record: any) => 
        `דירה ${record.apartment?.number || ''}${record.building?.name ? ` - ${record.building.name}` : ''}`,
    },
    {
      title: t('inquiries.status', 'סטטוס'),
      dataIndex: 'status',
      key: 'status',
      render: (status: InquiryStatus) => (
        <Tag color={getStatusColor(status)}>
          {status === InquiryStatus.Open ? 'פתוח' : 
           status === InquiryStatus.InProgress ? 'בטיפול' : 'סגור'}
        </Tag>
      ),
    },
    {
      title: t('inquiries.date', 'תאריך'),
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: Date) => new Date(date).toLocaleDateString('he-IL', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
      sorter: (a: any, b: any) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    },
    {
      title: t('common.actions', 'פעולות'),
      key: 'actions',
      render: (_: any, record: any) => (
        <Button type="link" onClick={() => setSelectedInquiry(record.id)}>
          {t('inquiries.viewDetails', 'צפה בפרטים')}
        </Button>
      ),
    },
  ];

  const handleViewDetails = async (id: string) => {
    try {
      await ownerInquiryStore.loadInquiry(id);
      // Mark inquiry as viewed
      await ownerInquiryStore.markAsViewed(id);
      // Reload status changes count after marking as viewed
      await inquiryMessageStore.loadStatusChangesCount();
      setSelectedInquiry(id);
    } catch (error: any) {
      message.error(error.response?.data?.error || error.message || 'שגיאה בטעינת הפנייה');
    }
  };

  if (!userStore.currentUser) {
    return (
      <Layout>
        <PageContainer>
          <Title level={2}>{t('inquiries.myInquiries', 'הפניות שלי')}</Title>
        </PageContainer>
      </Layout>
    );
  }

  const inquiry = selectedInquiry ? ownerInquiryStore.inquiries.find(i => i.id === selectedInquiry) : null;

  return (
    <Layout>
      <PageContainer>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Title level={2} style={{ margin: 0 }}>{t('inquiries.myInquiries', 'הפניות שלי')}</Title>
            {inquiryMessageStore.unreadCount > 0 && (
              <Badge count={inquiryMessageStore.unreadCount} showZero={false}>
                <span></span>
              </Badge>
            )}
          </div>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => navigate('/create-inquiry')}
          >
            {t('inquiries.createNew', 'פנייה חדשה')}
          </Button>
        </div>

        {ownerInquiryStore.isLoading ? (
          <Spin />
        ) : ownerInquiryStore.inquiries.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px' }}>
            <p>{t('inquiries.noInquiries', 'אין פניות')}</p>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => navigate('/create-inquiry')}
              style={{ marginTop: 16 }}
            >
              {t('inquiries.createFirst', 'צור פנייה ראשונה')}
            </Button>
          </div>
        ) : (
          <Table
            columns={columns}
            dataSource={ownerInquiryStore.inquiries}
            rowKey="id"
            pagination={{ pageSize: 10 }}
            scroll={{ x: 'max-content' }}
            onRow={(record) => ({
              onClick: () => handleViewDetails(record.id),
              style: { cursor: 'pointer' }
            })}
          />
        )}

        <Modal
          title={t('inquiries.inquiryDetails', 'פרטי הפנייה')}
          open={!!selectedInquiry}
          onCancel={async () => {
            setSelectedInquiry(null);
            // Reload unread count after closing modal to ensure badge is updated
            if (userStore.currentUser?.ownerId) {
              await Promise.all([
                inquiryMessageStore.loadUnreadCount(true),
                inquiryMessageStore.loadStatusChangesCount()
              ]).catch(() => {
                // Silently fail
              });
            }
          }}
          footer={[
            <Button key="close" onClick={async () => {
              setSelectedInquiry(null);
              // Reload unread count after closing modal to ensure badge is updated
              if (userStore.currentUser?.ownerId) {
                await Promise.all([
                  inquiryMessageStore.loadUnreadCount(true),
                  inquiryMessageStore.loadStatusChangesCount()
                ]).catch(() => {
                  // Silently fail
                });
              }
            }}>
              {t('common.close', 'סגור')}
            </Button>
          ]}
          width={900}
        >
          {inquiry && (
            <Tabs
              defaultActiveKey="details"
              items={[
                {
                  key: 'details',
                  label: t('inquiries.details', 'פרטים'),
                  children: (
                    <Space direction="vertical" size="large" style={{ width: '100%' }}>
                      <div>
                        <Text strong>{t('inquiries.subject', 'נושא')}: </Text>
                        <Text>{inquiry.displaySubject}</Text>
                      </div>
                      
                      <div>
                        <Text strong>{t('inquiries.apartment', 'דירה')}: </Text>
                        <Text>דירה {inquiry.apartment?.number || ''}{inquiry.building?.name ? ` - ${inquiry.building.name}` : ''}</Text>
                      </div>
                      
                      <div>
                        <Text strong>{t('inquiries.status', 'סטטוס')}: </Text>
                        <Tag color={getStatusColor(inquiry.status)}>
                          {inquiry.statusLabel}
                        </Tag>
                      </div>
                      
                      <div>
                        <Text strong>{t('inquiries.date', 'תאריך')}: </Text>
                        <Text>{new Date(inquiry.createdAt).toLocaleDateString('he-IL', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}</Text>
                      </div>
                      
                      <div>
                        <Text strong>{t('inquiries.content', 'תוכן הפנייה')}: </Text>
                        <ContentBox>
                          <Text>{inquiry.content}</Text>
                        </ContentBox>
                      </div>
                      
                      {inquiry.response && (
                        <div>
                          <Text strong>{t('inquiries.response', 'תגובת הועד')}: </Text>
                          <ResponseBox>
                            <Text>{inquiry.response}</Text>
                          </ResponseBox>
                        </div>
                      )}
                    </Space>
                  )
                },
                {
                  key: 'messages',
                  label: t('inquiries.messages', 'התכתבות'),
                  children: selectedInquiry ? <InquiryThread key={inquiry.id} inquiryId={inquiry.id} isOwner={true} /> : null
                }
              ]}
            />
          )}
        </Modal>
      </PageContainer>
    </Layout>
  );
});

