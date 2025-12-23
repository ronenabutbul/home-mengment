import { useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useNavigate } from 'react-router-dom';
import { Form, Input, Button, Card, Typography, Switch, Alert, App } from 'antd';
import { broadcastMessageStore } from '../stores/BroadcastMessages/broadcast-message.store';
import { userStore } from '../stores/Users/user.store';
import { Layout } from '../components/Layout';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

const { Title } = Typography;
const { TextArea } = Input;

const PageContainer = styled(Card)`
  background: ${props => props.theme.colors.surface};
  border-radius: 15px;
  max-width: 800px;
  margin: 0 auto;
`;

export const CreateBroadcastMessage = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { message: antdMessage } = App.useApp();
  const [form] = Form.useForm();
  const [isUrgent, setIsUrgent] = useState(false);

  const handleSubmit = async (values: any) => {
    try {
      await broadcastMessageStore.createMessage({
        title: values.title,
        content: values.content,
        isUrgent: isUrgent,
      });
      
      antdMessage.success(t('broadcast.created', 'הודעת השידור נוצרה בהצלחה'));
      navigate('/committee/broadcast-messages');
    } catch (error: any) {
      antdMessage.error(error.response?.data?.error || error.message || t('common.error', 'שגיאה ביצירת ההודעה'));
    }
  };

  if (!userStore.currentUser) {
    return (
      <Layout>
        <PageContainer>
          <Title level={2}>{t('broadcast.create', 'יצירת הודעת שידור')}</Title>
        </PageContainer>
      </Layout>
    );
  }

  return (
    <Layout>
      <PageContainer>
        <Title level={2}>{t('broadcast.create', 'יצירת הודעת שידור')}</Title>
        
        <Alert
          message={t('broadcast.info', 'הודעה זו תישלח לכל הדיירים')}
          description={t('broadcast.infoDescription', 'הודעת השידור תוצג לכל הדיירים במערכת ותוכל לראות מי צפה בה')}
          type="info"
          showIcon
          style={{ marginBottom: 24 }}
        />

        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
        >
          <Form.Item
            name="title"
            label={t('broadcast.title', 'כותרת')}
            rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
          >
            <Input placeholder={t('broadcast.titlePlaceholder', 'לדוגמה: מנקה יגיע ביום ראשון')} />
          </Form.Item>

          <Form.Item
            name="content"
            label={t('broadcast.content', 'תוכן')}
            rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
          >
            <TextArea
              rows={6}
              placeholder={t('broadcast.contentPlaceholder', 'הקלד את תוכן ההודעה...')}
            />
          </Form.Item>

          <Form.Item
            label={t('broadcast.urgent', 'דחוף')}
          >
            <Switch
              checked={isUrgent}
              onChange={setIsUrgent}
              checkedChildren={t('common.yes', 'כן')}
              unCheckedChildren={t('common.no', 'לא')}
            />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={broadcastMessageStore.isLoading} block>
              {t('broadcast.send', 'שלח הודעה')}
            </Button>
          </Form.Item>
        </Form>
      </PageContainer>
    </Layout>
  );
});


