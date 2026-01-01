import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useNavigate } from 'react-router-dom';
import { Table, Typography, Spin, Card, Tag, Button, Space, Badge } from 'antd';
import { surveyStore } from '../stores/Surveys/survey.store';
import { userStore } from '../stores/Users/user.store';
import { Layout } from '../components/Layout';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { EyeOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { SurveyStatus } from '../stores/Surveys/survey.interface';

const { Title } = Typography;

const PageContainer = styled(Card)`
  background: ${props => props.theme.colors.surface};
  border-radius: 15px;
`;

export const MySurveys = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<'all' | 'new' | 'responded' | 'closed'>('all');

  useEffect(() => {
    const loadData = async () => {
      if (userStore.currentUser?.ownerId) {
        await surveyStore.loadOwnerSurveys();
      } else if (userStore.currentUser && !userStore.currentUser.ownerId) {
        await userStore.fetchCurrentUser();
        if (userStore.currentUser?.ownerId) {
          await surveyStore.loadOwnerSurveys();
        }
      }
    };
    
    loadData();
  }, [userStore.currentUser?.ownerId]);

  const filteredSurveys = filter === 'all'
    ? surveyStore.ownerSurveys
    : filter === 'new'
    ? surveyStore.ownerSurveys.filter(s => !s.hasResponded && s.status === SurveyStatus.Published)
    : filter === 'responded'
    ? surveyStore.ownerSurveys.filter(s => s.hasResponded)
    : surveyStore.ownerSurveys.filter(s => s.status === SurveyStatus.Closed);

  const columns = [
    {
      title: t('survey.title', 'כותרת'),
      dataIndex: 'title',
      key: 'title',
      render: (text: string, record: any) => (
        <Space>
          {!record.hasResponded && record.status === SurveyStatus.Published && (
            <Badge dot color="red" />
          )}
          <span>{text}</span>
        </Space>
      ),
    },
    {
      title: t('survey.type', 'סוג'),
      dataIndex: 'type',
      key: 'type',
      render: (type: string) => (
        <Tag>{type === 'survey' ? t('survey.survey', 'סקר') : t('survey.vote', 'הצבעה')}</Tag>
      ),
    },
    {
      title: t('survey.status', 'סטטוס'),
      dataIndex: 'status',
      key: 'status',
      render: (status: SurveyStatus, record: any) => {
        if (record.hasResponded) {
          return <Tag color="green">{t('survey.responded', 'נענה')}</Tag>;
        }
        if (status === SurveyStatus.Published) {
          return <Tag color="blue">{t('survey.pending', 'ממתין לתשובה')}</Tag>;
        }
        if (status === SurveyStatus.Closed) {
          return <Tag color="default">{t('survey.closed', 'נסגר')}</Tag>;
        }
        return <Tag>{status}</Tag>;
      },
    },
    {
      title: t('survey.deadline', 'תאריך יעד'),
      dataIndex: 'deadline',
      key: 'deadline',
      render: (deadline: Date | string | undefined) => {
        if (!deadline) return '-';
        const d = typeof deadline === 'string' ? new Date(deadline) : deadline;
        return d.toLocaleDateString('he-IL');
      },
    },
    {
      title: t('common.actions', 'פעולות'),
      key: 'actions',
      render: (_: any, record: any) => (
        <Space>
          {!record.hasResponded && record.status === SurveyStatus.Published && (
            <Button
              type="primary"
              onClick={() => navigate(`/my-surveys/${record.id}`)}
            >
              {t('survey.respond', 'ענה')}
            </Button>
          )}
          {record.hasResponded && (
            <Button
              icon={<CheckCircleOutlined />}
              onClick={() => navigate(`/my-surveys/${record.id}`)}
            >
              {t('survey.viewResponse', 'צפה בתשובה')}
            </Button>
          )}
          {record.status === SurveyStatus.Closed && (
            <Button
              icon={<EyeOutlined />}
              onClick={() => navigate(`/my-surveys/${record.id}/results`)}
            >
              {t('survey.viewResults', 'צפה בתוצאות')}
            </Button>
          )}
        </Space>
      ),
    },
  ];

  if (!userStore.currentUser) {
    return (
      <Layout>
        <PageContainer>
          <Title level={2}>{t('survey.mySurveys', 'הסקרים שלי')}</Title>
        </PageContainer>
      </Layout>
    );
  }

  return (
    <Layout>
      <PageContainer>
        <Title level={2} style={{ marginBottom: 20 }}>{t('survey.mySurveys', 'הסקרים שלי')}</Title>

        <Space style={{ marginBottom: 16 }}>
          <Button
            type={filter === 'all' ? 'primary' : 'default'}
            onClick={() => setFilter('all')}
          >
            {t('common.all', 'הכל')}
          </Button>
          <Button
            type={filter === 'new' ? 'primary' : 'default'}
            onClick={() => setFilter('new')}
          >
            <Badge dot color="red">
              {t('survey.new', 'חדשים')}
            </Badge>
          </Button>
          <Button
            type={filter === 'responded' ? 'primary' : 'default'}
            onClick={() => setFilter('responded')}
          >
            {t('survey.responded', 'נענו')}
          </Button>
          <Button
            type={filter === 'closed' ? 'primary' : 'default'}
            onClick={() => setFilter('closed')}
          >
            {t('survey.closed', 'נסגרו')}
          </Button>
        </Space>

        {surveyStore.isLoading ? (
          <Spin />
        ) : (
          <Table
            dataSource={filteredSurveys}
            columns={columns}
            rowKey="id"
            pagination={{ pageSize: 10 }}
          />
        )}
      </PageContainer>
    </Layout>
  );
});







