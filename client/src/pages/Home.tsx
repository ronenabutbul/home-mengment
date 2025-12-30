import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button, Card, Row, Col, Typography, Space } from 'antd';
import { 
  FileTextOutlined, 
  CreditCardOutlined, 
  BarChartOutlined, 
  BellOutlined 
} from '@ant-design/icons';
import styled from 'styled-components';

const { Title, Paragraph } = Typography;

const HomePage = styled.div`
  min-height: 100vh;
  background: ${props => props.theme.mode === 'dark' 
    ? 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)'
    : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'};
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
`;

const Container = styled.div`
  max-width: 1200px;
  width: 100%;
  background: ${props => props.theme.colors.surface};
  border-radius: 20px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  overflow: hidden;
`;

const Header = styled.div`
  background: ${props => props.theme.mode === 'dark'
    ? 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)'
    : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'};
  color: white;
  padding: 60px 40px;
  text-align: center;
`;

const MainContent = styled.div`
  padding: 60px 40px;
`;

const FeatureCard = styled(Card)`
  height: 100%;
  text-align: center;
  transition: all 0.3s ease;
  border: 2px solid transparent;
  
  &:hover {
    transform: translateY(-5px);
    box-shadow: 0 10px 30px rgba(102, 126, 234, 0.2);
    border-color: ${props => props.theme.colors.primary};
  }
  
  .ant-card-body {
    padding: 30px;
  }
`;

const IconWrapper = styled.div`
  font-size: 4rem;
  margin-bottom: 20px;
`;

const CTASection = styled.div`
  background: ${props => props.theme.mode === 'dark'
    ? 'linear-gradient(135deg, #1f1f1f 0%, #2d2d2d 100%)'
    : 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)'};
  padding: 50px;
  border-radius: 15px;
  text-align: center;
  margin-top: 40px;
`;

const Footer = styled.div`
  background: ${props => props.theme.mode === 'dark' ? '#1a1a1a' : '#2d3748'};
  color: white;
  text-align: center;
  padding: 20px;
  font-size: 0.9rem;
`;

export const Home = () => {
  const { t } = useTranslation();

  return (
    <HomePage>
      <Container>
        <Header>
          <Title level={1} style={{ color: 'white', marginBottom: 10 }}>
            {t('home.title')}
          </Title>
          <Paragraph style={{ color: 'white', fontSize: '1.2rem', margin: 0, opacity: 0.9 }}>
            {t('home.tagline')}
          </Paragraph>
        </Header>

        <MainContent>
          <div style={{ textAlign: 'center', marginBottom: 50 }}>
            <Title level={2}>{t('home.welcomeTitle')}</Title>
            <Paragraph style={{ fontSize: '1.1rem', maxWidth: 800, margin: '0 auto' }}>
              {t('home.welcomeDescription')}
            </Paragraph>
          </div>

          <Row gutter={[30, 30]}>
            <Col xs={24} sm={12} lg={6}>
              <FeatureCard>
                <IconWrapper>
                  <FileTextOutlined style={{ color: '#667eea' }} />
                </IconWrapper>
                <Title level={4}>{t('home.featureReceipts')}</Title>
                <Paragraph>{t('home.featureReceiptsDesc')}</Paragraph>
              </FeatureCard>
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <FeatureCard>
                <IconWrapper>
                  <CreditCardOutlined style={{ color: '#667eea' }} />
                </IconWrapper>
                <Title level={4}>{t('home.featurePayments')}</Title>
                <Paragraph>{t('home.featurePaymentsDesc')}</Paragraph>
              </FeatureCard>
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <FeatureCard>
                <IconWrapper>
                  <BarChartOutlined style={{ color: '#667eea' }} />
                </IconWrapper>
                <Title level={4}>{t('home.featureCashflow')}</Title>
                <Paragraph>{t('home.featureCashflowDesc')}</Paragraph>
              </FeatureCard>
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <FeatureCard>
                <IconWrapper>
                  <BellOutlined style={{ color: '#667eea' }} />
                </IconWrapper>
                <Title level={4}>{t('home.featureNotifications')}</Title>
                <Paragraph>{t('home.featureNotificationsDesc')}</Paragraph>
              </FeatureCard>
            </Col>
          </Row>

          <CTASection>
            <Title level={2}>{t('home.readyToStart')}</Title>
            <Paragraph style={{ fontSize: '1.1rem', marginBottom: 30 }}>
              {t('home.readyDescription')}
            </Paragraph>
            <Space size="large">
              <Button type="primary" size="large" href="/select-business-type">
                {t('common.register')}
              </Button>
              <Button size="large" href="/login">
                {t('common.login')}
              </Button>
            </Space>
          </CTASection>
        </MainContent>

        <Footer>
          <Paragraph style={{ color: 'white', margin: 0 }}>
            &copy; 2024 {t('home.title')}. {t('common.allRightsReserved', 'All rights reserved')}
          </Paragraph>
        </Footer>
      </Container>
    </HomePage>
  );
};
