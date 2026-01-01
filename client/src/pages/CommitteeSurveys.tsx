import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useNavigate } from 'react-router-dom';
import { Table, Typography, Spin, Card, Tag, Button, Space, message, Popconfirm } from 'antd';
import { surveyStore } from '../stores/Surveys/survey.store';
import { userStore } from '../stores/Users/user.store';
import { Layout } from '../components/Layout';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { PlusOutlined, EditOutlined, DeleteOutlined, EyeOutlined, CheckCircleOutlined, CloseCircleOutlined, PlayCircleOutlined } from '@ant-design/icons';
import { SurveyStatus } from '../stores/Surveys/survey.interface';

const { Title } = Typography;

const PageContainer = styled(Card)`
  background: ${props => props.theme.colors.surface};
  border-radius: 15px;
`;

export const CommitteeSurveys = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [filterStatus, setFilterStatus] = useState<SurveyStatus | 'all'>('all');

  useEffect(() => {
    const loadData = async () => {
      if (userStore.currentUser?.committeeId) {
        await surveyStore.loadSurveys();
      } else if (userStore.currentUser && !userStore.currentUser.committeeId) {
        await userStore.fetchCurrentUser();
        if (userStore.currentUser?.committeeId) {
          await surveyStore.loadSurveys();
        }
      }
    };
    
    loadData();
  }, [userStore.currentUser?.committeeId]);

  const handleDelete = async (id: string) => {
    try {
      await surveyStore.deleteSurvey(id);
      message.success(t('common.deleted', 'נמחק בהצלחה'));
    } catch (error: any) {
      message.error(error.response?.data?.error || error.message || t('common.error', 'שגיאה'));
    }
  };

  const handlePublish = async (id: string) => {
    try {
      await surveyStore.publishSurvey(id);
      message.success(t('survey.published', 'הסקר פורסם בהצלחה'));
    } catch (error: any) {
      message.error(error.response?.data?.error || error.message || t('common.error', 'שגיאה'));
    }
  };

  const handleClose = async (id: string) => {
    try {
      await surveyStore.closeSurvey(id);
      message.success(t('survey.closed', 'הסקר נסגר בהצלחה'));
    } catch (error: any) {
      message.error(error.response?.data?.error || error.message || t('common.error', 'שגיאה'));
    }
  };

  const getStatusTag = (status: SurveyStatus) => {
    switch (status) {
      case SurveyStatus.Draft:
        return <Tag color="default">{t('survey.draft', 'טיוטה')}</Tag>;
      case SurveyStatus.Published:
        return <Tag color="blue">{t('survey.published', 'פורסם')}</Tag>;
      case SurveyStatus.Closed:
        return <Tag color="green">{t('survey.closed', 'נסגר')}</Tag>;
      default:
        return <Tag>{status}</Tag>;
    }
  };

  const filteredSurveys = filterStatus === 'all' 
    ? surveyStore.surveys 
    : surveyStore.surveys.filter(s => s.status === filterStatus);

  const columns = [
    {
      title: t('survey.title', 'כותרת'),
      dataIndex: 'title',
      key: 'title',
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
      render: (status: SurveyStatus) => getStatusTag(status),
    },
    {
      title: t('survey.participants', 'משתתפים'),
      dataIndex: 'participantsCount',
      key: 'participantsCount',
      render: (count: number) => count || 0,
    },
    {
      title: t('survey.responses', 'תגובות'),
      dataIndex: 'responsesCount',
      key: 'responsesCount',
      render: (count: number) => count || 0,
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
          {record.status === SurveyStatus.Draft && (
            <>
              <Button
                type="link"
                icon={<EditOutlined />}
                onClick={() => navigate(`/committee/surveys/${record.id}/edit`)}
              >
                {t('common.edit', 'ערוך')}
              </Button>
              <Button
                type="link"
                icon={<PlayCircleOutlined />}
                onClick={() => handlePublish(record.id)}
              >
                {t('survey.publish', 'פרסם')}
              </Button>
              <Popconfirm
                title={t('common.confirmDelete', 'האם אתה בטוח שברצונך למחוק?')}
                onConfirm={() => handleDelete(record.id)}
                okText={t('common.yes', 'כן')}
                cancelText={t('common.no', 'לא')}
              >
                <Button
                  type="link"
                  danger
                  icon={<DeleteOutlined />}
                >
                  {t('common.delete', 'מחק')}
                </Button>
              </Popconfirm>
            </>
          )}
          {record.status === SurveyStatus.Published && (
            <Button
              type="link"
              icon={<CloseCircleOutlined />}
              onClick={() => handleClose(record.id)}
            >
              {t('survey.close', 'סגור')}
            </Button>
          )}
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => navigate(`/committee/surveys/${record.id}/results`)}
          >
            {t('survey.results', 'תוצאות')}
          </Button>
        </Space>
      ),
    },
  ];

  if (!userStore.currentUser) {
    return (
      <Layout>
        <PageContainer>
          <Title level={2}>{t('survey.surveys', 'סקרים והצבעות')}</Title>
        </PageContainer>
      </Layout>
    );
  }

  return (
    <Layout>
      <PageContainer>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <Title level={2} style={{ margin: 0 }}>{t('survey.surveys', 'סקרים והצבעות')}</Title>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => navigate('/committee/surveys/create')}
          >
            {t('survey.create', 'יצירת סקר חדש')}
          </Button>
        </div>

        <Space style={{ marginBottom: 16 }}>
          <Button
            type={filterStatus === 'all' ? 'primary' : 'default'}
            onClick={() => setFilterStatus('all')}
          >
            {t('common.all', 'הכל')}
          </Button>
          <Button
            type={filterStatus === SurveyStatus.Draft ? 'primary' : 'default'}
            onClick={() => setFilterStatus(SurveyStatus.Draft)}
          >
            {t('survey.draft', 'טיוטות')}
          </Button>
          <Button
            type={filterStatus === SurveyStatus.Published ? 'primary' : 'default'}
            onClick={() => setFilterStatus(SurveyStatus.Published)}
          >
            {t('survey.published', 'פורסמו')}
          </Button>
          <Button
            type={filterStatus === SurveyStatus.Closed ? 'primary' : 'default'}
            onClick={() => setFilterStatus(SurveyStatus.Closed)}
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







