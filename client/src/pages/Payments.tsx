import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { Table, Input, Card, Typography, Space, Spin, Tag } from 'antd';
import { paymentStore } from '../stores/Payments/payment.store';
import { Layout } from '../components/Layout';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

const { Title } = Typography;

const PageContainer = styled(Card)`
  background: ${props => props.theme.colors.surface};
  border-radius: 15px;
`;

const getStatusColor = (status: string) => {
  switch (status) {
    case 'completed':
      return 'success';
    case 'pending':
      return 'warning';
    case 'failed':
      return 'error';
    default:
      return 'default';
  }
};

export const Payments = observer(() => {
  const { t } = useTranslation();
  const [apartmentId, setApartmentId] = useState<string>('');

  useEffect(() => {
    paymentStore.loadPayments(apartmentId || undefined);
  }, [apartmentId]);

  const columns = [
    {
      title: t('payments.amount'),
      dataIndex: 'amount',
      key: 'amount',
      render: (amount: number) => `${amount} ש"ח`,
    },
    {
      title: t('payments.date'),
      dataIndex: 'date',
      key: 'date',
      render: (date: Date) => new Date(date).toLocaleDateString('he-IL'),
    },
    {
      title: t('payments.status'),
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={getStatusColor(status)}>
          {t(`payments.${status}`)}
        </Tag>
      ),
    },
    {
      title: t('payments.method'),
      dataIndex: 'method',
      key: 'method',
      render: (method: string) => method || '-',
    },
  ];

  return (
    <Layout>
      <PageContainer>
        <Title level={2}>{t('payments.title')}</Title>
        
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <Input
            placeholder={t('payments.filterByApartment')}
            value={apartmentId}
            onChange={(e) => setApartmentId(e.target.value)}
            style={{ maxWidth: 300 }}
          />

          {paymentStore.isLoading ? (
            <Spin size="large" />
          ) : paymentStore.error ? (
            <div style={{ color: 'red' }}>{paymentStore.error}</div>
          ) : (
            <Table
              columns={columns}
              dataSource={paymentStore.payments}
              rowKey="id"
              pagination={{ pageSize: 10 }}
            />
          )}
        </Space>
      </PageContainer>
    </Layout>
  );
});
