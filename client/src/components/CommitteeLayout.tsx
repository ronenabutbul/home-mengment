import { useNavigate } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import { useEffect, useState } from 'react';
import { Layout as AntLayout, Button, Badge, Popover, Typography, Space } from 'antd';
import { 
  BellOutlined,
  MenuOutlined
} from '@ant-design/icons';
import { i18nStore } from '../stores/I18n/i18n.store';
import { inquiryMessageStore } from '../stores/InquiryMessages/inquiry-message.store';
import { userStore } from '../stores/Users/user.store';
import { useTranslation } from 'react-i18next';
import { StyledHeader, Logo, UserMenuSection, GuestMenuSection } from './LayoutCommon';
import { SideNav } from './SideNav/SideNav';
import styled from 'styled-components';

const { Text } = Typography;
const { Content } = AntLayout;

interface LayoutProps {
  children: React.ReactNode;
}

export const CommitteeLayout = observer(({ children }: LayoutProps) => {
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

  useEffect(() => {
    let intervalId: NodeJS.Timeout | null = null;
    let isMounted = true;
    
    const loadUnreadCount = async () => {
      if (!isMounted) return;
      try {
        if (userStore.currentUser?.committeeId) {
          await Promise.all([
            inquiryMessageStore.loadUnreadCount(false),
            inquiryMessageStore.loadNewInquiriesCount()
          ]);
        }
      } catch (error) {
        // Silently fail - unread count is not critical
      }
    };
    
    const token = localStorage.getItem('token');
    const initLoad = async () => {
      if (token) {
        if (!userStore.currentUser) {
          await userStore.fetchCurrentUser();
        } else if (!userStore.currentUser.committeeId) {
          await userStore.fetchCurrentUser();
        }
      }
      
      if (!isMounted) return;
      
      if (userStore.currentUser?.committeeId) {
        await loadUnreadCount();
        if (isMounted) {
          intervalId = setInterval(loadUnreadCount, 10000);
        }
      }
    };
    
    initLoad();
    
    return () => {
      isMounted = false;
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [userStore.currentUser?.id, userStore.currentUser?.committeeId]);

  const totalNotificationsCount = 
    inquiryMessageStore.newInquiriesCount + 
    inquiryMessageStore.unreadCount;

  return (
    <LayoutContainer>
      <AntLayout style={{ minHeight: '100vh' }}>
        <StyledHeader>
          <HeaderContent>
            <HeaderLeft>
              {isMobile && (
                <MenuButton
                  type="text"
                  icon={<MenuOutlined />}
                  onClick={() => setDrawerVisible(true)}
                />
              )}
              <Logo to="/">{t('home.title', 'ניהול עסק')}</Logo>
            </HeaderLeft>
            
            <HeaderRight>
              {userStore.currentUser && (
                <>
                  <NotificationButton
                    count={totalNotificationsCount}
                    overflowCount={99}
                    size="small"
                  >
                    <Popover
                      content={
                        <NotificationContent>
                          <Space direction="vertical" size="small" style={{ width: '100%' }}>
                            {inquiryMessageStore.newInquiriesCount > 0 && (
                              <NotificationItem>
                                <Text strong>
                                  {t('inquiries.ownerInquiries', 'פניות דיירים')} ({inquiryMessageStore.newInquiriesCount})
                                </Text>
                                <Button type="link" size="small" onClick={() => navigate('/committee/owner-inquiries')}>
                                  {t('inquiries.viewInquiries', 'צפה בפניות')}
                                </Button>
                              </NotificationItem>
                            )}
                            
                            {inquiryMessageStore.unreadCount > 0 && (
                              <NotificationItem>
                                <Text strong>
                                  {t('inquiries.messages', 'התכתבויות חדשות')} ({inquiryMessageStore.unreadCount})
                                </Text>
                                <Button type="link" size="small" onClick={() => navigate('/committee/owner-inquiries')}>
                                  {t('inquiries.viewInquiries', 'צפה בפניות')}
                                </Button>
                              </NotificationItem>
                            )}
                            
                            {totalNotificationsCount === 0 && (
                              <Text type="secondary">{t('ownerPortal.noNotifications', 'אין התראות חדשות')}</Text>
                            )}
                          </Space>
                        </NotificationContent>
                      }
                      title={t('inquiries.notifications', 'התראות')}
                      trigger="hover"
                      placement="bottomLeft"
                    >
                      <IconButton 
                        type="text" 
                        icon={<BellOutlined />} 
                        onClick={() => navigate('/committee/owner-inquiries')}
                      />
                    </Popover>
                  </NotificationButton>
                  <UserMenuSection />
                </>
              )}
              
              {!userStore.currentUser && <GuestMenuSection />}
            </HeaderRight>
          </HeaderContent>
        </StyledHeader>

        <AntLayout>
          <SideNav isOwner={false} drawerVisible={drawerVisible} setDrawerVisible={setDrawerVisible} />
          <MainContent>
            <ContentWrapper>
              {children}
            </ContentWrapper>
          </MainContent>
        </AntLayout>
      </AntLayout>
    </LayoutContainer>
  );
});

// Styled Components

const LayoutContainer = styled.div`
  min-height: 100vh;
`;

const HeaderContent = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
`;

const HeaderLeft = styled.div`
  display: flex;
  align-items: center;
  gap: var(--space-3);
`;

const HeaderRight = styled.div`
  display: flex;
  align-items: center;
  gap: var(--space-2);
`;

const MenuButton = styled(Button)`
  width: 40px;
  height: 40px;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-sm);
  
  .anticon {
    font-size: 20px;
  }
`;

const IconButton = styled(Button)`
  width: 40px;
  height: 40px;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-full);
  color: var(--icon-default);
  
  &:hover {
    background: var(--surface-interactive-hover);
    color: var(--text-primary);
  }
  
  .anticon {
    font-size: 20px;
  }
`;

const NotificationButton = styled(Badge)`
  .ant-badge-count {
    font-size: 10px;
    min-width: 18px;
    height: 18px;
    line-height: 18px;
    padding: 0 4px;
  }
`;

const NotificationContent = styled.div`
  max-width: 320px;
  max-height: 400px;
  overflow-y: auto;
`;

const NotificationItem = styled.div`
  padding: var(--space-2) 0;
  border-bottom: 1px solid var(--border-subtle);
  
  &:last-child {
    border-bottom: none;
  }
  
  .ant-typography {
    display: block;
    margin-bottom: var(--space-1);
  }
  
  .ant-btn-link {
    padding: 0;
    height: auto;
  }
`;

const MainContent = styled(Content)`
  background: var(--bg-canvas);
  min-height: calc(100vh - 64px);
  overflow-x: hidden;
`;

const ContentWrapper = styled.div`
  padding: var(--space-6);
  max-width: 1400px;
  margin: 0 auto;
  width: 100%;
  
  @media (max-width: 768px) {
    padding: var(--space-4);
  }
`;
