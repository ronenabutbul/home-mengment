import { observer } from 'mobx-react-lite';
import { Modal, List, Typography, Button, Space, Divider } from 'antd';
import { BellOutlined, QuestionCircleOutlined, MessageOutlined, NotificationOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { messageStore } from '../stores/Messages/message.store';
import { surveyStore } from '../stores/Surveys/survey.store';
import { broadcastMessageStore } from '../stores/BroadcastMessages/broadcast-message.store';
import { uiStore } from '../stores/UI/ui.store';
import { useTranslation } from 'react-i18next';

const { Text, Title } = Typography;

export const NotificationsModal = observer(() => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const unreadMessages = messageStore.messages.filter(m => !m.isRead);
  const unansweredSurveys = surveyStore.ownerSurveys.filter(s => !s.hasResponded);
  const unreadBroadcastMessages = broadcastMessageStore.messages.filter(m => !m.isRead);

  const hasNotifications = unreadMessages.length > 0 || unansweredSurveys.length > 0 || unreadBroadcastMessages.length > 0;

  const handleMessageClick = (messageId: string) => {
    navigate('/messages');
    messageStore.markAsRead(messageId);
    uiStore.closeNotificationsModal();
  };

  const handleSurveyClick = (surveyId: string) => {
    navigate(`/my-surveys/${surveyId}`);
    uiStore.closeNotificationsModal();
  };

  const handleBroadcastMessageClick = async (messageId: string) => {
    navigate('/owner/broadcast-messages');
    if (!broadcastMessageStore.messages.find(m => m.id === messageId)?.isRead) {
      await broadcastMessageStore.markAsRead(messageId);
    }
    uiStore.closeNotificationsModal();
  };

  return (
    <Modal
      title={
        <Space>
          <BellOutlined />
          <span>{t('ownerPortal.notifications', 'התראות חדשות')}</span>
        </Space>
      }
      open={uiStore.isNotificationsModalVisible}
      onCancel={() => uiStore.closeNotificationsModal()}
      footer={[
        <Button key="close" type="primary" onClick={() => uiStore.closeNotificationsModal()}>
          {t('common.close', 'סגור')}
        </Button>
      ]}
      width={600}
      centered
    >
      {!hasNotifications ? (
        <div style={{ textAlign: 'center', padding: '20px 0' }}>
          <Text type="secondary">{t('ownerPortal.noNotifications', 'אין התראות חדשות')}</Text>
        </div>
      ) : (
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          {/* הודעות מהועד */}
          {unreadMessages.length > 0 && (
            <div>
              <Title level={5}>
                <MessageOutlined style={{ marginLeft: 8 }} />
                {t('ownerPortal.committeeMessages', 'הודעות ועד הבית')} ({unreadMessages.length})
              </Title>
              <List
                size="small"
                dataSource={unreadMessages}
                renderItem={(message) => (
                  <List.Item
                    style={{
                      cursor: 'pointer',
                      padding: '12px',
                      border: '1px solid #f0f0f0',
                      borderRadius: '4px',
                      marginBottom: '8px',
                    }}
                    onClick={() => handleMessageClick(message.id)}
                  >
                    <List.Item.Meta
                      title={
                        <Space>
                          <Text strong>{message.title}</Text>
                          {message.isUrgent && (
                            <Text type="danger" style={{ fontSize: '12px' }}>
                              {t('common.urgent', 'דחוף')}
                            </Text>
                          )}
                        </Space>
                      }
                      description={
                        <Text
                          type="secondary"
                          style={{ fontSize: '0.85rem' }}
                          ellipsis={{ tooltip: message.content }}
                        >
                          {message.content.length > 100
                            ? message.content.substring(0, 100) + '...'
                            : message.content}
                        </Text>
                      }
                    />
                  </List.Item>
                )}
              />
            </div>
          )}

          {/* הודעות שידור */}
          {unreadBroadcastMessages.length > 0 && (
            <div>
              {(unreadMessages.length > 0 || unansweredSurveys.length > 0) && <Divider />}
              <Title level={5}>
                <NotificationOutlined style={{ marginLeft: 8 }} />
                {t('broadcast.messages', 'הודעות שידור')} ({unreadBroadcastMessages.length})
              </Title>
              <List
                size="small"
                dataSource={unreadBroadcastMessages}
                renderItem={(message) => (
                  <List.Item
                    style={{
                      cursor: 'pointer',
                      padding: '12px',
                      border: '1px solid #f0f0f0',
                      borderRadius: '4px',
                      marginBottom: '8px',
                    }}
                    onClick={() => handleBroadcastMessageClick(message.id)}
                  >
                    <List.Item.Meta
                      title={
                        <Space>
                          <Text strong>{message.title}</Text>
                          {message.isUrgent && (
                            <Text type="danger" style={{ fontSize: '12px' }}>
                              {t('common.urgent', 'דחוף')}
                            </Text>
                          )}
                        </Space>
                      }
                      description={
                        <Text
                          type="secondary"
                          style={{ fontSize: '0.85rem' }}
                          ellipsis={{ tooltip: message.content }}
                        >
                          {message.content.length > 100
                            ? message.content.substring(0, 100) + '...'
                            : message.content}
                        </Text>
                      }
                    />
                  </List.Item>
                )}
              />
            </div>
          )}

          {/* סקרים שלא נענו */}
          {unansweredSurveys.length > 0 && (
            <div>
              {(unreadMessages.length > 0 || unreadBroadcastMessages.length > 0) && <Divider />}
              <Title level={5}>
                <QuestionCircleOutlined style={{ marginLeft: 8 }} />
                {t('survey.unansweredSurveys', 'סקרים לא נענים')} ({unansweredSurveys.length})
              </Title>
              <List
                size="small"
                dataSource={unansweredSurveys}
                renderItem={(survey) => (
                  <List.Item
                    style={{
                      cursor: 'pointer',
                      padding: '12px',
                      border: '1px solid #f0f0f0',
                      borderRadius: '4px',
                      marginBottom: '8px',
                    }}
                    onClick={() => handleSurveyClick(survey.id)}
                  >
                    <List.Item.Meta
                      title={<Text strong>{survey.title}</Text>}
                      description={
                        <Text type="secondary" style={{ fontSize: '0.85rem' }}>
                          {survey.description
                            ? survey.description.length > 100
                              ? survey.description.substring(0, 100) + '...'
                              : survey.description
                            : t('survey.noDescription', 'אין תיאור')}
                        </Text>
                      }
                    />
                  </List.Item>
                )}
              />
            </div>
          )}
        </Space>
      )}
    </Modal>
  );
});

