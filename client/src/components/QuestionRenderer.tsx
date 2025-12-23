import { Form, Radio, Checkbox, Input, Rate, Switch } from 'antd';
import { QuestionType, ISurveyQuestion } from '../stores/Surveys/survey.interface';
import { useTranslation } from 'react-i18next';

interface QuestionRendererProps {
  question: ISurveyQuestion;
  value?: any;
  onChange?: (value: any) => void;
  disabled?: boolean;
}

export const QuestionRenderer = ({ question, value, onChange, disabled }: QuestionRendererProps) => {
  const { t } = useTranslation();

  const handleChange = (newValue: any) => {
    if (onChange) {
      onChange(newValue);
    }
  };

  switch (question.questionType) {
    case QuestionType.SingleChoice:
      // value can be either the optionId directly or { optionId: 'xxx' }
      const singleChoiceValue = typeof value === 'object' && value !== null ? value.optionId : value;
      return (
        <Radio.Group
          value={singleChoiceValue}
          onChange={(e) => handleChange({ optionId: e.target.value })}
          disabled={disabled}
        >
          {question.options?.map((option) => (
            <Radio key={option.id} value={option.id}>
              {option.optionText}
            </Radio>
          ))}
        </Radio.Group>
      );

    case QuestionType.MultipleChoice:
      // value can be either array of optionIds or { optionIds: [...] }
      const multipleChoiceValue = Array.isArray(value) ? value : (value?.optionIds || []);
      return (
        <Checkbox.Group
          value={multipleChoiceValue}
          onChange={(checkedValues) => handleChange({ optionIds: checkedValues })}
          disabled={disabled}
        >
          {question.options?.map((option) => (
            <Checkbox key={option.id} value={option.id}>
              {option.optionText}
            </Checkbox>
          ))}
        </Checkbox.Group>
      );

    case QuestionType.Text:
      // value can be either string or { text: 'xxx' }
      const textValue = typeof value === 'string' ? value : (value?.text || '');
      return (
        <Input.TextArea
          value={textValue}
          onChange={(e) => handleChange({ text: e.target.value })}
          rows={4}
          disabled={disabled}
          placeholder={t('survey.enterText', 'הקלד תשובה...')}
        />
      );

    case QuestionType.Rating:
      // value can be either number or { rating: 5 }
      const ratingValue = typeof value === 'number' ? value : (value?.rating || 0);
      return (
        <Rate
          value={ratingValue}
          onChange={(rating) => handleChange({ rating })}
          disabled={disabled}
        />
      );

    case QuestionType.YesNo:
      // value can be either boolean, 'yes'/'no', or { answer: 'yes'/'no' }
      let yesNoChecked = false;
      if (typeof value === 'boolean') {
        yesNoChecked = value;
      } else if (typeof value === 'string') {
        yesNoChecked = value === 'yes';
      } else if (value && typeof value === 'object') {
        yesNoChecked = value.answer === 'yes';
      }
      console.log('[QuestionRenderer] YesNo question - value:', value, 'checked:', yesNoChecked);
      return (
        <Switch
          checked={yesNoChecked}
          onChange={(checked) => handleChange({ answer: checked ? 'yes' : 'no' })}
          checkedChildren={t('common.yes', 'כן')}
          unCheckedChildren={t('common.no', 'לא')}
          disabled={disabled}
        />
      );

    default:
      return null;
  }
};


