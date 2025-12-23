import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { Card, Typography, Spin, Tag, Space, Modal } from 'antd';
import { broadcastMessageStore } from '../stores/BroadcastMessages/broadcast-message.store';
import { userStore } from '../stores/Users/user.store';
import { Layout } from '../components/Layout';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

const { Title, Text } = Typography;

const PageContainer = styled(Card)`
  background: ${props => props.theme.colors.surface};
  border-radius: 15px;
`;

const MessageCard = styled(Card).withConfig({
  shouldForwardProp: (prop) => prop !== 'urgent' && prop !== 'isRead',
})<{ urgent?: boolean; isRead?: boolean }>`
  margin-bottom: 15px;
  border: ${props => {
    const theme = props.theme as any;
    if (props.urgent) {
      // Urgent messages - yellow border
      return theme?.mode === 'dark' ? '2px solid rgba(255, 193, 7, 0.6)' : '2px solid #ffc107';
    }
    return `1px solid ${theme?.colors?.border || (theme?.mode === 'dark' ? '#434343' : '#e0e0e0')}`;
  }};
  background: ${props => {
    const theme = props.theme as any;
    const isDark = theme?.mode === 'dark';
    
    if (props.urgent && !props.isRead) {
      // Urgent unread - subtle yellow background in dark mode
      return isDark ? 'rgba(255, 193, 7, 0.12)' : '#fff3cd';
    }
    if (!props.isRead) {
      // Unread - subtle highlight in dark mode
      return isDark ? 'rgba(102, 126, 234, 0.08)' : '#f0f0f0';
    }
    return theme?.colors?.surface || (isDark ? '#1f1f1f' : '#ffffff');
  }};
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:hover {
    box-shadow: ${props => {
      const theme = props.theme as any;
      return theme?.mode === 'dark' 
        ? '0 4px 12px rgba(0, 0, 0, 0.3)' 
        : '0 4px 12px rgba(0, 0, 0, 0.1)';
    }};
    transform: translateY(-2px);
  }
  
  .ant-card-body {
    color: ${props => {
      const theme = props.theme as any;
      return theme?.colors?.text || (theme?.mode === 'dark' ? '#ffffff' : '#333333');
    }};
  }
`;

export const MyBroadcastMessages = observer(() => {
  const { t } = useTranslation();
  const [selectedMessage, setSelectedMessage] = useState<any>(null);
  const [modalVisible, setModalVisible] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      if (userStore.currentUser?.ownerId) {
        await Promise.all([
          broadcastMessageStore.loadOwnerMessages(),
          broadcastMessageStore.loadUnreadCount()
        ]);
      } else if (userStore.currentUser && !userStore.currentUser.ownerId) {
        await userStore.fetchCurrentUser();
        if (userStore.currentUser?.ownerId) {
          await Promise.all([
            broadcastMessageStore.loadOwnerMessages(),
            broadcastMessageStore.loadUnreadCount()
          ]);
        }
      }
    };
    
    loadData();
    // No polling here - OwnerLayout handles it
  }, [userStore.currentUser?.ownerId]);

  const handleMessageClick = async (message: any) => {
    setSelectedMessage(message);
    setModalVisible(true);
    
    // Mark as read if not already read
    if (!message.isRead) {
      try {
        await broadcastMessageStore.markAsRead(message.id);
      } catch (error) {
        console.error('Failed to mark message as read:', error);
      }
    }
  };

  if (!userStore.currentUser) {
    return (
      <Layout>
        <PageContainer>
          <Title level={2}>{t('broadcast.messages', 'הודעות שידור')}</Title>
        </PageContainer>
      </Layout>
    );
  }

  const unreadCount = broadcastMessageStore.messages.filter(m => !m.isRead).length;

  return (
    <Layout>
      <PageContainer>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <Title level={2} style={{ margin: 0 }}>{t('broadcast.messages', 'הודעות שידור')}</Title>
          {unreadCount > 0 && (
            <Tag color="red">{unreadCount} {t('broadcast.unread', 'לא נקראו')}</Tag>
          )}
        </div>

        {broadcastMessageStore.isLoading ? (
          <Spin />
        ) : broadcastMessageStore.messages.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px' }}>
            <p>{t('broadcast.noMessages', 'אין הודעות חדשות')}</p>
          </div>
        ) : (
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            {broadcastMessageStore.messages
              .slice()
              .sort((a, b) => {
                // Sort by unread first, then by date
                if (a.isRead !== b.isRead) {
                  return a.isRead ? 1 : -1;
                }
                return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
              })
              .map((msg) => (
                <MessageCard
                  key={msg.id}
                  urgent={msg.isUrgent}
                  isRead={msg.isRead}
                  onClick={() => handleMessageClick(msg)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                        <Title level={4} style={{ margin: 0, color: 'inherit' }}>{msg.title}</Title>
                        {msg.isUrgent && <Tag color="warning">{t('broadcast.urgent', 'דחוף')}</Tag>}
                        {!msg.isRead && <Tag color="blue">{t('broadcast.new', 'חדש')}</Tag>}
                      </div>
                      <Text style={{ 
                        color: 'inherit',
                        display: 'block'
                      }}>{msg.content.length > 200 ? msg.content.substring(0, 200) + '...' : msg.content}</Text>
                      <div style={{ 
                        marginTop: 8, 
                        fontSize: '0.9rem', 
                        color: 'inherit',
                        opacity: 0.7
                      }}>
                        {new Date(msg.createdAt).toLocaleDateString('he-IL', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </div>
                    </div>
                  </div>
                </MessageCard>
              ))}
          </Space>
        )}

        <Modal
          title={selectedMessage?.title}
          open={modalVisible}
          onCancel={() => {
            setModalVisible(false);
            setSelectedMessage(null);
          }}
          footer={null}
          width={600}
        >
          {selectedMessage && (
            <div>
              <div style={{ marginBottom: 16 }}>
                <Space>
                  {selectedMessage.isUrgent && <Tag color="warning">{t('broadcast.urgent', 'דחוף')}</Tag>}
                  <Text type="secondary">
                    {new Date(selectedMessage.createdAt).toLocaleDateString('he-IL', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </Text>
                </Space>
              </div>
              <Text style={{ whiteSpace: 'pre-wrap' }}>{selectedMessage.content}</Text>
            </div>
          )}
        </Modal>
      </PageContainer>
    </Layout>
  );
});


