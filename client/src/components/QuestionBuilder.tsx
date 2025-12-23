import { useState } from 'react';
import { Form, Input, Select, Button, Space, Card, Switch, InputNumber, message } from 'antd';
import { PlusOutlined, DeleteOutlined, UpOutlined, DownOutlined } from '@ant-design/icons';
import { QuestionType } from '../stores/Surveys/survey.interface';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

const { TextArea } = Input;
const { Option } = Select;

const QuestionCard = styled(Card)`
  margin-bottom: 16px;
  background: ${props => props.theme.colors.surface};
`;

interface Question {
  id?: string;
  questionText: string;
  questionType: QuestionType;
  isRequired: boolean;
  options?: Array<{ optionText: string }>;
  orderIndex?: number;
}

interface QuestionBuilderProps {
  questions: Question[];
  onChange: (questions: Question[]) => void;
}

export const QuestionBuilder = ({ questions, onChange }: QuestionBuilderProps) => {
  const { t } = useTranslation();
  const [form] = Form.useForm();

  const addQuestion = () => {
    const newQuestion: Question = {
      questionText: '',
      questionType: QuestionType.SingleChoice,
      isRequired: false,
      options: [],
    };
    onChange([...questions, newQuestion]);
  };

  const removeQuestion = (index: number) => {
    const newQuestions = questions.filter((_, i) => i !== index);
    onChange(newQuestions);
  };

  const updateQuestion = (index: number, field: keyof Question, value: any) => {
    const newQuestions = [...questions];
    newQuestions[index] = { ...newQuestions[index], [field]: value };
    
    // If question type doesn't need options, clear them
    if (field === 'questionType' && (value === QuestionType.Text || value === QuestionType.Rating || value === QuestionType.YesNo)) {
      newQuestions[index].options = [];
    }
    
    // If question type needs options but doesn't have any, add default
    if (field === 'questionType' && (value === QuestionType.SingleChoice || value === QuestionType.MultipleChoice)) {
      if (!newQuestions[index].options || newQuestions[index].options.length === 0) {
        newQuestions[index].options = [{ optionText: '' }, { optionText: '' }];
      }
    }
    
    onChange(newQuestions);
  };

  const moveQuestion = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === questions.length - 1) return;
    
    const newQuestions = [...questions];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    [newQuestions[index], newQuestions[targetIndex]] = [newQuestions[targetIndex], newQuestions[index]];
    onChange(newQuestions);
  };

  const addOption = (questionIndex: number) => {
    const newQuestions = [...questions];
    if (!newQuestions[questionIndex].options) {
      newQuestions[questionIndex].options = [];
    }
    newQuestions[questionIndex].options!.push({ optionText: '' });
    onChange(newQuestions);
  };

  const removeOption = (questionIndex: number, optionIndex: number) => {
    const newQuestions = [...questions];
    if (newQuestions[questionIndex].options) {
      newQuestions[questionIndex].options = newQuestions[questionIndex].options!.filter((_, i) => i !== optionIndex);
      onChange(newQuestions);
    }
  };

  const updateOption = (questionIndex: number, optionIndex: number, value: string) => {
    const newQuestions = [...questions];
    if (newQuestions[questionIndex].options) {
      newQuestions[questionIndex].options![optionIndex].optionText = value;
      onChange(newQuestions);
    }
  };

  return (
    <div>
      {questions.map((question, questionIndex) => (
        <QuestionCard key={question.id || questionIndex}>
          <Space direction="vertical" style={{ width: '100%' }} size="large">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ flex: 1 }}>
                <Input
                  placeholder={t('survey.questionText', 'טקסט השאלה')}
                  value={question.questionText}
                  onChange={(e) => updateQuestion(questionIndex, 'questionText', e.target.value)}
                  style={{ marginBottom: 12 }}
                />
                
                <Space style={{ marginBottom: 12 }}>
                  <Select
                    value={question.questionType}
                    onChange={(value) => updateQuestion(questionIndex, 'questionType', value)}
                    style={{ width: 200 }}
                  >
                    <Option value={QuestionType.SingleChoice}>{t('survey.singleChoice', 'בחירה יחידה')}</Option>
                    <Option value={QuestionType.MultipleChoice}>{t('survey.multipleChoice', 'בחירה מרובה')}</Option>
                    <Option value={QuestionType.Text}>{t('survey.text', 'טקסט')}</Option>
                    <Option value={QuestionType.Rating}>{t('survey.rating', 'דירוג')}</Option>
                    <Option value={QuestionType.YesNo}>{t('survey.yesNo', 'כן/לא')}</Option>
                  </Select>
                  
                  <Switch
                    checked={question.isRequired}
                    onChange={(checked) => updateQuestion(questionIndex, 'isRequired', checked)}
                    checkedChildren={t('survey.required', 'חובה')}
                    unCheckedChildren={t('survey.optional', 'אופציונלי')}
                  />
                </Space>

                {(question.questionType === QuestionType.SingleChoice || question.questionType === QuestionType.MultipleChoice) && (
                  <div>
                    <div style={{ marginBottom: 8, fontWeight: 'bold' }}>
                      {t('survey.options', 'אפשרויות תשובה')}:
                    </div>
                    {question.options?.map((option, optionIndex) => (
                      <Space key={optionIndex} style={{ marginBottom: 8, display: 'flex' }}>
                        <Input
                          placeholder={t('survey.optionText', 'טקסט האפשרות')}
                          value={option.optionText}
                          onChange={(e) => updateOption(questionIndex, optionIndex, e.target.value)}
                          style={{ flex: 1 }}
                        />
                        <Button
                          type="text"
                          danger
                          icon={<DeleteOutlined />}
                          onClick={() => removeOption(questionIndex, optionIndex)}
                          disabled={question.options!.length <= 2}
                        />
                      </Space>
                    ))}
                    <Button
                      type="dashed"
                      icon={<PlusOutlined />}
                      onClick={() => addOption(questionIndex)}
                      style={{ width: '100%' }}
                    >
                      {t('survey.addOption', 'הוסף אפשרות')}
                    </Button>
                  </div>
                )}

                {question.questionType === QuestionType.Rating && (
                  <div style={{ color: '#999', fontSize: '12px' }}>
                    {t('survey.ratingInfo', 'הדיירים יבחרו דירוג מ-1 עד 5')}
                  </div>
                )}
              </div>
              
              <Space direction="vertical" style={{ marginLeft: 16 }}>
                <Button
                  type="text"
                  icon={<UpOutlined />}
                  onClick={() => moveQuestion(questionIndex, 'up')}
                  disabled={questionIndex === 0}
                />
                <Button
                  type="text"
                  icon={<DownOutlined />}
                  onClick={() => moveQuestion(questionIndex, 'down')}
                  disabled={questionIndex === questions.length - 1}
                />
                <Button
                  type="text"
                  danger
                  icon={<DeleteOutlined />}
                  onClick={() => removeQuestion(questionIndex)}
                />
              </Space>
            </div>
          </Space>
        </QuestionCard>
      ))}

      <Button
        type="dashed"
        icon={<PlusOutlined />}
        onClick={addQuestion}
        style={{ width: '100%' }}
      >
        {t('survey.addQuestion', 'הוסף שאלה')}
      </Button>
    </div>
  );
};

