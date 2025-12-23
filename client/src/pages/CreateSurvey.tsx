import { useState, useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import { useNavigate, useParams } from 'react-router-dom';
import { Form, Input, Select, Button, Card, Typography, message, Switch, DatePicker, Space, Alert } from 'antd';
import { surveyStore } from '../stores/Surveys/survey.store';
import { userStore } from '../stores/Users/user.store';
import { Layout } from '../components/Layout';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { QuestionBuilder } from '../components/QuestionBuilder';
import { SurveyType, RecipientType, QuestionType } from '../stores/Surveys/survey.interface';
import dayjs from 'dayjs';

const { Title } = Typography;
const { TextArea } = Input;
const { Option } = Select;

const PageContainer = styled(Card)`
  background: ${props => props.theme.colors.surface};
  border-radius: 15px;
  max-width: 1000px;
  margin: 0 auto;
`;

interface Question {
  questionText: string;
  questionType: QuestionType;
  isRequired: boolean;
  options?: Array<{ optionText: string }>;
}

export const CreateSurvey = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [form] = Form.useForm();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isEditMode, setIsEditMode] = useState(false);

  useEffect(() => {
    if (id) {
      setIsEditMode(true);
      loadSurvey();
    }
  }, [id]);

  const loadSurvey = async () => {
    try {
      const survey = await surveyStore.loadSurveyById(id!);
      if (survey) {
        form.setFieldsValue({
          title: survey.title,
          description: survey.description,
          type: survey.type,
          recipientType: survey.recipientType || survey.recipient_type,
          deadline: survey.deadline ? dayjs(survey.deadline) : undefined,
          allowAnonymous: survey.allowAnonymous !== undefined ? survey.allowAnonymous : survey.allow_anonymous,
        });
        
        if (survey.questions) {
          setQuestions(survey.questions.map(q => ({
            questionText: q.questionText,
            questionType: q.questionType,
            isRequired: q.isRequired,
            options: q.options?.map(o => ({ optionText: o.optionText })),
          })));
        }
      }
    } catch (error: any) {
      message.error(error.response?.data?.error || error.message || t('common.error', 'שגיאה'));
    }
  };

  const validateForm = () => {
    if (questions.length === 0) {
      message.error(t('survey.noQuestions', 'יש להוסיף לפחות שאלה אחת'));
      return false;
    }

    // Validate questions
    for (const question of questions) {
      if (!question.questionText || !question.questionText.trim()) {
        message.error(t('survey.emptyQuestion', 'יש למלא את כל השאלות'));
        return false;
      }
      
      if ((question.questionType === QuestionType.SingleChoice || question.questionType === QuestionType.MultipleChoice)) {
        if (!question.options || question.options.length < 2) {
          message.error(t('survey.minOptions', 'שאלות בחירה צריכות לפחות 2 אפשרויות'));
          return false;
        }
        
        for (const option of question.options) {
          if (!option.optionText || !option.optionText.trim()) {
            message.error(t('survey.emptyOption', 'יש למלא את כל האפשרויות'));
            return false;
          }
        }
      }
    }
    return true;
  };

  const getSurveyData = (values: any) => {
    // Get all form values to ensure we have the latest
    const allFormValues = form.getFieldsValue();
    
    // Use form values if available, otherwise fall back to values from onFinish
    const finalValues = { ...values, ...allFormValues };
    
    // Filter out empty questions
    const validQuestions = questions.filter(q => q.questionText && q.questionText.trim());
    
    return {
      committeeId: userStore.currentUser!.committeeId!,
      title: finalValues.title,
      description: finalValues.description,
      type: finalValues.type || SurveyType.Survey,
      recipientType: finalValues.recipientType || RecipientType.Both,
      deadline: finalValues.deadline ? (finalValues.deadline.toISOString ? finalValues.deadline.toISOString() : finalValues.deadline) : undefined,
      allowAnonymous: finalValues.allowAnonymous !== undefined ? finalValues.allowAnonymous : false,
      questions: validQuestions,
    };
  };

  const handleSaveDraft = async (values: any) => {
    if (!validateForm()) {
      return;
    }

    try {
      const surveyData = getSurveyData(values);
      
      if (isEditMode && id) {
        await surveyStore.updateSurvey(id, surveyData);
        message.success(t('survey.draftSaved', 'הטיוטה נשמרה בהצלחה'));
      } else {
        await surveyStore.createSurvey(surveyData);
        message.success(t('survey.draftSaved', 'הטיוטה נשמרה בהצלחה'));
      }
      
      navigate('/committee/surveys');
    } catch (error: any) {
      message.error(error.response?.data?.error || error.message || t('common.error', 'שגיאה'));
    }
  };

  const handlePublish = async (values: any) => {
    if (!validateForm()) {
      return;
    }

    try {
      const surveyData = getSurveyData(values);
      let surveyId = id;

      // If creating new survey, create it first
      if (!isEditMode || !surveyId) {
        const newSurvey = await surveyStore.createSurvey(surveyData);
        surveyId = newSurvey.id;
      } else {
        // If editing, update first
        await surveyStore.updateSurvey(surveyId, surveyData);
      }

      // Publish the survey
      await surveyStore.publishSurvey(surveyId);
      message.success(t('survey.publishedSuccessfully', 'הסקר פורסם בהצלחה'));
      
      navigate('/committee/surveys');
    } catch (error: any) {
      message.error(error.response?.data?.error || error.message || t('common.error', 'שגיאה'));
    }
  };

  if (!userStore.currentUser) {
    return (
      <Layout>
        <PageContainer>
          <Title level={2}>{isEditMode ? t('survey.edit', 'עריכת סקר') : t('survey.create', 'יצירת סקר חדש')}</Title>
        </PageContainer>
      </Layout>
    );
  }

  return (
    <Layout>
      <PageContainer>
        <Title level={2}>{isEditMode ? t('survey.edit', 'עריכת סקר') : t('survey.create', 'יצירת סקר חדש')}</Title>
        
        <Alert
          message={t('survey.info', 'יצירת סקר או הצבעה')}
          description={t('survey.infoDescription', 'תוכל ליצור סקר עם שאלות מרובות ולשלוח אותו לדיירים או בעלי נכסים')}
          type="info"
          showIcon
          style={{ marginBottom: 24 }}
        />

        <Form
          form={form}
          layout="vertical"
          initialValues={{
            type: SurveyType.Survey,
            recipientType: RecipientType.Both,
            allowAnonymous: false,
          }}
        >
          <Form.Item
            name="title"
            label={t('survey.title', 'כותרת')}
            rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
          >
            <Input placeholder={t('survey.titlePlaceholder', 'לדוגמה: סקר שביעות רצון')} />
          </Form.Item>

          <Form.Item
            name="description"
            label={t('survey.description', 'תיאור')}
          >
            <TextArea
              rows={3}
              placeholder={t('survey.descriptionPlaceholder', 'תיאור הסקר...')}
            />
          </Form.Item>

          <Form.Item
            name="type"
            label={t('survey.type', 'סוג')}
            rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
            initialValue={SurveyType.Survey}
          >
            <Select>
              <Option value={SurveyType.Survey}>{t('survey.survey', 'סקר')}</Option>
              <Option value={SurveyType.Vote}>{t('survey.vote', 'הצבעה')}</Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="recipientType"
            label={t('survey.recipientType', 'נמענים')}
            rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
            initialValue={RecipientType.Both}
          >
            <Select>
              <Option value={RecipientType.Owners}>{t('survey.owners', 'בעלי נכסים')}</Option>
              <Option value={RecipientType.Tenants}>{t('survey.tenants', 'דיירים')}</Option>
              <Option value={RecipientType.Both}>{t('survey.both', 'שניהם')}</Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="deadline"
            label={t('survey.deadline', 'תאריך יעד')}
          >
            <DatePicker
              showTime
              style={{ width: '100%' }}
              format="YYYY-MM-DD HH:mm"
            />
          </Form.Item>

          <Form.Item
            name="allowAnonymous"
            label={t('survey.allowAnonymous', 'אפשר תשובות אנונימיות')}
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>

          <div style={{ marginTop: 24, marginBottom: 24 }}>
            <Title level={4}>{t('survey.questions', 'שאלות')}</Title>
            <QuestionBuilder questions={questions} onChange={setQuestions} />
          </div>

          <Form.Item>
            <Space>
              <Button 
                onClick={() => {
                  form.validateFields().then((values) => {
                    handleSaveDraft(values);
                  }).catch(() => {});
                }}
              >
                {t('survey.saveDraft', 'שמור טיוטה')}
              </Button>
              <Button 
                type="primary" 
                onClick={() => {
                  form.validateFields().then((values) => {
                    handlePublish(values);
                  }).catch(() => {});
                }}
              >
                {t('survey.publish', 'פרסם')}
              </Button>
              <Button onClick={() => navigate('/committee/surveys')}>
                {t('common.cancel', 'בטל')}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </PageContainer>
    </Layout>
  );
});

