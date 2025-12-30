import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import { 
  Card, 
  Typography, 
  Button, 
  List, 
  Space, 
  Empty,
  Spin,
  Tag
} from 'antd';
import { 
  PlusOutlined, 
  HomeOutlined, 
  ShoppingCartOutlined,
  ArrowRightOutlined
} from '@ant-design/icons';
import { userStore } from '../stores/Users/user.store';
import { businessStore } from '../stores/Businesses/business.store';
import { committeeStore } from '../stores/Committees/committee.store';
import { Layout } from '../components/Layout';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import axios from 'axios';

const { Title, Text } = Typography;

const Container = styled.div`
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px;
`;

const HeaderSection = styled.div`
  margin-bottom: 32px;
  text-align: center;
`;

const ActionsSection = styled.div`
  margin-bottom: 32px;
  display: flex;
  gap: 16px;
  justify-content: center;
  flex-wrap: wrap;
`;

const CommitteeCard = styled(Card)`
  margin-bottom: 16px;
  transition: all 0.3s ease;
  
  &:hover {
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    transform: translateY(-2px);
  }
`;

export const AccountHome = observer(() => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          navigate('/login');
          return;
        }

        // Fetch user if not loaded
        if (!userStore.currentUser) {
          try {
            await userStore.fetchCurrentUser();
          } catch (error: any) {
            console.error('Failed to fetch user:', error);
            if (error.response?.status === 401) {
              navigate('/login');
              return;
            }
          }
        }

        // Load businesses and committees
        await Promise.all([
          businessStore.loadBusinesses(),
          committeeStore.loadCommittees()
        ]);
      } catch (error: any) {
        console.error('Failed to load data:', error);
        if (error.response?.status === 401) {
          navigate('/login');
        }
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [navigate]);

  const handleSetCurrentBusiness = async (businessId: string) => {
    try {
      await businessStore.setCurrentBusiness(businessId);
      navigate('/business-dashboard');
    } catch (error: any) {
      console.error('Failed to set current business:', error);
    }
  };

  const handleSetCurrentCommittee = async (committeeId: string, isOwner: boolean = false) => {
    try {
      await userStore.setCurrentCommittee(committeeId);
      
      // Navigate based on user role
      if (isOwner) {
        navigate('/owner-portal');
      } else {
        navigate('/committee-dashboard');
      }
    } catch (error: any) {
      console.error('Failed to set current committee:', error);
    }
  };

  const businesses = businessStore.businesses;
  const committees = committeeStore.committees;

  const getBusinessTypeLabel = (businessType: string) => {
    switch (businessType) {
      case 'authorized_dealer':
        return t('business.authorizedDealer', 'עוסק מורשה');
      case 'exempt_dealer':
        return t('business.exemptDealer', 'עוסק פטור');
      default:
        return businessType;
    }
  };

  if (loading) {
    return (
      <Layout>
        <Container>
          <div style={{ textAlign: 'center', padding: '50px' }}>
            <Spin size="large" />
          </div>
        </Container>
      </Layout>
    );
  }

  return (
    <Layout>
      <Container>
        <HeaderSection>
          <Title level={1}>
            {t('accountHome.welcome', 'ברוכים הבאים')}, {userStore.currentUser?.email}
          </Title>
          <Text type="secondary" style={{ fontSize: '16px' }}>
            {t('accountHome.subtitle', 'ניהול כל העסקים והועדים שלך במקום אחד')}
          </Text>
        </HeaderSection>

        <ActionsSection>
          <Button 
            type="primary" 
            size="large"
            icon={<ShoppingCartOutlined />}
            onClick={() => navigate('/business-setup')}
          >
            {t('accountHome.createBusiness', 'צור עסק חדש')}
          </Button>

          <Button 
            type="default"
            size="large"
            icon={<HomeOutlined />}
            onClick={() => navigate('/committee-setup')}
          >
            {t('accountHome.createBuildingCommittee', 'צור ועד בית חדש')}
          </Button>
        </ActionsSection>

        {businesses.length === 0 && committees.length === 0 ? (
          <Card>
            <Empty
              description={t('accountHome.noCommittees', 'אין לך עסקים או ועדים עדיין')}
              image={Empty.PRESENTED_IMAGE_SIMPLE}
            />
          </Card>
        ) : (
          <>
            {businesses.length > 0 && (
              <Card 
                title={
                  <Space>
                    <ShoppingCartOutlined />
                    <span>{t('accountHome.myBusinesses', 'העסקים שלי')}</span>
                    <Tag color="blue">{businesses.length}</Tag>
                  </Space>
                }
                style={{ marginBottom: 24 }}
              >
                <List
                  dataSource={businesses}
                  renderItem={(business) => (
                    <CommitteeCard>
                      <List.Item
                        actions={[
                          <Button 
                            type="primary"
                            icon={<ArrowRightOutlined />}
                            onClick={() => handleSetCurrentBusiness(business.id)}
                          >
                            {t('common.open', 'פתח')}
                          </Button>
                        ]}
                      >
                        <List.Item.Meta
                          avatar={<ShoppingCartOutlined style={{ fontSize: 24 }} />}
                          title={business.name}
                          description={
                            <Space>
                              <Tag>{getBusinessTypeLabel(business.type)}</Tag>
                              {business.businessIdentifier && (
                                <Text type="secondary" style={{ fontSize: 12 }}>
                                  {t('accountHome.identifier', 'מזהה')}: {business.businessIdentifier}
                                </Text>
                              )}
                            </Space>
                          }
                        />
                      </List.Item>
                    </CommitteeCard>
                  )}
                />
              </Card>
            )}

            {committees.length > 0 && (
              <Card 
                title={
                  <Space>
                    <HomeOutlined />
                    <span>{t('accountHome.buildingCommittees', 'ועדי בית')}</span>
                    <Tag color="blue">{committees.length}</Tag>
                  </Space>
                }
              >
                <List
                  dataSource={committees}
                  renderItem={(committee) => (
                    <CommitteeCard>
                      <List.Item
                        actions={[
                          <Button 
                            type="primary"
                            icon={<ArrowRightOutlined />}
                            onClick={() => handleSetCurrentCommittee(committee.id)}
                          >
                            {t('accountHome.openDashboard', 'פתח לוח בקרה')}
                          </Button>
                        ]}
                      >
                        <List.Item.Meta
                          avatar={<HomeOutlined style={{ fontSize: 24 }} />}
                          title={committee.name}
                          description={
                            <Text type="secondary">
                              {t('accountHome.buildingCommitteeDesc', 'ניהול בניינים, דיירים ותשלומים')}
                            </Text>
                          }
                        />
                      </List.Item>
                    </CommitteeCard>
                  )}
                />
              </Card>
            )}
          </>
        )}
      </Container>
    </Layout>
  );
});

