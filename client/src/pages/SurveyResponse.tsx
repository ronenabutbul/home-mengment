import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useNavigate, useParams } from 'react-router-dom';
import { Form, Card, Typography, Spin, Button, Space, message, Alert } from 'antd';
import { surveyStore } from '../stores/Surveys/survey.store';
import { userStore } from '../stores/Users/user.store';
import { Layout } from '../components/Layout';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { QuestionRenderer } from '../components/QuestionRenderer';
import { ArrowLeftOutlined } from '@ant-design/icons';

const { Title, Text } = Typography;

const PageContainer = styled(Card)`
  background: ${props => props.theme.colors.surface};
  border-radius: 15px;
  max-width: 800px;
  margin: 0 auto;
`;

const QuestionCard = styled(Card)`
  margin-bottom: 16px;
  background: ${props => props.theme.colors.surface};
`;

export const SurveyResponse = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [form] = Form.useForm();
  const [responses, setResponses] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      loadSurvey();
    }
  }, [id]);

  const loadSurvey = async () => {
    try {
      setLoading(true);
      console.log('[SurveyResponse] Loading survey:', id);
      const survey = await surveyStore.loadOwnerSurvey(id!);
      console.log('[SurveyResponse] Survey loaded:', survey);
      console.log('[SurveyResponse] hasResponded:', survey?.hasResponded);
      console.log('[SurveyResponse] existingResponses:', survey?.existingResponses);
      
      if (survey) {
        // Mark as viewed
        await surveyStore.markAsViewed(id!);
        
        // Load existing responses if any
        if (survey.existingResponses && survey.existingResponses.length > 0) {
          const existingResponses: Record<string, any> = {};
          survey.existingResponses.forEach((response: any) => {
            // Handle both questionId and question_id (snake_case vs camelCase)
            const questionId = response.questionId || response.question_id;
            if (questionId) {
              // Parse responseData if it's a string
              let responseData = response.responseData;
              if (typeof responseData === 'string') {
                try {
                  responseData = JSON.parse(responseData);
                } catch (e) {
                  // If parsing fails, use as is
                }
              }
              console.log('[SurveyResponse] Loading existing response for question', questionId, ':', responseData);
              existingResponses[questionId] = responseData;
            }
          });
          console.log('[SurveyResponse] All existing responses:', existingResponses);
          setResponses(existingResponses);
        } else {
          console.log('[SurveyResponse] No existing responses found, hasResponded:', survey.hasResponded);
          // If hasResponded is true but no existingResponses, clear responses
          if (survey.hasResponded) {
            console.log('[SurveyResponse] Survey has been responded to but no responses found - this might be a bug');
          }
        }
      }
    } catch (error: any) {
      console.error('[SurveyResponse] Error loading survey:', error);
      message.error(error.response?.data?.error || error.message || t('common.error', 'שגיאה'));
    } finally {
      setLoading(false);
    }
  };

  const handleResponseChange = (questionId: string, value: any) => {
    setResponses({ ...responses, [questionId]: value });
  };

  const handleSubmit = async () => {
    const survey = surveyStore.currentSurvey;
    if (!survey || !survey.questions) {
      return;
    }

    // Validate required questions
    for (const question of survey.questions) {
      if (question.isRequired && !responses[question.id]) {
        message.error(t('survey.requiredQuestion', 'יש לענות על כל השאלות החובה'));
        return;
      }
    }

    try {
      const responseArray = survey.questions
        .filter(q => responses[q.id])
        .map(q => ({
          questionId: q.id,
          responseData: responses[q.id],
        }));

      await surveyStore.submitResponse(id!, responseArray);
      message.success(t('survey.responseSubmitted', 'התשובה נשלחה בהצלחה'));
      // Reload survey to get updated hasResponded status and existing responses
      await loadSurvey();
    } catch (error: any) {
      message.error(error.response?.data?.error || error.message || t('common.error', 'שגיאה'));
    }
  };

  if (!userStore.currentUser || !id) {
    return (
      <Layout>
        <PageContainer>
          <Title level={2}>{t('survey.respond', 'ענה על הסקר')}</Title>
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

  if (!survey) {
    return (
      <Layout>
        <PageContainer>
          <Title level={2}>{t('survey.respond', 'ענה על הסקר')}</Title>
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
            <Button
              icon={<ArrowLeftOutlined />}
              onClick={() => navigate('/my-surveys')}
              style={{ marginBottom: 16 }}
            >
              {t('common.back', 'חזור')}
            </Button>
            <Title level={2}>{survey.title}</Title>
            {survey.description && <Text>{survey.description}</Text>}
          </div>

          {survey.deadline && new Date(survey.deadline) < new Date() && (
            <Alert
              message={t('survey.deadlinePassed', 'תאריך היעד עבר')}
              type="warning"
              showIcon
            />
          )}

          {survey.questions?.map((question, index) => (
            <QuestionCard key={question.id || index}>
              <div style={{ marginBottom: 16 }}>
                <Title level={4}>
                  {index + 1}. {question.questionText}
                  {question.isRequired && <Text type="danger"> *</Text>}
                </Title>
              </div>
              <QuestionRenderer
                question={question}
                value={responses[question.id]}
                onChange={(value) => handleResponseChange(question.id, value)}
                disabled={survey.hasResponded}
              />
            </QuestionCard>
          ))}

          {!survey.hasResponded && (
            <Space>
              <Button type="primary" onClick={handleSubmit} size="large">
                {t('survey.submit', 'שלח תשובה')}
              </Button>
              <Button onClick={() => navigate('/my-surveys')}>
                {t('common.cancel', 'בטל')}
              </Button>
            </Space>
          )}

          {survey.hasResponded && (
            <Alert
              message={t('survey.alreadyResponded', 'כבר הגבת לסקר זה')}
              type="info"
              showIcon
            />
          )}
        </Space>
      </PageContainer>
    </Layout>
  );
});


