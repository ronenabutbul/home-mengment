import { observer } from 'mobx-react-lite';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Row, Col, Card, Typography, Button, Statistic } from 'antd';
import { 
  FileTextOutlined, 
  UserOutlined, 
  BankOutlined,
  ShoppingOutlined,
  CalculatorOutlined,
  ReceiptOutlined,
  NumberOutlined,
  BarcodeOutlined,
  BarChartOutlined
} from '@ant-design/icons';
import { userStore } from '../stores/Users/user.store';
import { businessStore } from '../stores/Businesses/business.store';
import { invoiceStore } from '../stores/Invoices/invoice.store';
import { Layout } from '../components/Layout';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

const { Title } = Typography;

const DashboardContainer = styled.div`
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px;
`;

const StatisticsRow = styled(Row)`
  margin-bottom: 32px;
`;

const StatisticsCard = styled(Card)`
  text-align: center;
  height: 100%;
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
    border-color: #667eea;
  }
  
  .ant-card-body {
    padding: 30px;
  }
`;

const IconWrapper = styled.div`
  font-size: 4rem;
  margin-bottom: 20px;
  color: #667eea;
`;

export const BusinessDashboard = observer(() => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const hasBusiness = !!userStore.currentUser?.currentBusinessId;
  const hasCommittee = !!userStore.currentUser?.currentCommitteeId;

  useEffect(() => {
    const loadData = async () => {
      try {
        setIsLoading(true);
        if (!userStore.currentUser) {
          await userStore.fetchCurrentUser();
        }
        if (hasBusiness) {
          await businessStore.loadCurrentBusiness();
          // Load invoices for statistics
          try {
            await invoiceStore.loadInvoices();
          } catch (error) {
            console.error('Failed to load invoices:', error);
          }
        }
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, [hasBusiness]);

  if (isLoading) {
    return <Layout><div>Loading...</div></Layout>;
  }

  if (!hasBusiness) {
    return (
      <Layout>
        <DashboardContainer>
          <Card>
            <Title level={3}>No Business Selected</Title>
            <p>Please select a business or create a new one.</p>
            <Button type="primary" onClick={() => navigate('/business-setup')}>
              Create Business
            </Button>
          </Card>
        </DashboardContainer>
      </Layout>
    );
  }

  const currentBusiness = businessStore.currentBusiness;

  // Calculate statistics
  const openInvoices = invoiceStore.invoices.filter(
    inv => inv.status !== 'paid' && inv.status !== 'cancelled' && !(inv.isCancellation ?? false)
  ).length;
  
  const pendingPayments = invoiceStore.invoices.filter(
    inv => (inv.paymentStatus === 'unpaid' || inv.paymentStatus === 'partial') && !(inv.isCancellation ?? false)
  ).reduce((sum, inv) => {
    const remaining = inv.paymentStatus === 'partial' 
      ? inv.totalAmount - inv.amount 
      : inv.totalAmount;
    return sum + Math.max(0, remaining);
  }, 0);

  const vatOwed = invoiceStore.invoices
    .filter(inv => !(inv.isCancellation ?? false))
    .reduce((sum, inv) => sum + Math.abs(inv.vatAmount), 0);

  return (
    <Layout>
      <DashboardContainer>
        <Header>
          <div>
            <Title level={2}>Business Dashboard</Title>
            {currentBusiness && (
              <p style={{ margin: 0, color: '#666' }}>{currentBusiness.name}</p>
            )}
          </div>
          {hasCommittee && (
            <Button onClick={() => navigate('/committee-dashboard')}>
              Switch to Committee Dashboard
            </Button>
          )}
        </Header>

        {/* Statistics */}
        <StatisticsRow gutter={[16, 16]}>
          <Col xs={24} sm={8}>
            <StatisticsCard>
              <Statistic
                title="Open Invoices"
                value={openInvoices}
                valueStyle={{ color: '#1890ff' }}
              />
            </StatisticsCard>
          </Col>
          <Col xs={24} sm={8}>
            <StatisticsCard>
              <Statistic
                title="Pending Payments"
                value={pendingPayments}
                prefix="₪"
                precision={2}
                valueStyle={{ color: '#faad14' }}
              />
            </StatisticsCard>
          </Col>
          <Col xs={24} sm={8}>
            <StatisticsCard>
              <Statistic
                title="VAT to Pay"
                value={vatOwed}
                prefix="₪"
                precision={2}
                valueStyle={{ color: '#f5222d' }}
              />
            </StatisticsCard>
          </Col>
        </StatisticsRow>

        {/* Main Cards */}
        <Row gutter={[24, 24]}>
          <Col xs={24} sm={12} md={8}>
            <Link to="/business/invoices">
              <DashboardCard>
                <IconWrapper>
                  <FileTextOutlined />
                </IconWrapper>
                <Title level={4}>Invoices</Title>
                <p>Manage tax invoices</p>
              </DashboardCard>
            </Link>
          </Col>

          <Col xs={24} sm={12} md={8}>
            <Link to="/business/invoice-receipts">
              <DashboardCard>
                <IconWrapper>
                  <ReceiptOutlined />
                </IconWrapper>
                <Title level={4}>Invoice Receipts</Title>
                <p>Manage invoice receipts</p>
              </DashboardCard>
            </Link>
          </Col>

          <Col xs={24} sm={12} md={8}>
            <Link to="/business/receipts">
              <DashboardCard>
                <IconWrapper>
                  <FileTextOutlined />
                </IconWrapper>
                <Title level={4}>Receipts</Title>
                <p>Manage business receipts</p>
              </DashboardCard>
            </Link>
          </Col>

          <Col xs={24} sm={12} md={8}>
            <Link to="/customers">
              <DashboardCard>
                <IconWrapper>
                  <UserOutlined />
                </IconWrapper>
                <Title level={4}>Customers</Title>
                <p>Manage customers</p>
              </DashboardCard>
            </Link>
          </Col>

          <Col xs={24} sm={12} md={8}>
            <Link to="/vat-returns">
              <DashboardCard>
                <IconWrapper>
                  <CalculatorOutlined />
                </IconWrapper>
                <Title level={4}>VAT Returns</Title>
                <p>Manage VAT returns</p>
              </DashboardCard>
            </Link>
          </Col>

          <Col xs={24} sm={12} md={8}>
            <Link to="/products-services">
              <DashboardCard>
                <IconWrapper>
                  <ShoppingOutlined />
                </IconWrapper>
                <Title level={4}>Products & Services</Title>
                <p>Manage products and services</p>
              </DashboardCard>
            </Link>
          </Col>

          <Col xs={24} sm={12} md={8}>
            <Link to="/business/allocation-numbers">
              <DashboardCard>
                <IconWrapper>
                  <NumberOutlined />
                </IconWrapper>
                <Title level={4}>Allocation Numbers</Title>
                <p>Manage allocation numbers</p>
              </DashboardCard>
            </Link>
          </Col>

          <Col xs={24} sm={12} md={8}>
            <Link to="/business/document-series">
              <DashboardCard>
                <IconWrapper>
                  <BarcodeOutlined />
                </IconWrapper>
                <Title level={4}>Document Series</Title>
                <p>Manage document series</p>
              </DashboardCard>
            </Link>
          </Col>

          <Col xs={24} sm={12} md={8}>
            <Link to="/business/reports">
              <DashboardCard>
                <IconWrapper>
                  <BarChartOutlined />
                </IconWrapper>
                <Title level={4}>Reports</Title>
                <p>View business reports</p>
              </DashboardCard>
            </Link>
          </Col>
        </Row>
      </DashboardContainer>
    </Layout>
  );
});
