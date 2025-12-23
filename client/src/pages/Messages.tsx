import { useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import { useNavigate } from 'react-router-dom';
import { Card, Typography, Spin, Tag, Space, Button } from 'antd';
import { messageStore } from '../stores/Messages/message.store';
import { userStore } from '../stores/Users/user.store';
import { Layout } from '../components/Layout';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

const { Title, Text } = Typography;

const PageContainer = styled(Card)`
  background: ${props => props.theme.colors.surface};
  border-radius: 15px;
`;

const MessageCard = styled(Card)<{ urgent?: boolean; isRead?: boolean }>`
  margin-bottom: 15px;
  border: ${props => props.urgent ? '2px solid #ffc107' : '1px solid ' + props.theme.colors.border};
  background: ${props => {
    if (props.urgent && !props.isRead) return '#fff3cd';
    if (!props.isRead) return '#f0f0f0';
    return props.theme.colors.surface;
  }};
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:hover {
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    transform: translateY(-2px);
  }
`;

export const Messages = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const ownerId = userStore.currentUser?.ownerId;

  useEffect(() => {
    const loadData = async () => {
      if (userStore.currentUser?.ownerId || userStore.currentUser?.committeeId) {
        await messageStore.loadMessages();
      } else if (userStore.currentUser && !userStore.currentUser.ownerId && !userStore.currentUser.committeeId) {
        await userStore.fetchCurrentUser();
        if (userStore.currentUser?.ownerId || userStore.currentUser?.committeeId) {
          await messageStore.loadMessages();
        }
      }
    };
    
    loadData();
  }, [userStore.currentUser?.ownerId, userStore.currentUser?.committeeId, userStore.currentUser]);

  const handleMessageClick = async (messageId: string) => {
    // Mark as read when clicked
    const message = messageStore.messages.find(m => m.id === messageId);
    if (message && !message.isRead) {
      await messageStore.markAsRead(messageId);
    }
    // Navigate to message detail (could be expanded later)
    // For now, just scroll to message
  };

  if (!userStore.currentUser) {
    return (
      <Layout>
        <PageContainer>
          <Title level={2}>{t('ownerPortal.committeeMessages', 'הודעות ועד הבית')}</Title>
        </PageContainer>
      </Layout>
    );
  }

  const unreadCount = messageStore.messages.filter(m => !m.isRead).length;

  return (
    <Layout>
      <PageContainer>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <Title level={2} style={{ margin: 0 }}>{t('ownerPortal.committeeMessages', 'הודעות ועד הבית')}</Title>
          {unreadCount > 0 && (
            <Tag color="red">{unreadCount} {t('ownerPortal.unread', 'לא נקראו')}</Tag>
          )}
        </div>

        {messageStore.isLoading ? (
          <Spin />
        ) : messageStore.messages.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px' }}>
            <p>{t('ownerPortal.noMessages', 'אין הודעות חדשות')}</p>
          </div>
        ) : (
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            {messageStore.messages
              .sort((a, b) => {
                // Sort by unread first, then by date
                if (a.isRead !== b.isRead) {
                  return a.isRead ? 1 : -1;
                }
                return new Date(b.date).getTime() - new Date(a.date).getTime();
              })
              .map((msg) => (
                <MessageCard
                  key={msg.id}
                  urgent={msg.isUrgent}
                  isRead={msg.isRead}
                  onClick={() => handleMessageClick(msg.id)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                        <Title level={4} style={{ margin: 0 }}>{msg.title}</Title>
                        {msg.isUrgent && <Tag color="warning">{t('ownerPortal.urgent', 'דחוף')}</Tag>}
                        {!msg.isRead && <Tag color="blue">{t('ownerPortal.new', 'חדש')}</Tag>}
                      </div>
                      <Text>{msg.content}</Text>
                      <div style={{ marginTop: 8, fontSize: '0.9rem', color: 'var(--text-secondary-color, #666)' }}>
                        {new Date(msg.date).toLocaleDateString('he-IL', {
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
      </PageContainer>
    </Layout>
  );
});





