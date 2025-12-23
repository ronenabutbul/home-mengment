import { Card, Descriptions, Table, Typography, Statistic, Row, Col } from 'antd';
import { useTranslation } from 'react-i18next';
import { IOwnerReport } from '../../stores/Reports/report.interface';
import type { ColumnsType } from 'antd/es/table';
import { UserOutlined, DollarOutlined } from '@ant-design/icons';

const { Title } = Typography;

interface OwnerReportProps {
  data: IOwnerReport;
}

export const OwnerReport = ({ data }: OwnerReportProps) => {
  const { t } = useTranslation();

  if (!data) {
    return <div>{t('reports.noData', 'אין נתונים להצגה')}</div>;
  }

  if (!data.owner) {
    return <div>{t('reports.noData', 'אין נתונים להצגה')}</div>;
  }

  const monthNames = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 
                     'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];

  const paymentColumns: ColumnsType<any> = [
    {
      title: t('reports.building', 'מבנה'),
      dataIndex: 'buildingName',
      key: 'buildingName',
    },
    {
      title: t('reports.apartment', 'דירה'),
      dataIndex: 'apartmentNumber',
      key: 'apartmentNumber',
    },
    {
      title: t('reports.month', 'חודש'),
      key: 'month',
      render: (_: any, record: any) => `${monthNames[record.month - 1]} ${record.year}`,
    },
    {
      title: t('reports.status', 'סטטוס'),
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => {
        if (status === 'paid') return <span style={{ color: '#3f8600' }}>שולם</span>;
        if (status === 'unpaid') return <span style={{ color: '#cf1322' }}>לא שולם</span>;
        return <span style={{ color: '#faad14' }}>חלקי</span>;
      },
    },
    {
      title: t('reports.amount', 'סכום'),
      dataIndex: 'amount',
      key: 'amount',
      render: (amount: number) => `${amount.toFixed(2)} ש"ח`,
    },
    {
      title: t('reports.paidAt', 'תאריך תשלום'),
      dataIndex: 'paidAt',
      key: 'paidAt',
      render: (date: string) => date ? new Date(date).toLocaleDateString('he-IL') : '-',
    },
  ];

  // Flatten payments for table
  const paymentData: any[] = [];
  if (data.apartments && Array.isArray(data.apartments)) {
    data.apartments.forEach(apt => {
      if (apt.payments && Array.isArray(apt.payments)) {
        apt.payments.forEach(payment => {
          paymentData.push({
            key: `${apt.apartmentId}-${payment.year}-${payment.month}`,
            buildingName: apt.buildingName,
            apartmentNumber: apt.apartmentNumber,
            ...payment
          });
        });
      }
    });
  }

  return (
    <div>
      <Card style={{ marginBottom: 24 }}>
        <Descriptions title={t('reports.ownerInfo', 'פרטי בעל דירה')} bordered column={2}>
          <Descriptions.Item label={t('reports.name', 'שם')}>
            {data.owner.name}
          </Descriptions.Item>
          <Descriptions.Item label={t('reports.idNumber', 'ת.ז.')}>
            {data.owner.idNumber || '-'}
          </Descriptions.Item>
          <Descriptions.Item label={t('reports.phone', 'טלפון')}>
            {data.owner.phone || '-'}
          </Descriptions.Item>
          <Descriptions.Item label={t('reports.email', 'אימייל')}>
            {data.owner.email || '-'}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12}>
          <Card>
            <Statistic
              title={t('reports.totalPaid', 'סה"כ שולם')}
              value={data.totalPaid}
              precision={2}
              suffix={`ש"ח`}
              prefix={<DollarOutlined />}
              valueStyle={{ color: '#3f8600' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12}>
          <Card>
            <Statistic
              title={t('reports.totalMissing', 'סה"כ חוב')}
              value={data.totalMissing}
              precision={2}
              suffix={`ש"ח`}
              prefix={<DollarOutlined />}
              valueStyle={{ color: '#cf1322' }}
            />
          </Card>
        </Col>
      </Row>

      <Title level={4} style={{ marginBottom: 16 }}>
        {t('reports.payments', 'תשלומים')}
      </Title>

      <Table
        columns={paymentColumns}
        dataSource={paymentData}
        pagination={{ pageSize: 20 }}
      />
    </div>
  );
};

