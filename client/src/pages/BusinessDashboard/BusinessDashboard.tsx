import { observer } from 'mobx-react-lite';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Row, Col, Card, Typography, Button, Skeleton, Empty } from 'antd';
import { 
  FileTextOutlined, 
  UserOutlined,
  ShoppingOutlined,
  CalculatorOutlined,
  FileOutlined,
  NumberOutlined,
  BarcodeOutlined,
  BarChartOutlined,
  ArrowLeftOutlined,
  ArrowRightOutlined,
  SwapOutlined,
  PlusOutlined
} from '@ant-design/icons';
import { userStore } from '../../stores/Users/user.store';
import { businessStore } from '../../stores/Businesses/business.store';
import { invoiceStore } from '../../stores/Invoices/invoice.store';
import { i18nStore } from '../../stores/I18n/i18n.store';
import { Layout } from '../../components/Layout';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

const { Title, Text } = Typography;

interface QuickActionItem {
  path: string;
  icon: React.ReactNode;
  titleKey: string;
  titleFallback: string;
  descriptionKey: string;
  descriptionFallback: string;
  color: string;
}

const quickActions: QuickActionItem[] = [
  { 
    path: '/business/invoices', 
    icon: <FileTextOutlined />, 
    titleKey: 'business.invoices',
    titleFallback: 'חשבוניות מס',
    descriptionKey: 'business.invoicesDesc',
    descriptionFallback: 'ניהול חשבוניות מס',
    color: '#1a73e8'
  },
  { 
    path: '/business/invoice-receipts', 
    icon: <FileOutlined />, 
    titleKey: 'business.invoiceReceipts',
    titleFallback: 'חשבוניות מס קבלה',
    descriptionKey: 'business.invoiceReceiptsDesc',
    descriptionFallback: 'ניהול חשבוניות מס קבלה',
    color: '#1e8e3e'
  },
  { 
    path: '/business/receipts', 
    icon: <FileTextOutlined />, 
    titleKey: 'business.receipts',
    titleFallback: 'קבלות',
    descriptionKey: 'business.receiptsDesc',
    descriptionFallback: 'ניהול קבלות עסקיות',
    color: '#e37400'
  },
  { 
    path: '/customers', 
    icon: <UserOutlined />, 
    titleKey: 'customers.title',
    titleFallback: 'לקוחות',
    descriptionKey: 'customers.description',
    descriptionFallback: 'ניהול לקוחות העסק',
    color: '#9334e6'
  },
  { 
    path: '/vat-returns', 
    icon: <CalculatorOutlined />, 
    titleKey: 'vat.title',
    titleFallback: 'דיווחי מע״מ',
    descriptionKey: 'vat.description',
    descriptionFallback: 'ניהול דיווחי מע״מ',
    color: '#d93025'
  },
  { 
    path: '/products-services', 
    icon: <ShoppingOutlined />, 
    titleKey: 'productsServices.title',
    titleFallback: 'מוצרים ושירותים',
    descriptionKey: 'productsServices.description',
    descriptionFallback: 'ניהול קטלוג מוצרים',
    color: '#00897b'
  },
  { 
    path: '/business/allocation-numbers', 
    icon: <NumberOutlined />, 
    titleKey: 'allocationNumbers.title',
    titleFallback: 'מספרי הקצאה',
    descriptionKey: 'allocationNumbers.description',
    descriptionFallback: 'ניהול מספרי הקצאה',
    color: '#5f6368'
  },
  { 
    path: '/business/document-series', 
    icon: <BarcodeOutlined />, 
    titleKey: 'documentSeries.title',
    titleFallback: 'סדרות מספור',
    descriptionKey: 'documentSeries.description',
    descriptionFallback: 'ניהול סדרות מספור',
    color: '#185abc'
  },
  { 
    path: '/business/reports', 
    icon: <BarChartOutlined />, 
    titleKey: 'reports.title',
    titleFallback: 'דוחות',
    descriptionKey: 'reports.description',
    descriptionFallback: 'צפייה בדוחות עסקיים',
    color: '#c5221f'
  },
];

export const BusinessDashboard = observer(function BusinessDashboard() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [isLoading, setIsLoading] = useState(true);
  const hasBusiness = !!userStore.currentUser?.currentBusinessId;
  const hasCommittee = !!userStore.currentUser?.currentCommitteeId;
  const isRTL = i18nStore.currentLanguage === 'he';

  useEffect(() => {
    const loadData = async () => {
      try {
        setIsLoading(true);
        if (!userStore.currentUser) {
          await userStore.fetchCurrentUser();
        }
        if (hasBusiness) {
          await businessStore.loadCurrentBusiness();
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
    return (
      <Layout>
        <PageContainer>
          <Skeleton active paragraph={{ rows: 8 }} />
        </PageContainer>
      </Layout>
    );
  }

  if (!hasBusiness) {
    return (
      <Layout>
        <PageContainer>
          <EmptyStateCard>
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={
                <EmptyStateContent>
                  <Title level={3}>{t('business.noBusiness', 'לא נבחר עסק')}</Title>
                  <Text type="secondary">
                    {t('business.noBusinessDesc', 'אנא בחר עסק קיים או צור עסק חדש כדי להתחיל')}
                  </Text>
                </EmptyStateContent>
              }
            >
              <Button 
                type="primary" 
                size="large"
                icon={<PlusOutlined />}
                onClick={() => navigate('/business-setup')}
              >
                {t('business.createBusiness', 'צור עסק חדש')}
              </Button>
            </Empty>
          </EmptyStateCard>
        </PageContainer>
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

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('he-IL', {
      style: 'currency',
      currency: 'ILS',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  return (
    <Layout>
      <PageContainer className="animate-fade-in">
        {/* Header Section */}
        <HeaderSection>
          <HeaderContent>
            <Greeting className="animate-fade-in-up">
              {t('dashboard.welcome', 'שלום')}, {userStore.currentUser?.email?.split('@')[0]}
            </Greeting>
            <BusinessInfo className="animate-fade-in-up animate-delay-1">
              <BusinessName>{currentBusiness?.name}</BusinessName>
              <BusinessBadge>
                {currentBusiness?.type === 'authorized_dealer' 
                  ? t('business.authorizedDealer', 'עוסק מורשה')
                  : t('business.exemptDealer', 'עוסק פטור')
                }
              </BusinessBadge>
            </BusinessInfo>
          </HeaderContent>
          
          {hasCommittee && (
            <SwitchButton 
              icon={<SwapOutlined />}
              onClick={() => navigate('/committee-dashboard')}
              className="animate-fade-in-up animate-delay-2"
            >
              {t('dashboard.switchToCommittee', 'עבור לועד בית')}
            </SwitchButton>
          )}
        </HeaderSection>

        {/* Statistics Section */}
        <SectionTitle className="animate-fade-in-up animate-delay-2">
          {t('dashboard.overview', 'סקירה כללית')}
        </SectionTitle>
        
        <StatsGrid>
          <StatCard className="animate-fade-in-up animate-delay-2" $variant="primary">
            <StatIcon $variant="primary">
              <FileTextOutlined />
            </StatIcon>
            <StatContent>
              <StatValue>{openInvoices}</StatValue>
              <StatLabel>{t('business.openInvoices', 'חשבוניות פתוחות')}</StatLabel>
            </StatContent>
            <StatAction to="/business/invoices">
              {isRTL ? <ArrowLeftOutlined /> : <ArrowRightOutlined />}
            </StatAction>
          </StatCard>

          <StatCard className="animate-fade-in-up animate-delay-3" $variant="warning">
            <StatIcon $variant="warning">
              <CalculatorOutlined />
            </StatIcon>
            <StatContent>
              <StatValue>{formatCurrency(pendingPayments)}</StatValue>
              <StatLabel>{t('business.pendingPayments', 'ממתין לתשלום')}</StatLabel>
            </StatContent>
            <StatAction to="/business/invoices">
              {isRTL ? <ArrowLeftOutlined /> : <ArrowRightOutlined />}
            </StatAction>
          </StatCard>

          <StatCard className="animate-fade-in-up animate-delay-4" $variant="error">
            <StatIcon $variant="error">
              <CalculatorOutlined />
            </StatIcon>
            <StatContent>
              <StatValue>{formatCurrency(vatOwed)}</StatValue>
              <StatLabel>{t('business.vatToPay', 'מע״מ לתשלום')}</StatLabel>
            </StatContent>
            <StatAction to="/vat-returns">
              {isRTL ? <ArrowLeftOutlined /> : <ArrowRightOutlined />}
            </StatAction>
          </StatCard>
        </StatsGrid>

        {/* Quick Actions Section */}
        <SectionTitle className="animate-fade-in-up animate-delay-4">
          {t('dashboard.quickActions', 'פעולות מהירות')}
        </SectionTitle>
        
        <ActionsGrid>
          {quickActions.map((action, index) => (
            <ActionCard 
              key={action.path} 
              to={action.path}
              className={`animate-fade-in-up animate-delay-${Math.min(index + 3, 6)}`}
              $accentColor={action.color}
            >
              <ActionIconWrapper $color={action.color}>
                {action.icon}
              </ActionIconWrapper>
              <ActionContent>
                <ActionTitle>
                  {t(action.titleKey, action.titleFallback)}
                </ActionTitle>
                <ActionDescription>
                  {t(action.descriptionKey, action.descriptionFallback)}
                </ActionDescription>
              </ActionContent>
              <ActionArrow className="action-arrow">
                {isRTL ? <ArrowLeftOutlined /> : <ArrowRightOutlined />}
              </ActionArrow>
            </ActionCard>
          ))}
        </ActionsGrid>

        {/* Quick Create Section */}
        <QuickCreateSection className="animate-fade-in-up animate-delay-6">
          <QuickCreateTitle>
            {t('dashboard.createNew', 'יצירה מהירה')}
          </QuickCreateTitle>
          <QuickCreateButtons>
            <QuickCreateButton onClick={() => navigate('/business/documents/create?type=invoice')}>
              <PlusOutlined />
              {t('invoices.create', 'חשבונית חדשה')}
            </QuickCreateButton>
            <QuickCreateButton onClick={() => navigate('/business/documents/create?type=receipt')}>
              <PlusOutlined />
              {t('receipts.create', 'קבלה חדשה')}
            </QuickCreateButton>
            <QuickCreateButton onClick={() => navigate('/customers?action=add')}>
              <PlusOutlined />
              {t('customers.add', 'לקוח חדש')}
            </QuickCreateButton>
          </QuickCreateButtons>
        </QuickCreateSection>
      </PageContainer>
    </Layout>
  );
});

// ============================================
// Styled Components
// ============================================

const PageContainer = styled.div`
  max-width: 1200px;
  margin: 0 auto;
  padding: var(--space-6);
  
  @media (max-width: 768px) {
    padding: var(--space-4);
  }
`;

const HeaderSection = styled.header`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: var(--space-8);
  gap: var(--space-4);
  
  @media (max-width: 768px) {
    flex-direction: column;
    align-items: stretch;
  }
`;

const HeaderContent = styled.div`
  flex: 1;
`;

const Greeting = styled.p`
  font-size: var(--font-size-lg);
  color: var(--text-secondary);
  margin: 0 0 var(--space-2) 0;
`;

const BusinessInfo = styled.div`
  display: flex;
  align-items: center;
  gap: var(--space-3);
  flex-wrap: wrap;
`;

const BusinessName = styled.h1`
  font-size: var(--font-size-3xl);
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
  margin: 0;
  line-height: 1.2;
`;

const BusinessBadge = styled.span`
  display: inline-flex;
  align-items: center;
  padding: var(--space-1) var(--space-3);
  background: ${props => props.theme.colors.primaryLight};
  color: ${props => props.theme.colors.primary};
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  border-radius: var(--radius-full);
`;

const SwitchButton = styled(Button)`
  display: flex;
  align-items: center;
  gap: var(--space-2);
  height: auto;
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-full);
  background: var(--surface-interactive);
  border: none;
  color: var(--text-secondary);
  font-weight: var(--font-weight-medium);
  
  &:hover {
    background: var(--surface-interactive-hover);
    color: var(--text-primary);
  }
`;

const SectionTitle = styled.h2`
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--text-tertiary);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin: 0 0 var(--space-4) 0;
`;

// Statistics Grid
const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--space-4);
  margin-bottom: var(--space-8);
  
  @media (max-width: 992px) {
    grid-template-columns: repeat(2, 1fr);
  }
  
  @media (max-width: 576px) {
    grid-template-columns: 1fr;
  }
`;

const StatCard = styled.div<{ $variant: 'primary' | 'warning' | 'error' }>`
  display: flex;
  align-items: center;
  gap: var(--space-4);
  padding: var(--space-5);
  background: ${props => props.theme.colors.surface};
  border-radius: var(--radius-md);
  border: 1px solid var(--border-subtle);
  transition: all var(--transition-base);
  
  &:hover {
    border-color: ${props => {
      switch(props.$variant) {
        case 'primary': return props.theme.colors.primary;
        case 'warning': return props.theme.colors.warning;
        case 'error': return props.theme.colors.error;
        default: return props.theme.colors.primary;
      }
    }};
    box-shadow: ${props => props.theme.shadows.md};
  }
`;

const StatIcon = styled.div<{ $variant: 'primary' | 'warning' | 'error' }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border-radius: var(--radius-sm);
  font-size: 20px;
  flex-shrink: 0;
  
  background: ${props => {
    switch(props.$variant) {
      case 'primary': return props.theme.colors.primaryLight;
      case 'warning': return props.theme.colors.warningLight;
      case 'error': return props.theme.colors.errorLight;
      default: return props.theme.colors.primaryLight;
    }
  }};
  
  color: ${props => {
    switch(props.$variant) {
      case 'primary': return props.theme.colors.primary;
      case 'warning': return props.theme.colors.warning;
      case 'error': return props.theme.colors.error;
      default: return props.theme.colors.primary;
    }
  }};
`;

const StatContent = styled.div`
  flex: 1;
  min-width: 0;
`;

const StatValue = styled.div`
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
  line-height: 1.2;
`;

const StatLabel = styled.div`
  font-size: var(--font-size-sm);
  color: var(--text-secondary);
  margin-top: var(--space-1);
`;

const StatAction = styled(Link)`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: var(--radius-full);
  background: var(--surface-interactive);
  color: var(--text-tertiary);
  transition: all var(--transition-fast);
  flex-shrink: 0;
  
  &:hover {
    background: var(--surface-interactive-hover);
    color: var(--text-primary);
  }
`;

// Actions Grid
const ActionsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--space-4);
  margin-bottom: var(--space-8);
  
  @media (max-width: 992px) {
    grid-template-columns: repeat(2, 1fr);
  }
  
  @media (max-width: 576px) {
    grid-template-columns: 1fr;
  }
`;

const ActionCard = styled(Link)<{ $accentColor: string }>`
  display: flex;
  align-items: center;
  gap: var(--space-4);
  padding: var(--space-4);
  background: ${props => props.theme.colors.surface};
  border-radius: var(--radius-md);
  border: 1px solid var(--border-subtle);
  text-decoration: none;
  transition: all var(--transition-base);
  
  .action-arrow {
    opacity: 0;
    transform: translateX(${props => props.theme.mode === 'rtl' ? '8px' : '-8px'});
    transition: all var(--transition-fast);
  }
  
  &:hover {
    border-color: ${props => props.$accentColor}40;
    background: ${props => props.$accentColor}08;
    transform: translateY(-2px);
    box-shadow: ${props => props.theme.shadows.md};
    
    .action-arrow {
      opacity: 1;
      transform: translateX(0);
    }
  }
`;

const ActionIconWrapper = styled.div<{ $color: string }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: var(--radius-sm);
  font-size: 20px;
  flex-shrink: 0;
  background: ${props => props.$color}15;
  color: ${props => props.$color};
`;

const ActionContent = styled.div`
  flex: 1;
  min-width: 0;
`;

const ActionTitle = styled.div`
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-medium);
  color: var(--text-primary);
  margin-bottom: var(--space-1);
`;

const ActionDescription = styled.div`
  font-size: var(--font-size-sm);
  color: var(--text-tertiary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const ActionArrow = styled.span`
  color: var(--text-tertiary);
  font-size: 12px;
`;

// Quick Create Section
const QuickCreateSection = styled.div`
  background: ${props => props.theme.colors.primaryLight};
  border-radius: var(--radius-lg);
  padding: var(--space-6);
  text-align: center;
`;

const QuickCreateTitle = styled.h3`
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-medium);
  color: var(--text-primary);
  margin: 0 0 var(--space-4) 0;
`;

const QuickCreateButtons = styled.div`
  display: flex;
  gap: var(--space-3);
  justify-content: center;
  flex-wrap: wrap;
`;

const QuickCreateButton = styled(Button)`
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  height: auto;
  padding: var(--space-3) var(--space-5);
  border-radius: var(--radius-full);
  font-weight: var(--font-weight-medium);
  background: ${props => props.theme.colors.surface};
  border: 1px solid var(--border-subtle);
  color: var(--text-primary);
  box-shadow: ${props => props.theme.shadows.xs};
  
  &:hover {
    background: ${props => props.theme.colors.surface};
    border-color: ${props => props.theme.colors.primary};
    color: ${props => props.theme.colors.primary};
    transform: translateY(-1px);
    box-shadow: ${props => props.theme.shadows.sm};
  }
`;

// Empty State
const EmptyStateCard = styled(Card)`
  text-align: center;
  padding: var(--space-10) var(--space-6);
  border-radius: var(--radius-lg);
`;

const EmptyStateContent = styled.div`
  h3 {
    margin-bottom: var(--space-2);
  }
`;
