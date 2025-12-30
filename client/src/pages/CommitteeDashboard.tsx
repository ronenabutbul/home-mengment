import { observer } from 'mobx-react-lite';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Row, Col, Card, Typography, Button, Space, Badge } from 'antd';
import { 
  FileTextOutlined, 
  HomeOutlined, 
  DollarOutlined,
  MessageOutlined,
  QuestionCircleOutlined,
  BarChartOutlined
} from '@ant-design/icons';
import { userStore } from '../stores/Users/user.store';
import { committeeStore } from '../stores/Committees/committee.store';
import { ownerInquiryStore } from '../stores/OwnerInquiries/owner-inquiry.store';
import { inquiryMessageStore } from '../stores/InquiryMessages/inquiry-message.store';
import { Layout } from '../components/Layout';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

const { Title } = Typography;

const DashboardContainer = styled.div`
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px;
`;

const Header = styled.div`
  margin-bottom: 32px;
  display: flex;
  justify-content: space-between;
  align-items: center;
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
    border-color: ${props => props.theme?.colors?.primary || '#667eea'};
  }
  
  .ant-card-body {
    padding: 30px;
  }
`;

const IconWrapper = styled.div`
  font-size: 4rem;
  margin-bottom: 20px;
  color: ${props => props.theme?.colors?.primary || '#667eea'};
`;

export const CommitteeDashboard = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const hasCommittee = !!userStore.currentUser?.currentCommitteeId;
  const hasBusiness = !!userStore.currentUser?.currentBusinessId;

  useEffect(() => {
    const loadData = async () => {
      try {
        setIsLoading(true);
        if (!userStore.currentUser) {
          await userStore.fetchCurrentUser();
        }
        if (hasCommittee) {
          await committeeStore.loadCurrentCommittee();
          await ownerInquiryStore.loadAllInquiries();
        }
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, [hasCommittee]);

  useEffect(() => {
    if (hasCommittee && ownerInquiryStore.inquiries.length > 0) {
      inquiryMessageStore.loadUnreadCount();
    }
  }, [hasCommittee, ownerInquiryStore.inquiries.length]);

  if (isLoading) {
    return <Layout><div>Loading...</div></Layout>;
  }

  if (!hasCommittee) {
    return (
      <Layout>
        <DashboardContainer>
          <Card>
            <Title level={3}>No Committee Selected</Title>
            <p>Please select a committee or create a new one.</p>
            <Button type="primary" onClick={() => navigate('/committee-setup')}>
              Create Committee
            </Button>
          </Card>
        </DashboardContainer>
      </Layout>
    );
  }

  const currentCommittee = committeeStore.currentCommittee;
  const unreadInquiries = ownerInquiryStore.inquiries.filter(
    i => i.status === 'open' && !i.lastViewedByCommittee
  ).length;

  return (
    <Layout>
      <DashboardContainer>
        <Header>
          <div>
            <Title level={2}>Committee Dashboard</Title>
            {currentCommittee && (
              <p style={{ margin: 0, color: '#666' }}>{currentCommittee.name}</p>
            )}
          </div>
          {hasBusiness && (
            <Button onClick={() => navigate('/business-dashboard')}>
              Switch to Business Dashboard
            </Button>
          )}
        </Header>

        <Row gutter={[24, 24]}>
          <Col xs={24} sm={12} md={8}>
            <Link to="/receipts">
              <DashboardCard>
                <IconWrapper>
                  <FileTextOutlined />
                </IconWrapper>
                <Title level={4}>Receipts</Title>
                <p>Manage receipts</p>
              </DashboardCard>
            </Link>
          </Col>

          <Col xs={24} sm={12} md={8}>
            <Link to="/buildings">
              <DashboardCard>
                <IconWrapper>
                  <HomeOutlined />
                </IconWrapper>
                <Title level={4}>Buildings</Title>
                <p>Manage buildings and apartments</p>
              </DashboardCard>
            </Link>
          </Col>

          <Col xs={24} sm={12} md={8}>
            <Link to="/payments">
              <DashboardCard>
                <IconWrapper>
                  <DollarOutlined />
                </IconWrapper>
                <Title level={4}>Payments</Title>
                <p>Track payments</p>
              </DashboardCard>
            </Link>
          </Col>

          <Col xs={24} sm={12} md={8}>
            <Link to="/owner-inquiries">
              <DashboardCard>
                <IconWrapper>
                  <QuestionCircleOutlined />
                </IconWrapper>
                <Title level={4}>
                  Owner Inquiries
                  {unreadInquiries > 0 && (
                    <Badge count={unreadInquiries} style={{ marginLeft: 8 }} />
                  )}
                </Title>
                <p>Manage owner inquiries</p>
              </DashboardCard>
            </Link>
          </Col>

          <Col xs={24} sm={12} md={8}>
            <Link to="/surveys">
              <DashboardCard>
                <IconWrapper>
                  <BarChartOutlined />
                </IconWrapper>
                <Title level={4}>Surveys</Title>
                <p>Create and manage surveys</p>
              </DashboardCard>
            </Link>
          </Col>

          <Col xs={24} sm={12} md={8}>
            <Link to="/messages">
              <DashboardCard>
                <IconWrapper>
                  <MessageOutlined />
                </IconWrapper>
                <Title level={4}>Messages</Title>
                <p>Send messages to owners</p>
              </DashboardCard>
            </Link>
          </Col>
        </Row>
      </DashboardContainer>
    </Layout>
  );
});
