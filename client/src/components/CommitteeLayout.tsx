import { useNavigate } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import { useEffect, useState } from 'react';
import { Layout as AntLayout, Button, Badge, Popover, Typography, Space } from 'antd';
import { 
  BellOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  MenuOutlined
} from '@ant-design/icons';
import { i18nStore } from '../stores/I18n/i18n.store';
import { inquiryMessageStore } from '../stores/InquiryMessages/inquiry-message.store';
import { userStore } from '../stores/Users/user.store';
import { uiStore } from '../stores/UI/ui.store';
import { useTranslation } from 'react-i18next';
import { StyledHeader, Logo, UserMenuSection, GuestMenuSection } from './LayoutCommon';
import { SideNav } from './SideNav';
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
    
    // Load unread count for inquiries (committee only)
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
    
    // Fetch current user if token exists but user is not loaded
    const token = localStorage.getItem('token');
    const initLoad = async () => {
      if (token) {
        if (!userStore.currentUser) {
          await userStore.fetchCurrentUser();
        } else if (!userStore.currentUser.committeeId) {
          // User loaded but no committeeId - refresh user data
          await userStore.fetchCurrentUser();
        }
      }
      
      if (!isMounted) return;
      
      // Load unread count if user has committeeId
      if (userStore.currentUser?.committeeId) {
        await loadUnreadCount();
        // Start polling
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

  const hasCommittee = !!userStore.currentUser?.committeeId;

  const totalNotificationsCount = 
    inquiryMessageStore.newInquiriesCount + 
    inquiryMessageStore.unreadCount;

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
                          {/* פניות חדשות */}
                          {inquiryMessageStore.newInquiriesCount > 0 && (
                            <div>
                              <Text strong style={{ display: 'block', marginBottom: 8 }}>
                                {t('inquiries.ownerInquiries', 'פניות דיירים')} ({inquiryMessageStore.newInquiriesCount})
                              </Text>
                              <Button type="link" size="small" onClick={() => navigate('/committee/owner-inquiries')} style={{ padding: 0 }}>
                                {t('inquiries.viewInquiries', 'צפה בפניות')}
                              </Button>
                            </div>
                          )}
                          
                          {/* התכתבויות חדשות */}
                          {inquiryMessageStore.unreadCount > 0 && (
                            <div>
                              <Text strong style={{ display: 'block', marginBottom: 8 }}>
                                {t('inquiries.messages', 'התכתבויות חדשות')} ({inquiryMessageStore.unreadCount})
                              </Text>
                              <Button type="link" size="small" onClick={() => navigate('/committee/owner-inquiries')} style={{ padding: 0 }}>
                                {t('inquiries.viewInquiries', 'צפה בפניות')}
                              </Button>
                            </div>
                          )}
                          
                          {totalNotificationsCount === 0 && (
                            <Text>{t('ownerPortal.noNotifications', 'אין התראות חדשות')}</Text>
                          )}
                        </Space>
                      </div>
                    }
                    title={t('inquiries.notifications', 'התראות פניות')}
                    trigger="hover"
                    placement="bottomRight"
                  >
                    <Badge 
                      key={`badge-${inquiryMessageStore.newInquiriesCount}-${inquiryMessageStore.unreadCount}`}
                      count={inquiryMessageStore.newInquiriesCount + inquiryMessageStore.unreadCount} 
                      overflowCount={99}
                      showZero={false}
                      style={{ marginRight: 16, cursor: 'pointer' }}
                      onClick={() => navigate('/committee/owner-inquiries')}
                      title={`פניות חדשות: ${inquiryMessageStore.newInquiriesCount}, התכתבויות חדשות: ${inquiryMessageStore.unreadCount}`}
                    >
                      <Button 
                        type="text" 
                        icon={<BellOutlined />} 
                        style={{ fontSize: '18px' }}
                        onClick={() => navigate('/committee/owner-inquiries')}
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
          <SideNav isOwner={false} drawerVisible={drawerVisible} setDrawerVisible={setDrawerVisible} />
          <MainContent>
            {children}
          </MainContent>
        </AntLayout>
      </AntLayout>
    </LayoutContainer>
  );
});

