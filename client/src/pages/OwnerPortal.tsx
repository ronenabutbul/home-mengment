import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useNavigate } from 'react-router-dom';
import { Row, Col, Card, Table, Typography, Space, Spin, Tag, Alert, Button, message } from 'antd';
import { FileTextOutlined, DollarOutlined, LoadingOutlined } from '@ant-design/icons';
import { receiptStore } from '../stores/Receipts/receipt.store';
import { userStore } from '../stores/Users/user.store';
import { ownerStore } from '../stores/Owners/owner.store';
import { Layout } from '../components/Layout';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import axios from 'axios';

const { Title } = Typography;

const PageContainer = styled(Card)`
  background: ${props => props.theme.colors.surface};
  border-radius: 15px;
`;

const StatCard = styled(Card)`
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  height: 100%;
  min-height: 150px;
  display: flex;
  flex-direction: column;
  
  .ant-card-body {
    padding: 25px;
    display: flex;
    flex-direction: column;
    flex: 1;
    justify-content: space-between;
  }
  
  h3 {
    color: white;
    opacity: 0.9;
    margin-bottom: 15px;
  }
`;

const StatValue = styled.div`
  font-size: 2rem;
  font-weight: 700;
  color: white;
  margin-top: auto;
`;

const StatSubValue = styled.div`
  font-size: 0.9rem;
  opacity: 0.8;
  margin-top: 8px;
  color: white;
`;

const StatAction = styled.div`
  margin-top: auto;
  padding-top: 8px;
`;


export const OwnerPortal = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const ownerId = userStore.currentUser?.ownerId;
  const [downloadingReceiptId, setDownloadingReceiptId] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    let hasLoaded = false;
    
    // Load data when component mounts or when ownerId becomes available
    const loadData = async () => {
      if (!isMounted || hasLoaded) return;
      
      if (userStore.currentUser?.ownerId) {
        hasLoaded = true;
        await Promise.all([
          receiptStore.loadReceipts(),
          ownerStore.loadMonthlyPayments(),
          ownerStore.loadOwnerInfo()
        ]);
      } else if (userStore.currentUser && !userStore.currentUser.ownerId) {
        // If user exists but ownerId is not loaded yet, try to fetch user data
        await userStore.fetchCurrentUser();
        if (isMounted && userStore.currentUser?.ownerId) {
          hasLoaded = true;
          await Promise.all([
            receiptStore.loadReceipts(),
            ownerStore.loadMonthlyPayments(),
            ownerStore.loadOwnerInfo()
          ]);
        }
      }
    };
    
    loadData();
    
    return () => {
      isMounted = false;
    };
  }, [userStore.currentUser?.ownerId]); // Only depend on ownerId, not the entire user object

  if (!userStore.currentUser) {
    return (
      <Layout>
        <Alert message={t('common.loginRequired', 'Please login')} type="warning" />
      </Layout>
    );
  }

  const totalPaid = ownerStore.monthlyPaymentsData?.totalPaid || 0;
  const totalUnpaid = ownerStore.monthlyPaymentsData?.totalUnpaid || 0;
  const unpaidCount = ownerStore.monthlyPaymentsData?.unpaidCount || 0;

  const monthNames = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];

  const monthlyPaymentsColumns = [
    {
      title: t('ownerPortal.month', 'חודש'),
      key: 'month',
      render: (_: any, record: any) => {
        const monthName = monthNames[record.month - 1];
        return `${monthName} ${record.year}`;
      },
    },
    {
      title: t('payments.amount', 'סכום'),
      dataIndex: 'amount',
      key: 'amount',
      render: (amount: number) => `${amount.toFixed(2)} ש"ח`,
    },
    {
      title: t('payments.status', 'סטטוס'),
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => {
        const colorMap: Record<string, string> = {
          'paid': 'success',
          'unpaid': 'error',
          'partial': 'warning'
        };
        const labelMap: Record<string, string> = {
          'paid': t('payments.completed', 'שולם'),
          'unpaid': t('payments.pending', 'לא שולם'),
          'partial': t('payments.partial', 'חלקי')
        };
        return (
          <Tag color={colorMap[status] || 'default'}>
            {labelMap[status] || status}
          </Tag>
        );
      },
    },
    {
      title: t('common.actions', 'פעולות'),
      key: 'actions',
      render: (_: any, record: any) => {
        if (record.status === 'unpaid' || record.status === 'partial') {
          return (
            <Button
              type="primary"
              icon={<DollarOutlined />}
              disabled
              onClick={() => {
                // TODO: Connect to payment system
                console.log('Pay for month:', record.month, record.year);
              }}
            >
              {t('ownerPortal.pay', 'שלם')}
            </Button>
          );
        }
        return null;
      },
    },
  ];

  const receiptColumns = [
    {
      title: t('receipts.number', 'מספר'),
      dataIndex: 'number',
      key: 'number',
    },
    {
      title: t('receipts.amount', 'סכום'),
      dataIndex: 'amount',
      key: 'amount',
      render: (amount: number) => `${amount} ש"ח`,
    },
    {
      title: t('receipts.date', 'תאריך'),
      dataIndex: 'date',
      key: 'date',
      render: (date: Date) => new Date(date).toLocaleDateString('he-IL'),
    },
    {
      title: t('common.actions'),
      key: 'actions',
      render: (_: any, record: any) => (
        record.pdfPath && (
          <Button
            type="link"
            icon={downloadingReceiptId === record.id ? <LoadingOutlined /> : <FileTextOutlined />}
            loading={downloadingReceiptId === record.id}
            disabled={downloadingReceiptId === record.id}
            onClick={async () => {
              setDownloadingReceiptId(record.id);
              try {
                const response = await axios.get(`/api/receipts/pdf/${record.id}`, {
                  responseType: 'blob'
                });
                
                const blob = new Blob([response.data], { type: 'application/pdf' });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `receipt_${record.number}.pdf`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
              } catch (error: any) {
                console.error('Download error:', error);
                message.error(error.response?.data?.error || error.message || 'שגיאה בהורדת הקובץ');
              } finally {
                setDownloadingReceiptId(null);
              }
            }}
          >
            {t('receipts.downloadPDF', 'הורד PDF')}
          </Button>
        )
      ),
    },
  ];

  // Generate header text based on owner info
  const getHeaderText = () => {
    if (!ownerStore.ownerName || ownerStore.ownerApartments.length === 0) {
      return t('ownerPortal.title');
    }

    const firstApartment = ownerStore.ownerApartments[0];
    const apartmentText = `דירה ${firstApartment.apartmentNumber}`;
    
    // If there's more than one building, include building name
    if (ownerStore.totalBuildings > 1) {
      return `שלום ${ownerStore.ownerName} מ${apartmentText} בניין ${firstApartment.buildingName}`;
    }
    
    return `שלום ${ownerStore.ownerName} מ${apartmentText}`;
  };

  return (
    <Layout>
      <PageContainer>
        <Title level={2}>{getHeaderText()}</Title>

        <Row gutter={[20, 20]} style={{ marginBottom: 30 }}>
          <Col xs={24} sm={8}>
            <StatCard>
              <Title level={4} style={{ color: 'white', opacity: 0.9, marginBottom: 15 }}>
                {t('ownerPortal.totalPaid')}
              </Title>
              <StatValue>{totalPaid.toFixed(2)} ש"ח</StatValue>
            </StatCard>
          </Col>
          <Col xs={24} sm={8}>
            <StatCard>
              <Title level={4} style={{ color: 'white', opacity: 0.9, marginBottom: 15 }}>
                {t('ownerPortal.pendingPayments')}
              </Title>
              <StatValue>{unpaidCount}</StatValue>
              <StatSubValue>{totalUnpaid.toFixed(2)} ש"ח</StatSubValue>
            </StatCard>
          </Col>
          <Col xs={24} sm={8}>
            <StatCard>
              <Title level={4} style={{ color: 'white', opacity: 0.9, marginBottom: 15 }}>
                {t('ownerPortal.receipts')}
              </Title>
              <StatValue>{receiptStore.receipts.length}</StatValue>
              <StatAction>
                <Button 
                  type="link" 
                  style={{ color: 'white', padding: 0 }}
                  onClick={() => navigate('/receipt-history')}
                >
                  {t('ownerPortal.viewHistory', 'צפה בהיסטוריה')} →
                </Button>
              </StatAction>
            </StatCard>
          </Col>
        </Row>

        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <div>
            <Title level={3}>{t('ownerPortal.monthlyPayments', 'תשלומים חודשיים')}</Title>
            {ownerStore.isLoadingMonthlyPayments ? (
              <Spin />
            ) : ownerStore.monthlyPayments.length === 0 ? (
              <Alert message={t('ownerPortal.noMonthlyPayments', 'אין תשלומים חודשיים')} type="info" />
            ) : (
              <Table
                columns={monthlyPaymentsColumns}
                dataSource={ownerStore.monthlyPayments}
                rowKey={(record) => `${record.year}-${record.month}`}
                pagination={{ pageSize: 12 }}
                scroll={{ x: 'max-content' }}
              />
            )}
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Title level={3} style={{ margin: 0 }}>{t('ownerPortal.receiptHistory')}</Title>
              <Button 
                type="link" 
                icon={<FileTextOutlined />}
                onClick={() => navigate('/receipt-history')}
              >
                {t('ownerPortal.viewAllReceipts', 'צפה בכל הקבלות')}
              </Button>
            </div>
            {receiptStore.isLoading ? (
              <Spin />
            ) : receiptStore.receipts.length === 0 ? (
              <Alert message={t('ownerPortal.noReceipts', 'אין קבלות')} type="info" />
            ) : (
              <Table
                columns={receiptColumns}
                dataSource={receiptStore.receipts.slice(0, 5)}
                rowKey="id"
                pagination={false}
                scroll={{ x: 'max-content' }}
              />
            )}
          </div>
        </Space>
      </PageContainer>
    </Layout>
  );
});
