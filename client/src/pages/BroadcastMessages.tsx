import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useNavigate } from 'react-router-dom';
import { Table, Typography, Spin, Card, Tag, Button, Space, Modal, List, Avatar, message } from 'antd';
import { broadcastMessageStore } from '../stores/BroadcastMessages/broadcast-message.store';
import { userStore } from '../stores/Users/user.store';
import { Layout } from '../components/Layout';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { PlusOutlined, EyeOutlined } from '@ant-design/icons';

const { Title } = Typography;

const PageContainer = styled(Card)`
  background: ${props => props.theme.colors.surface};
  border-radius: 15px;
`;

export const BroadcastMessages = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [viewersModalVisible, setViewersModalVisible] = useState(false);
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null);
  const [viewers, setViewers] = useState<any[]>([]);
  const [loadingViewers, setLoadingViewers] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      if (userStore.currentUser?.committeeId) {
        await broadcastMessageStore.loadMessages();
      } else if (userStore.currentUser && !userStore.currentUser.committeeId) {
        await userStore.fetchCurrentUser();
        if (userStore.currentUser?.committeeId) {
          await broadcastMessageStore.loadMessages();
        }
      }
    };
    
    loadData();
  }, [userStore.currentUser?.committeeId]);

  const handleViewViewers = async (id: string) => {
    setSelectedMessageId(id);
    setViewersModalVisible(true);
    setLoadingViewers(true);
    try {
      const viewersData = await broadcastMessageStore.getViewers(id);
      setViewers(viewersData);
    } catch (error: any) {
      message.error(error.response?.data?.error || error.message || 'שגיאה בטעינת הצופים');
    } finally {
      setLoadingViewers(false);
    }
  };

  const columns = [
    {
      title: t('broadcast.title', 'כותרת'),
      dataIndex: 'title',
      key: 'title',
    },
    {
      title: t('broadcast.date', 'תאריך'),
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: Date | string | undefined) => {
        if (!date) return '-';
        const d = typeof date === 'string' ? new Date(date) : date;
        if (isNaN(d.getTime())) return '-';
        return d.toLocaleString('he-IL');
      },
    },
    {
      title: t('broadcast.urgent', 'דחוף'),
      dataIndex: 'isUrgent',
      key: 'isUrgent',
      render: (urgent: boolean) => (
        urgent ? <Tag color="red">{t('common.yes', 'כן')}</Tag> : <Tag>{t('common.no', 'לא')}</Tag>
      ),
    },
    {
      title: t('broadcast.viewers', 'צפיות'),
      dataIndex: 'viewersCount',
      key: 'viewersCount',
      render: (count: number) => count || 0,
    },
    {
      title: t('common.actions', 'פעולות'),
      key: 'actions',
      render: (_: any, record: any) => (
        <Button
          type="link"
          icon={<EyeOutlined />}
          onClick={() => handleViewViewers(record.id)}
        >
          {t('broadcast.viewViewers', 'צפה במי שצפה')}
        </Button>
      ),
    },
  ];

  if (!userStore.currentUser) {
    return (
      <Layout>
        <PageContainer>
          <Title level={2}>{t('broadcast.messages', 'הודעות שידור')}</Title>
        </PageContainer>
      </Layout>
    );
  }

  return (
    <Layout>
      <PageContainer>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <Title level={2} style={{ margin: 0 }}>{t('broadcast.messages', 'הודעות שידור')}</Title>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => navigate('/committee/create-broadcast')}
          >
            {t('broadcast.create', 'יצירת הודעת שידור')}
          </Button>
        </div>

        {broadcastMessageStore.isLoading ? (
          <Spin />
        ) : (
          <Table
            dataSource={broadcastMessageStore.messages}
            columns={columns}
            rowKey="id"
            pagination={{ pageSize: 10 }}
          />
        )}

        <Modal
          title={t('broadcast.viewers', 'מי צפה בהודעה')}
          open={viewersModalVisible}
          onCancel={() => {
            setViewersModalVisible(false);
            setViewers([]);
          }}
          footer={null}
          width={600}
        >
          {loadingViewers ? (
            <Spin />
          ) : viewers.length === 0 ? (
            <p>{t('broadcast.noViewers', 'אין צופים עדיין')}</p>
          ) : (
            <List
              dataSource={viewers}
              renderItem={(viewer: any) => (
                <List.Item>
                  <List.Item.Meta
                    avatar={<Avatar>{viewer.name?.[0] || '?'}</Avatar>}
                    title={viewer.name}
                    description={
                      <div>
                        <div>{viewer.building_name} - {viewer.apartment_number}</div>
                        {viewer.email && <div>{viewer.email}</div>}
                        {viewer.phone && <div>{viewer.phone}</div>}
                      </div>
                    }
                  />
                </List.Item>
              )}
            />
          )}
        </Modal>
      </PageContainer>
    </Layout>
  );
});

