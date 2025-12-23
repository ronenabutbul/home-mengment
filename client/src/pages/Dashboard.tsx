import { observer } from 'mobx-react-lite';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Row, Col, Card, Typography, Alert, Button, Space, Badge } from 'antd';
import { 
  FileTextOutlined, 
  CreditCardOutlined, 
  UserOutlined, 
  BankOutlined,
  ExclamationCircleOutlined,
  QuestionCircleOutlined
} from '@ant-design/icons';
import { userStore } from '../stores/Users/user.store';
import { ownerInquiryStore } from '../stores/OwnerInquiries/owner-inquiry.store';
import { inquiryMessageStore } from '../stores/InquiryMessages/inquiry-message.store';
import { Layout } from '../components/Layout';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { InquiryStatus } from '../stores/OwnerInquiries/owner-inquiry.interface';

const { Title, Paragraph } = Typography;

const DashboardContainer = styled.div`
  max-width: 1200px;
  margin: 0 auto;
`;

const Header = styled.div`
  text-align: center;
  margin-bottom: 40px;
`;

const DashboardCard = styled(Card)`
  height: 100%;
  text-align: center;
  transition: all 0.3s ease;
  border: 2px solid transparent;
  cursor: pointer;
  
  &:hover {
    transform: translateY(-5px);
    box-shadow: 0 8px 25px rgba(102, 126, 234, 0.2);
    border-color: ${props => props.theme.colors.primary};
  }
  
  .ant-card-body {
    padding: 30px;
  }
`;

const IconWrapper = styled.div`
  font-size: 4rem;
  margin-bottom: 20px;
  color: ${props => props.theme.colors.primary};
`;

export const Dashboard = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [isLoadingUser, setIsLoadingUser] = useState(true);
  const hasCommittee = !!userStore.currentUser?.committeeId;
  const isCommitteeMember = userStore.currentUser?.role === 'CommitteeMember' || 
                           userStore.currentUser?.role === 'Treasurer';
  const isOwner = userStore.currentUser?.role === 'Owner' || !!userStore.currentUser?.ownerId;

  useEffect(() => {
    // Fetch current user if token exists but user is not loaded
    const token = localStorage.getItem('token');
    const loadUser = async () => {
      if (token) {
        if (!userStore.currentUser) {
          try {
            setIsLoadingUser(true);
            await userStore.fetchCurrentUser();
          } catch (error) {
            console.error('Failed to fetch current user:', error);
          } finally {
            setIsLoadingUser(false);
          }
        } else if (userStore.currentUser && !userStore.currentUser.committeeId) {
          // User loaded but no committeeId - refresh user data
          try {
            setIsLoadingUser(true);
            await userStore.fetchCurrentUser();
          } catch (error) {
            console.error('Failed to refresh user data:', error);
          } finally {
            setIsLoadingUser(false);
          }
        } else {
          setIsLoadingUser(false);
        }
      } else {
        setIsLoadingUser(false);
      }
    };
    loadUser();
  }, []);

  useEffect(() => {
    // Redirect owners directly to owner portal
    if (isOwner) {
      navigate('/owner-portal', { replace: true });
    }
  }, [isOwner, navigate]);

  useEffect(() => {
    // Load inquiries data for committee members
    const loadInquiriesData = async () => {
      if (isCommitteeMember && hasCommittee) {
        try {
          await Promise.all([
            ownerInquiryStore.loadAllInquiries(),
            inquiryMessageStore.loadUnreadCount(false),
            inquiryMessageStore.loadNewInquiriesCount()
          ]);
        } catch (error) {
          console.error('Failed to load inquiries data:', error);
        }
      }
    };

    loadInquiriesData();

    // Poll for updates every 10 seconds for better responsiveness
    const interval = setInterval(() => {
      if (isCommitteeMember && hasCommittee) {
        Promise.all([
          inquiryMessageStore.loadUnreadCount(false),
          inquiryMessageStore.loadNewInquiriesCount()
        ]).catch(() => {
          // Silently fail
        });
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [isCommitteeMember, hasCommittee]);

  // Don't render dashboard for owners (they will be redirected)
  if (isOwner) {
    return null;
  }

  // Show loading state while user is being fetched
  if (isLoadingUser) {
    return (
      <Layout>
        <DashboardContainer>
          <div style={{ textAlign: 'center', padding: '50px' }}>
            <Title level={2}>{t('common.loading', 'טוען...')}</Title>
          </div>
        </DashboardContainer>
      </Layout>
    );
  }

  // Get counts from stores
  // Note: newInquiriesCount now includes all open/in-progress inquiries from the server
  const unreadMessagesCount = inquiryMessageStore.unreadCount;
  const newInquiriesCount = inquiryMessageStore.newInquiriesCount;

  return (
    <Layout>
      <DashboardContainer>
        <Header>
          <Title level={1}>
            {t('dashboard.welcome')}, {userStore.currentUser?.email}
          </Title>
          <Paragraph style={{ fontSize: '1.1rem' }}>
            {t('dashboard.subtitle')}
          </Paragraph>
        </Header>

        {!hasCommittee && isCommitteeMember && (
          <Alert
            message={t('dashboard.noCommittee', 'אין לך ועד בית מקושר')}
            description={
              <div>
                <p>{t('dashboard.noCommitteeDesc', 'על מנת לנהל את ועד הבית, עליך ליצור ועד חדש או להצטרף לועד קיים.')}</p>
                <Space style={{ marginTop: 16 }}>
                  <Button 
                    type="primary" 
                    onClick={() => navigate('/committee/setup')}
                  >
                    {t('dashboard.createCommittee', 'צור ועד חדש')}
                  </Button>
                  <Button onClick={() => navigate('/register')}>
                    {t('dashboard.joinCommittee', 'הצטרף לועד קיים')}
                  </Button>
                </Space>
              </div>
            }
            type="warning"
            icon={<ExclamationCircleOutlined />}
            showIcon
            style={{ marginBottom: 24 }}
          />
        )}

        <Row gutter={[30, 30]}>
          <Col xs={24} sm={12} lg={6}>
            <Link to="/receipts" style={{ textDecoration: 'none' }}>
              <DashboardCard>
                <IconWrapper>
                  <FileTextOutlined />
                </IconWrapper>
                <Title level={4}>{t('dashboard.manageReceipts')}</Title>
                <Paragraph>{t('dashboard.manageReceiptsDesc')}</Paragraph>
              </DashboardCard>
            </Link>
          </Col>

          <Col xs={24} sm={12} lg={6}>
            <Link to="/payments" style={{ textDecoration: 'none' }}>
              <DashboardCard>
                <IconWrapper>
                  <CreditCardOutlined />
                </IconWrapper>
                <Title level={4}>{t('dashboard.managePayments')}</Title>
                <Paragraph>{t('dashboard.managePaymentsDesc')}</Paragraph>
              </DashboardCard>
            </Link>
          </Col>

          <Col xs={24} sm={12} lg={6}>
            <Link to="/owner-portal" style={{ textDecoration: 'none' }}>
              <DashboardCard>
                <IconWrapper>
                  <UserOutlined />
                </IconWrapper>
                <Title level={4}>{t('dashboard.ownerPortal')}</Title>
                <Paragraph>{t('dashboard.ownerPortalDesc')}</Paragraph>
              </DashboardCard>
            </Link>
          </Col>

          {(userStore.currentUser?.role === 'CommitteeMember' || 
            userStore.currentUser?.role === 'Treasurer' || 
            userStore.currentUser?.role === 'SuperAdmin') && (
            <>
              <Col xs={24} sm={12} lg={6}>
                <Link to="/committee" style={{ textDecoration: 'none' }}>
                  <DashboardCard>
                    <IconWrapper>
                      <BankOutlined />
                    </IconWrapper>
                    <Title level={4}>{t('dashboard.committeeManagement')}</Title>
                    <Paragraph>{t('dashboard.committeeManagementDesc')}</Paragraph>
                  </DashboardCard>
                </Link>
              </Col>
              {hasCommittee && (
                <Col xs={24} sm={12} lg={6}>
                  <Link to="/committee/owner-inquiries" style={{ textDecoration: 'none' }}>
                    <DashboardCard>
                      <IconWrapper>
                        {(newInquiriesCount > 0 || unreadMessagesCount > 0) ? (
                          <Badge 
                            count={newInquiriesCount + unreadMessagesCount} 
                            offset={[-10, 10]}
                            overflowCount={99}
                            style={{ backgroundColor: '#ff4d4f' }}
                          >
                            <QuestionCircleOutlined />
                          </Badge>
                        ) : (
                          <QuestionCircleOutlined />
                        )}
                      </IconWrapper>
                      <Title level={4}>
                        {t('inquiries.ownerInquiries', 'פניות דיירים')}
                      </Title>
                      <Paragraph>
                        {newInquiriesCount > 0 
                          ? (
                            <span style={{ color: '#ff4d4f', fontWeight: 'bold' }}>
                              {newInquiriesCount} {t('inquiries.openInquiries', 'פניות פתוחות')}
                            </span>
                          )
                          : t('inquiries.noOpenInquiries', 'אין פניות פתוחות')}
                        {unreadMessagesCount > 0 && (
                          <span style={{ display: 'block', marginTop: 4, color: '#ff4d4f', fontWeight: 'bold' }}>
                            {unreadMessagesCount} {t('inquiries.unreadMessages', 'הודעות לא נקראות')}
                          </span>
                        )}
                      </Paragraph>
                    </DashboardCard>
                  </Link>
                </Col>
              )}
            </>
          )}
        </Row>
      </DashboardContainer>
    </Layout>
  );
});
