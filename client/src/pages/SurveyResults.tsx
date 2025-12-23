import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useNavigate, useParams } from 'react-router-dom';
import { Card, Typography, Spin, Button, Space, Statistic, Row, Col } from 'antd';
import { surveyStore } from '../stores/Surveys/survey.store';
import { userStore } from '../stores/Users/user.store';
import { Layout } from '../components/Layout';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { ArrowLeftOutlined } from '@ant-design/icons';

const { Title, Text } = Typography;

const PageContainer = styled(Card)`
  background: ${props => props.theme.colors.surface};
  border-radius: 15px;
`;

export const SurveyResults = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      loadData();
    }
  }, [id]);

  const loadData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        surveyStore.loadSurveyById(id!),
        surveyStore.loadStats(id!)
      ]);
    } catch (error: any) {
      console.error('Failed to load survey results:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!userStore.currentUser || !id) {
    return (
      <Layout>
        <PageContainer>
          <Title level={2}>{t('survey.results', 'תוצאות הסקר')}</Title>
        </PageContainer>
      </Layout>
    );
  }

  if (loading) {
    return (
      <Layout>
        <PageContainer>
          <Spin />
        </PageContainer>
      </Layout>
    );
  }

  const survey = surveyStore.currentSurvey;
  const stats = surveyStore.currentStats;

  if (!survey || !stats) {
    return (
      <Layout>
        <PageContainer>
          <Title level={2}>{t('survey.results', 'תוצאות הסקר')}</Title>
          <Text>{t('survey.notFound', 'הסקר לא נמצא')}</Text>
        </PageContainer>
      </Layout>
    );
  }

  return (
    <Layout>
      <PageContainer>
        <Space direction="vertical" style={{ width: '100%' }} size="large">
          <div>
            <Space style={{ marginBottom: 16 }}>
              <Button
                icon={<ArrowLeftOutlined />}
                onClick={() => navigate('/committee/surveys')}
              >
                {t('common.back', 'חזור')}
              </Button>
              <Button
                type="primary"
                onClick={() => navigate(`/committee/surveys/${id}/responses-table`)}
              >
                {t('survey.viewResponsesTable', 'צפה בטבלת תשובות')}
              </Button>
            </Space>
            <Title level={2}>{survey.title}</Title>
            {survey.description && <Text>{survey.description}</Text>}
          </div>

          <Row gutter={16}>
            <Col span={8}>
              <Statistic
                title={t('survey.totalParticipants', 'סה"כ משתתפים')}
                value={stats.participants?.total_participants || 0}
              />
            </Col>
            <Col span={8}>
              <Statistic
                title={t('survey.responded', 'הגיבו')}
                value={stats.participants?.responded_count || 0}
              />
            </Col>
            <Col span={8}>
              <Statistic
                title={t('survey.responseRate', 'אחוז תגובה')}
                value={stats.participants?.total_participants 
                  ? Math.round((stats.participants.responded_count / stats.participants.total_participants) * 100)
                  : 0}
                suffix="%"
              />
            </Col>
          </Row>
        </Space>
      </PageContainer>
    </Layout>
  );
});


