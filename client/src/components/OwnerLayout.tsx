import { useNavigate } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import { useEffect, useRef, useMemo, useState } from 'react';
import { Layout as AntLayout, Button, Badge, Popover, Typography, List, Space } from 'antd';
import { 
  BellOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  MenuOutlined
} from '@ant-design/icons';
import { i18nStore } from '../stores/I18n/i18n.store';
import { inquiryMessageStore } from '../stores/InquiryMessages/inquiry-message.store';
import { broadcastMessageStore } from '../stores/BroadcastMessages/broadcast-message.store';
import { committeeInquiryStore } from '../stores/CommitteeInquiries/committee-inquiry.store';
import { surveyStore } from '../stores/Surveys/survey.store';
import { userStore } from '../stores/Users/user.store';
import { messageStore } from '../stores/Messages/message.store';
import { uiStore } from '../stores/UI/ui.store';
import { useTranslation } from 'react-i18next';
import { StyledHeader, Logo, UserActions, UserMenuSection, GuestMenuSection } from './LayoutCommon';
import { NotificationsModal } from './NotificationsModal';
import { SideNav } from './SideNav/SideNav';
import styled from 'styled-components';

const { Text } = Typography;
const { Content } = AntLayout;

const LayoutContainer = styled(AntLayout)`
  min-height: 100vh;
`;

const MainContent = styled(Content)`
  padding: 30px 20px;
  max-width: 1400px;
  margin: 0 auto;
  width: 100%;
`;

const HeaderContent = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
`;

interface LayoutProps {
  children: React.ReactNode;
}

export const OwnerLayout = observer(({ children }: LayoutProps) => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const isRTL = i18nStore.currentLanguage === 'he';

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isLoadingRef = useRef(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastOwnerIdRef = useRef<string | undefined>(undefined);
  const hasInitializedRef = useRef(false);
  
  // Memoize unread messages count to prevent unnecessary re-renders
  const unreadMessagesCount = useMemo(() => {
    return messageStore.messages.filter(m => !m.isRead).length;
  }, [messageStore.messages]);

  const unreadBroadcastMessagesCount = useMemo(() => {
    return broadcastMessageStore.messages.filter(m => !m.isRead).length;
  }, [broadcastMessageStore.messages]);
  
  useEffect(() => {
    const ownerId = userStore.currentUser?.ownerId;
    let isMounted = true;
    
    // Only setup/update if ownerId changed AND we haven't initialized yet
    if (ownerId === lastOwnerIdRef.current && hasInitializedRef.current) {
      return;
    }
    
    // Clear existing interval
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    
    lastOwnerIdRef.current = ownerId;
    hasInitializedRef.current = true;
    
    const loadNotifications = async () => {
      // Prevent concurrent calls
      if (isLoadingRef.current || !isMounted || !ownerId) return;
      
      isLoadingRef.current = true;
      try {
        await Promise.all([
          surveyStore.loadUnreadCount(),
          messageStore.loadMessages(),
          inquiryMessageStore.loadUnreadCount(true),
          inquiryMessageStore.loadStatusChangesCount(),
          broadcastMessageStore.loadUnreadCount(),
          committeeInquiryStore.loadUnreadCount()
        ]);
        
        // Load owner surveys and broadcast messages if we have unread items (needed for modal)
        const unreadCount = surveyStore.unreadCount;
        const messagesCount = messageStore.messages.filter(m => !m.isRead).length;
        const broadcastCount = broadcastMessageStore.unreadCount;
        if (unreadCount > 0 || messagesCount > 0 || broadcastCount > 0) {
          await Promise.all([
            surveyStore.loadOwnerSurveys(),
            broadcastMessageStore.loadOwnerMessages()
          ]);
        }
        
        uiStore.setNotificationsLoaded(true);
      } catch (error) {
        // Silently fail - unread count is not critical
        console.error('[OwnerLayout] Error loading notifications:', error);
      } finally {
        isLoadingRef.current = false;
      }
    };

    // Fetch current user if token exists but user is not loaded
    const token = localStorage.getItem('token');
    if (token && !userStore.currentUser) {
      userStore.fetchCurrentUser().catch(() => {
        // Silently fail
      });
    }
    
    // Only setup polling if ownerId exists
    if (ownerId) {
      // Load immediately
      loadNotifications();
      
      // Poll for updates every 60 seconds (increased from 30 to reduce load)
      intervalRef.current = setInterval(() => {
        if (isMounted && ownerId && !isLoadingRef.current) {
          loadNotifications();
        }
      }, 60000);
    }
    
    return () => {
      isMounted = false;
      isLoadingRef.current = false;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [userStore.currentUser?.ownerId]);

  // Effect to show modal after login and when there are unread surveys
  useEffect(() => {
    const ownerId = userStore.currentUser?.ownerId;
    if (!ownerId || !uiStore.notificationsLoaded) return;

    const hasUnreadSurveys = surveyStore.unreadCount > 0;
    const hasUnreadMessages = unreadMessagesCount > 0;
    const hasUnreadBroadcastMessages = unreadBroadcastMessagesCount > 0;
    const currentUnreadSurveysCount = surveyStore.unreadCount;

    // Check if there are new unread surveys (count increased)
    const hasNewUnreadSurveys = currentUnreadSurveysCount > uiStore.lastUnreadSurveysCount;
    uiStore.setLastUnreadSurveysCount(currentUnreadSurveysCount);

    // Show modal if:
    // 1. There are new unread surveys (count increased) - always show even if user closed it
    // 2. There are unread surveys and user hasn't closed the modal yet
    // 3. After login (first time) and there are unread messages or broadcast messages (but no surveys) and user hasn't closed it
    const shouldShowModal = 
      (hasNewUnreadSurveys) ||
      (hasUnreadSurveys && !uiStore.notificationsModalClosedByUser) ||
      ((hasUnreadMessages || hasUnreadBroadcastMessages) && !uiStore.hasShownNotificationsModalAfterLogin && !uiStore.notificationsModalClosedByUser);

    if (shouldShowModal && !uiStore.isNotificationsModalVisible) {
      uiStore.setNotificationsModalVisible(true);
      if (hasUnreadSurveys) {
        // Reset closed flag if there are new surveys
        uiStore.notificationsModalClosedByUser = false;
      }
      uiStore.setHasShownNotificationsModalAfterLogin(true);
    }
  }, [
    userStore.currentUser?.ownerId,
    surveyStore.unreadCount,
    unreadMessagesCount,
    unreadBroadcastMessagesCount,
    uiStore.notificationsLoaded,
    uiStore.isNotificationsModalVisible,
    uiStore.notificationsModalClosedByUser,
    uiStore.lastUnreadSurveysCount
  ]);


  const totalNotificationsCount = 
    unreadMessagesCount + 
    inquiryMessageStore.unreadCount + 
    inquiryMessageStore.statusChangesCount +
    broadcastMessageStore.unreadCount +
    committeeInquiryStore.unreadCount +
    surveyStore.unreadCount;

  return (
    <LayoutContainer>
      <AntLayout>
        <StyledHeader>
          <HeaderContent>
            <Space size="large">
              {isMobile && (
                <Button
                  type="text"
                  icon={<MenuOutlined />}
                  onClick={() => setDrawerVisible(true)}
                  style={{ fontSize: '20px', fontWeight: 'bold' }}
                />
              )}
              <Logo to="/">{t('home.title')}</Logo>
            </Space>
            
            <Space size="large">
              {userStore.currentUser && (
                <>
                  <Popover
                    content={
                      <div style={{ maxWidth: 350, maxHeight: 400, overflowY: 'auto' }}>
                        <Space direction="vertical" size="small" style={{ width: '100%' }}>
                          {/* הודעות ועד הבית */}
                          {unreadMessagesCount > 0 && (
                            <div>
                              <Text strong style={{ display: 'block', marginBottom: 8 }}>
                                {t('ownerPortal.committeeMessages', 'הודעות ועד הבית')} ({unreadMessagesCount})
                              </Text>
                              <List
                                size="small"
                                dataSource={messageStore.messages.filter(m => !m.isRead).slice(0, 3)}
                                renderItem={(msg) => (
                                  <List.Item
                                    style={{ cursor: 'pointer', padding: '8px' }}
                                    onClick={() => {
                                      navigate('/messages');
                                      messageStore.markAsRead(msg.id);
                                    }}
                                  >
                                    <div>
                                      <Text strong style={{ display: 'block', marginBottom: 4 }}>
                                        {msg.title}
                                      </Text>
                                      <Text type="secondary" style={{ fontSize: '0.85rem' }}>
                                        {msg.content.length > 50 ? msg.content.substring(0, 50) + '...' : msg.content}
                                      </Text>
                                    </div>
                                  </List.Item>
                                )}
                              />
                              {unreadMessagesCount > 3 && (
                                <Button type="link" size="small" onClick={() => navigate('/messages')} style={{ padding: 0 }}>
                                  {t('ownerPortal.viewAll', 'צפה בכל ההודעות')}
                                </Button>
                              )}
                            </div>
                          )}
                          
                          {/* התכתבויות חדשות */}
                          {inquiryMessageStore.unreadCount > 0 && (
                            <div>
                              <Text strong style={{ display: 'block', marginBottom: 8 }}>
                                {t('inquiries.messages', 'התכתבויות חדשות')} ({inquiryMessageStore.unreadCount})
                              </Text>
                              <Button type="link" size="small" onClick={() => navigate('/my-inquiries')} style={{ padding: 0 }}>
                                {t('inquiries.viewInquiries', 'צפה בפניות')}
                              </Button>
                            </div>
                          )}
                          
                          {/* שינויי סטטוס */}
                          {inquiryMessageStore.statusChangesCount > 0 && (
                            <div>
                              <Text strong style={{ display: 'block', marginBottom: 8 }}>
                                {t('inquiries.statusChanges', 'שינויי סטטוס')} ({inquiryMessageStore.statusChangesCount})
                              </Text>
                              <Button type="link" size="small" onClick={() => navigate('/my-inquiries')} style={{ padding: 0 }}>
                                {t('inquiries.viewInquiries', 'צפה בפניות')}
                              </Button>
                            </div>
                          )}
                          
                          {/* הודעות שידור */}
                          {broadcastMessageStore.unreadCount > 0 && (
                            <div>
                              <Text strong style={{ display: 'block', marginBottom: 8 }}>
                                {t('broadcast.messages', 'הודעות שידור')} ({broadcastMessageStore.unreadCount})
                              </Text>
                              <Button type="link" size="small" onClick={() => navigate('/owner/broadcast-messages')} style={{ padding: 0 }}>
                                {t('broadcast.viewMessages', 'צפה בהודעות')}
                              </Button>
                            </div>
                          )}
                          
                          {/* פניות מהועד */}
                          {committeeInquiryStore.unreadCount > 0 && (
                            <div>
                              <Text strong style={{ display: 'block', marginBottom: 8 }}>
                                {t('committee.inquiries', 'פניות מהועד')} ({committeeInquiryStore.unreadCount})
                              </Text>
                              <Button type="link" size="small" onClick={() => navigate('/owner/committee-inquiries')} style={{ padding: 0 }}>
                                {t('committee.viewInquiries', 'צפה בפניות')}
                              </Button>
                            </div>
                          )}
                          
                          {/* סקרים לא נענים */}
                          {surveyStore.unreadCount > 0 && (
                            <div>
                              <Text strong style={{ display: 'block', marginBottom: 8 }}>
                                {t('survey.unansweredSurveys', 'סקרים לא נענים')} ({surveyStore.unreadCount})
                              </Text>
                              <Button type="link" size="small" onClick={() => navigate('/my-surveys')} style={{ padding: 0 }}>
                                {t('survey.viewSurveys', 'צפה בסקרים')}
                              </Button>
                            </div>
                          )}
                          
                          {totalNotificationsCount === 0 && (
                            <Text>{t('ownerPortal.noNotifications', 'אין התראות חדשות')}</Text>
                          )}
                        </Space>
                      </div>
                    }
                    title={t('ownerPortal.notifications', 'התראות')}
                    trigger="hover"
                    placement="bottomRight"
                  >
                    <Badge 
                      count={totalNotificationsCount} 
                      overflowCount={99}
                      style={{ marginRight: 16, cursor: 'pointer' }}
                      onClick={() => navigate('/my-inquiries')}
                    >
                      <Button 
                        type="text" 
                        icon={<BellOutlined />} 
                        style={{ fontSize: '18px' }}
                        onClick={() => navigate('/my-inquiries')}
                      />
                    </Badge>
                  </Popover>
                  <UserMenuSection />
                </>
              )}
              
              {!userStore.currentUser && <GuestMenuSection />}
            </Space>
          </HeaderContent>
        </StyledHeader>

        <AntLayout>
          <SideNav isOwner={true} drawerVisible={drawerVisible} setDrawerVisible={setDrawerVisible} />
          <MainContent>
            {children}
          </MainContent>
        </AntLayout>
      </AntLayout>
      
      <NotificationsModal />
    </LayoutContainer>
  );
});

