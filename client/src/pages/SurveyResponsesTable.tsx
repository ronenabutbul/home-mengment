import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useNavigate, useParams } from 'react-router-dom';
import { Table, Typography, Spin, Button, Card, Space } from 'antd';
import { surveyStore } from '../stores/Surveys/survey.store';
import { userStore } from '../stores/Users/user.store';
import { Layout } from '../components/Layout';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { ArrowLeftOutlined } from '@ant-design/icons';

const { Title } = Typography;

const PageContainer = styled(Card)`
  background: ${props => props.theme.colors.surface};
  border-radius: 15px;
`;

export const SurveyResponsesTable = observer(() => {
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
        surveyStore.loadResponsesTable(id!)
      ]);
    } catch (error: any) {
      console.error('Failed to load responses table:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!userStore.currentUser || !id) {
    return (
      <Layout>
        <PageContainer>
          <Title level={2}>{t('survey.responses', 'תשובות הסקר')}</Title>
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
  const table = surveyStore.responsesTable;

  if (!survey || !table) {
    return (
      <Layout>
        <PageContainer>
          <Title level={2}>{t('survey.responses', 'תשובות הסקר')}</Title>
          <p>{t('survey.notFound', 'הסקר לא נמצא')}</p>
        </PageContainer>
      </Layout>
    );
  }

  // Build table columns
  const columns: any[] = [
    {
      title: t('survey.apartment', 'דירה'),
      dataIndex: 'apartment',
      key: 'apartment',
      fixed: 'left',
      width: 200,
    },
    {
      title: t('survey.ownerName', 'שם דייר/בעל הנכס'),
      dataIndex: 'ownerName',
      key: 'ownerName',
      fixed: 'left',
      width: 150,
    },
    {
      title: t('survey.ownerEmail', 'אימייל'),
      dataIndex: 'ownerEmail',
      key: 'ownerEmail',
      width: 150,
    },
    {
      title: t('survey.ownerPhone', 'טלפון'),
      dataIndex: 'ownerPhone',
      key: 'ownerPhone',
      width: 120,
    },
  ];

  // Add a column for each question
  table.questions.forEach((question: any) => {
    columns.push({
      title: question.text,
      dataIndex: `question_${question.id}`,
      key: `question_${question.id}`,
      width: 200,
      render: (text: string) => text || '-',
    });
  });

  return (
    <Layout>
      <PageContainer>
        <Space direction="vertical" style={{ width: '100%' }} size="large">
          <div>
            <Button
              icon={<ArrowLeftOutlined />}
              onClick={() => navigate(`/committee/surveys/${id}/results`)}
              style={{ marginBottom: 16 }}
            >
              {t('common.back', 'חזור')}
            </Button>
            <Title level={2}>{survey.title} - {t('survey.responses', 'תשובות')}</Title>
          </div>

          <Table
            dataSource={table.data}
            columns={columns}
            rowKey="ownerId"
            scroll={{ x: 'max-content' }}
            pagination={{ pageSize: 20 }}
          />
        </Space>
      </PageContainer>
    </Layout>
  );
});






