import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { Table, Typography, Spin, Card, Button, message } from 'antd';
import { FileTextOutlined, LoadingOutlined } from '@ant-design/icons';
import { receiptStore } from '../stores/Receipts/receipt.store';
import { userStore } from '../stores/Users/user.store';
import { Layout } from '../components/Layout';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import axios from 'axios';

const { Title } = Typography;

const PageContainer = styled(Card)`
  background: ${props => props.theme.colors.surface};
  border-radius: 15px;
`;

export const ReceiptHistory = observer(() => {
  const { t } = useTranslation();
  const ownerId = userStore.currentUser?.ownerId;
  const [downloadingReceiptId, setDownloadingReceiptId] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      if (userStore.currentUser?.ownerId) {
        await receiptStore.loadReceipts();
      } else if (userStore.currentUser && !userStore.currentUser.ownerId) {
        await userStore.fetchCurrentUser();
        if (userStore.currentUser?.ownerId) {
          await receiptStore.loadReceipts();
        }
      }
    };
    
    loadData();
  }, [userStore.currentUser?.ownerId, userStore.currentUser]);

  if (!userStore.currentUser) {
    return (
      <Layout>
        <PageContainer>
          <Title level={2}>{t('ownerPortal.receiptHistory', 'היסטוריית קבלות')}</Title>
        </PageContainer>
      </Layout>
    );
  }

  const receiptColumns = [
    {
      title: t('receipts.number', 'מספר'),
      dataIndex: 'number',
      key: 'number',
    },
    {
      title: t('receipts.amount', 'סכום'),
      dataIndex: 'amount',
      key: 'amount',
      render: (amount: number) => `${amount.toFixed(2)} ש"ח`,
    },
    {
      title: t('receipts.date', 'תאריך'),
      dataIndex: 'date',
      key: 'date',
      render: (date: Date) => new Date(date).toLocaleDateString('he-IL'),
    },
    {
      title: t('common.actions', 'פעולות'),
      key: 'actions',
      render: (_: any, record: any) => (
        record.pdfPath && (
          <Button
            type="link"
            icon={downloadingReceiptId === record.id ? <LoadingOutlined /> : <FileTextOutlined />}
            loading={downloadingReceiptId === record.id}
            disabled={downloadingReceiptId === record.id}
            onClick={async () => {
              setDownloadingReceiptId(record.id);
              try {
                const response = await axios.get(`/api/receipts/pdf/${record.id}`, {
                  responseType: 'blob'
                });
                
                const blob = new Blob([response.data], { type: 'application/pdf' });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `receipt_${record.number}.pdf`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
              } catch (error: any) {
                console.error('Download error:', error);
                message.error(error.response?.data?.error || error.message || 'שגיאה בהורדת הקובץ');
              } finally {
                setDownloadingReceiptId(null);
              }
            }}
          >
            {t('receipts.downloadPDF', 'הורד PDF')}
          </Button>
        )
      ),
    },
  ];

  return (
    <Layout>
      <PageContainer>
        <Title level={2}>{t('ownerPortal.receiptHistory', 'היסטוריית קבלות')}</Title>

        {receiptStore.isLoading ? (
          <Spin />
        ) : receiptStore.receipts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px' }}>
            <p>{t('ownerPortal.noReceipts', 'אין קבלות')}</p>
          </div>
        ) : (
          <Table
            columns={receiptColumns}
            dataSource={receiptStore.receipts}
            rowKey="id"
            pagination={{ pageSize: 20 }}
            scroll={{ x: 'max-content' }}
          />
        )}
      </PageContainer>
    </Layout>
  );
});


