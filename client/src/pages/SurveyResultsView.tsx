import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useNavigate, useParams } from 'react-router-dom';
import { Card, Typography, Spin, Button, Space, Progress, Statistic, Row, Col, Alert } from 'antd';
import { surveyStore } from '../stores/Surveys/survey.store';
import { userStore } from '../stores/Users/user.store';
import { Layout } from '../components/Layout';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { QuestionType } from '../stores/Surveys/survey.interface';

const { Title, Text } = Typography;

const PageContainer = styled(Card)`
  background: ${props => props.theme.colors.surface};
  border-radius: 15px;
  max-width: 800px;
  margin: 0 auto;
`;

const QuestionCard = styled(Card)`
  margin-bottom: 24px;
  background: ${props => props.theme.colors.surface};
`;

export const SurveyResultsView = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      loadResults();
    }
  }, [id]);

  const loadResults = async () => {
    try {
      setLoading(true);
      await surveyStore.loadResults(id!);
    } catch (error: any) {
      console.error('Failed to load results:', error);
    } finally {
      setLoading(false);
    }
  };

  const renderQuestionStats = (question: any) => {
    if (question.questionType === QuestionType.SingleChoice || question.questionType === QuestionType.MultipleChoice) {
      const total = question.totalResponses || 0;
      return (
        <div>
          {question.optionStats?.map((option: any) => {
            const percentage = total > 0 ? Math.round((option.count / total) * 100) : 0;
            return (
              <div key={option.option_id} style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <Text>{option.option_text}</Text>
                  <Text strong>{option.count} ({percentage}%)</Text>
                </div>
                <Progress percent={percentage} showInfo={false} />
              </div>
            );
          })}
          <Text type="secondary" style={{ fontSize: '12px' }}>
            {t('survey.totalResponses', 'סה"כ תגובות')}: {total}
          </Text>
        </div>
      );
    } else if (question.questionType === QuestionType.Rating) {
      const stats = question.ratingStats;
      return (
        <div>
          <Row gutter={16}>
            <Col span={8}>
              <Statistic
                title={t('survey.average', 'ממוצע')}
                value={stats?.average ? parseFloat(stats.average).toFixed(2) : 0}
              />
            </Col>
            <Col span={8}>
              <Statistic
                title={t('survey.min', 'מינימום')}
                value={stats?.min || 0}
              />
            </Col>
            <Col span={8}>
              <Statistic
                title={t('survey.max', 'מקסימום')}
                value={stats?.max || 0}
              />
            </Col>
          </Row>
          <Text type="secondary" style={{ fontSize: '12px' }}>
            {t('survey.totalResponses', 'סה"כ תגובות')}: {stats?.count || 0}
          </Text>
        </div>
      );
    } else if (question.questionType === QuestionType.YesNo) {
      const stats = question.yesNoStats;
      const total = stats?.total || 0;
      const yesPercentage = total > 0 ? Math.round((stats.yes_count / total) * 100) : 0;
      const noPercentage = total > 0 ? Math.round((stats.no_count / total) * 100) : 0;
      return (
        <div>
          <div style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text>{t('common.yes', 'כן')}</Text>
              <Text strong>{stats?.yes_count || 0} ({yesPercentage}%)</Text>
            </div>
            <Progress percent={yesPercentage} showInfo={false} strokeColor="#52c41a" />
          </div>
          <div style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text>{t('common.no', 'לא')}</Text>
              <Text strong>{stats?.no_count || 0} ({noPercentage}%)</Text>
            </div>
            <Progress percent={noPercentage} showInfo={false} strokeColor="#ff4d4f" />
          </div>
          <Text type="secondary" style={{ fontSize: '12px' }}>
            {t('survey.totalResponses', 'סה"כ תגובות')}: {total}
          </Text>
        </div>
      );
    } else {
      // Text question
      return (
        <div>
          <Text type="secondary">
            {t('survey.textResponses', 'תגובות טקסט')}: {question.textStats?.count || 0}
          </Text>
          <div style={{ marginTop: 8, color: '#999', fontSize: '12px' }}>
            {t('survey.textResponsesNote', 'תגובות טקסט אינן מוצגות כאן מסיבות פרטיות')}
          </div>
        </div>
      );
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

  const results = surveyStore.currentResults;

  if (!results) {
    return (
      <Layout>
        <PageContainer>
          <Title level={2}>{t('survey.results', 'תוצאות הסקר')}</Title>
          <Text>{t('survey.resultsNotAvailable', 'התוצאות לא זמינות עדיין')}</Text>
        </PageContainer>
      </Layout>
    );
  }

  return (
    <Layout>
      <PageContainer>
        <Space direction="vertical" style={{ width: '100%' }} size="large">
          <div>
            <Button
              icon={<ArrowLeftOutlined />}
              onClick={() => navigate('/my-surveys')}
              style={{ marginBottom: 16 }}
            >
              {t('common.back', 'חזור')}
            </Button>
            <Title level={2}>{results.survey.title}</Title>
            {results.survey.description && <Text>{results.survey.description}</Text>}
          </div>

          <Alert
            message={t('survey.aggregatedResults', 'תוצאות כלליות')}
            description={t('survey.aggregatedResultsDescription', 'התוצאות מוצגות בצורה כללית ללא פרטים אישיים')}
            type="info"
            showIcon
          />

          <Row gutter={16}>
            <Col span={12}>
              <Statistic
                title={t('survey.totalParticipants', 'סה"כ משתתפים')}
                value={results.participants?.total_participants || 0}
              />
            </Col>
            <Col span={12}>
              <Statistic
                title={t('survey.responded', 'הגיבו')}
                value={results.participants?.responded_count || 0}
              />
            </Col>
          </Row>

          <div>
            <Title level={3}>{t('survey.questionsResults', 'תוצאות לפי שאלות')}</Title>
            {results.questions?.map((question, index) => (
              <QuestionCard key={question.id || index}>
                <Title level={4}>{question.questionText}</Title>
                {renderQuestionStats(question)}
              </QuestionCard>
            ))}
          </div>
        </Space>
      </PageContainer>
    </Layout>
  );
});







