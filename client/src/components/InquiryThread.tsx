import { useEffect, useState, useRef } from 'react';
import { observer } from 'mobx-react-lite';
import { runInAction } from 'mobx';
import { Input, Button, Spin, Card, Typography, Space, message } from 'antd';
import { SendOutlined } from '@ant-design/icons';
import { inquiryMessageStore } from '../stores/InquiryMessages/inquiry-message.store';
import { userStore } from '../stores/Users/user.store';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { SenderType } from '../stores/InquiryMessages/inquiry-message.interface';

const { TextArea } = Input;
const { Text } = Typography;

const ThreadContainer = styled.div`
  max-height: 500px;
  overflow-y: auto;
  margin-bottom: 16px;
  padding: 16px;
  background: ${props => props.theme.mode === 'dark' ? '#2d2d2d' : '#f5f5f5'};
  border-radius: 8px;
`;

const MessageBubble = styled(Card)<{ isOwner: boolean }>`
  margin-bottom: 12px;
  max-width: 70%;
  margin-left: ${props => props.isOwner ? 'auto' : '0'};
  margin-right: ${props => props.isOwner ? '0' : 'auto'};
  background: ${props => {
    if (props.isOwner) return '#1890ff';
    return props.theme.mode === 'dark' ? '#1f1f1f' : '#fff';
  }};
  color: ${props => props.isOwner ? '#fff' : props.theme.colors.text};
  border: ${props => {
    if (props.isOwner) return 'none';
    return props.theme.mode === 'dark' ? '1px solid #434343' : '1px solid #d9d9d9';
  }};
  
  .ant-card-body {
    padding: 12px;
  }
`;

const MessageMeta = styled.div<{ isOwner: boolean }>`
  font-size: 0.75rem;
  opacity: 0.7;
  margin-top: 4px;
  color: ${props => {
    if (props.isOwner) return '#fff';
    return props.theme.mode === 'dark' ? '#bfbfbf' : '#666';
  }};
`;

interface InquiryThreadProps {
  inquiryId: string;
  isOwner: boolean;
}

export const InquiryThread = observer(({ inquiryId, isOwner }: InquiryThreadProps) => {
  const { t } = useTranslation();
  const [messageContent, setMessageContent] = useState('');
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (inquiryId) {
      // Always reload messages when inquiryId changes or component mounts
      // This ensures messages are loaded even if they were deleted from cache
      loadMessages();
    }
  }, [inquiryId]);

  useEffect(() => {
    // Auto-scroll to bottom when new messages arrive
    const messages = inquiryMessageStore.getMessages(inquiryId);
    if (messages.length > 0) {
      scrollToBottom();
    }
  }, [inquiryId, inquiryMessageStore.messages]);

  const loadMessages = async () => {
    try {
      await inquiryMessageStore.loadMessages(inquiryId);
      // Mark unread messages as read
      const messages = inquiryMessageStore.getMessages(inquiryId);
      const unreadMessages = messages.filter(
        msg => !msg.isRead && msg.senderType !== (isOwner ? SenderType.Owner : SenderType.Committee)
      );
      
      // Mark all unread messages as read
      for (const msg of unreadMessages) {
        try {
          await inquiryMessageStore.markAsRead(inquiryId, msg.id, false); // Don't update count immediately
        } catch (error) {
          console.error('Failed to mark message as read:', error);
        }
      }
      
      // Reload unread count after marking all messages as read to ensure accuracy
      if (unreadMessages.length > 0) {
        try {
          // Small delay to ensure DB update is complete
          await new Promise(resolve => setTimeout(resolve, 200));
          // Reload from server to get accurate count
          const newCount = await inquiryMessageStore.loadUnreadCount(isOwner);
          console.log('Unread count after marking messages as read:', newCount, 'isOwner:', isOwner);
          // Also reload status changes count for owners
          if (isOwner) {
            await inquiryMessageStore.loadStatusChangesCount();
          } else {
            // For committee, also reload new inquiries count
            await inquiryMessageStore.loadNewInquiriesCount();
          }
        } catch (error) {
          console.error('Failed to reload unread count:', error);
        }
      }
    } catch (error: any) {
      message.error(error.response?.data?.error || error.message || 'שגיאה בטעינת ההודעות');
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSend = async () => {
    if (!messageContent.trim()) {
      return;
    }

    setIsSending(true);
    try {
      await inquiryMessageStore.sendMessage(inquiryId, messageContent.trim());
      setMessageContent('');
      // Reload messages to get updated list
      await loadMessages();
    } catch (error: any) {
      message.error(error.response?.data?.error || error.message || 'שגיאה בשליחת ההודעה');
    } finally {
      setIsSending(false);
    }
  };

  const messages = inquiryMessageStore.getMessages(inquiryId);
  const currentUserId = userStore.currentUser?.id;

  return (
    <div>
      <ThreadContainer>
        {inquiryMessageStore.isLoading && messages.length === 0 ? (
          <Spin />
        ) : messages.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '20px', color: '#999' }}>
            {t('inquiries.noMessages', 'אין הודעות עדיין')}
          </div>
        ) : (
          messages.map((msg) => {
            const isCurrentUser = msg.senderId === currentUserId;
            const isOwnerMessage = msg.senderType === SenderType.Owner;
            
            return (
              <MessageBubble key={msg.id} isOwner={isCurrentUser}>
                <div>
                  <div style={{ 
                    color: isCurrentUser ? '#fff' : undefined,
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                    lineHeight: '1.5'
                  }}>
                    {msg.content}
                  </div>
                  <MessageMeta isOwner={isCurrentUser}>
                    {new Date(msg.createdAt).toLocaleString('he-IL', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                    {!msg.isRead && !isCurrentUser && (
                      <span style={{ marginRight: 8 }}> • {t('inquiries.unread', 'לא נקרא')}</span>
                    )}
                  </MessageMeta>
                </div>
              </MessageBubble>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </ThreadContainer>

      <Space.Compact style={{ width: '100%' }}>
        <TextArea
          value={messageContent}
          onChange={(e) => setMessageContent(e.target.value)}
          placeholder={t('inquiries.typeMessage', 'הקלד הודעה...')}
          rows={2}
          onPressEnter={(e) => {
            if (e.shiftKey) {
              return; // Allow new line with Shift+Enter
            }
            e.preventDefault();
            handleSend();
          }}
        />
        <Button
          type="primary"
          icon={<SendOutlined />}
          onClick={handleSend}
          loading={isSending || inquiryMessageStore.isLoading}
          disabled={!messageContent.trim()}
        >
          {t('inquiries.send', 'שלח')}
        </Button>
      </Space.Compact>
    </div>
  );
});

