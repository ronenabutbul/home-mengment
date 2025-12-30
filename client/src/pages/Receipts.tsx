import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { Table, Input, Card, Typography, Space, Spin, Tag, Button, message } from 'antd';
import { FileTextOutlined, PlusOutlined, DownloadOutlined } from '@ant-design/icons';
import { receiptStore } from '../stores/Receipts/receipt.store';
import { Layout } from '../components/Layout';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { CreateReceiptModal } from '../components/CreateReceiptModal';
import axios from 'axios';

const { Title } = Typography;

const PageContainer = styled(Card)`
  background: ${props => props.theme.colors.surface};
  border-radius: 15px;
`;

export const Receipts = observer(() => {
  const { t } = useTranslation();
  const [apartmentId, setApartmentId] = useState<string>('');
  const [receiptModalVisible, setReceiptModalVisible] = useState(false);

  useEffect(() => {
    receiptStore.loadReceipts(apartmentId || undefined);
  }, [apartmentId]);

  const columns = [
    {
      title: t('receipts.number', 'מספר קבלה'),
      dataIndex: 'number',
      key: 'number',
      sorter: (a: any, b: any) => a.number - b.number,
    },
    {
      title: t('wizard.apartments', 'דירה'),
      key: 'apartment',
      render: (_: any, record: any) => {
        if (record.apartment) {
          const buildingName = record.apartment.building?.name || '';
          const apartmentNumber = record.apartment.number || '';
          if (buildingName && apartmentNumber) {
            return `${buildingName} - ${apartmentNumber}`;
          }
          if (apartmentNumber) {
            return apartmentNumber;
          }
        }
        // Fallback to flat fields if apartment object not available
        if (record.buildingName && record.apartmentNumber) {
          return `${record.buildingName} - ${record.apartmentNumber}`;
        }
        if (record.apartmentNumber) {
          return record.apartmentNumber;
        }
        return '-';
      },
    },
    {
      title: t('owner.name', 'דייר'),
      key: 'owner',
      render: (_: any, record: any) => {
        if (record.apartment?.owner) {
          return record.apartment.owner.name;
        }
        if (record.payerName) {
          return record.payerName;
        }
        // Fallback to flat field if owner object not available
        if (record.ownerName) {
          return record.ownerName;
        }
        return '-';
      },
    },
    {
      title: t('receipts.amount', 'סכום'),
      dataIndex: 'amount',
      key: 'amount',
      render: (amount: number) => `${amount.toFixed(2)} ש"ח`,
      sorter: (a: any, b: any) => a.amount - b.amount,
    },
    {
      title: t('receipts.date', 'תאריך'),
      dataIndex: 'date',
      key: 'date',
      render: (date: Date | string) => {
        const dateObj = typeof date === 'string' ? new Date(date) : date;
        return dateObj.toLocaleDateString('he-IL');
      },
      sorter: (a: any, b: any) => {
        const dateA = typeof a.date === 'string' ? new Date(a.date) : a.date;
        const dateB = typeof b.date === 'string' ? new Date(b.date) : b.date;
        return dateA.getTime() - dateB.getTime();
      },
    },
    {
      title: t('common.actions', 'פעולות'),
      key: 'actions',
      render: (_: any, record: any) => (
        <Space>
          {record.pdfPath && (
            <Button
              type="link"
              icon={<DownloadOutlined />}
              onClick={async () => {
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
                }
              }}
            >
              {t('receipts.downloadPDF', 'הורד PDF')}
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <Layout>
      <PageContainer>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <Title level={2} style={{ margin: 0 }}>{t('receipts.title', 'ניהול קבלות')}</Title>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setReceiptModalVisible(true)}
          >
            {t('common.add', 'הוסף קבלה')}
          </Button>
        </div>
        
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <Input
            placeholder={t('receipts.filterByApartment', 'סינון לפי דירה')}
            value={apartmentId}
            onChange={(e) => setApartmentId(e.target.value)}
            style={{ maxWidth: 300 }}
          />

          {receiptStore.isLoading ? (
            <Spin size="large" />
          ) : receiptStore.error ? (
            <div style={{ color: 'red' }}>{receiptStore.error}</div>
          ) : (
            <Table
              columns={columns}
              dataSource={receiptStore.receipts}
              rowKey="id"
              pagination={{ pageSize: 10 }}
            />
          )}
        </Space>

        <CreateReceiptModal
          visible={receiptModalVisible}
          onCancel={() => setReceiptModalVisible(false)}
          onSuccess={() => {
            setReceiptModalVisible(false);
            receiptStore.loadReceipts(apartmentId || undefined);
          }}
        />
      </PageContainer>
    </Layout>
  );
});
