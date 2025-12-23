import { Table, Typography, Statistic, Card, Row, Col, Progress } from 'antd';
import { useTranslation } from 'react-i18next';
import { IBuildingReport } from '../../stores/Reports/report.interface';
import type { ColumnsType } from 'antd/es/table';

const { Title } = Typography;

interface BuildingReportProps {
  data: IBuildingReport;
}

export const BuildingReport = ({ data }: BuildingReportProps) => {
  const { t } = useTranslation();

  if (!data) {
    return <div>{t('reports.noData', 'אין נתונים להצגה')}</div>;
  }

  if (!data.buildings || !Array.isArray(data.buildings)) {
    return <div>{t('reports.noData', 'אין נתונים להצגה')}</div>;
  }

  const columns: ColumnsType<any> = [
    {
      title: t('reports.building', 'מבנה'),
      dataIndex: 'buildingName',
      key: 'buildingName',
    },
    {
      title: t('reports.address', 'כתובת'),
      dataIndex: 'address',
      key: 'address',
      render: (addr: string) => addr || '-',
    },
    {
      title: t('reports.apartmentCount', 'מספר דירות'),
      dataIndex: 'apartmentCount',
      key: 'apartmentCount',
      align: 'center' as const,
    },
    {
      title: t('reports.totalIncome', 'סה"כ הכנסות'),
      dataIndex: 'totalIncome',
      key: 'totalIncome',
      render: (amount: number) => `${amount.toFixed(2)} ש"ח`,
    },
    {
      title: t('reports.totalExpected', 'סה"כ צפוי'),
      dataIndex: 'totalExpected',
      key: 'totalExpected',
      render: (amount: number) => `${amount.toFixed(2)} ש"ח`,
    },
    {
      title: t('reports.paymentPercentage', 'אחוז תשלום'),
      dataIndex: 'paymentPercentage',
      key: 'paymentPercentage',
      render: (percentage: number) => (
        <Progress 
          percent={Math.min(100, Math.max(0, percentage))} 
          status={percentage >= 90 ? 'success' : percentage >= 70 ? 'normal' : 'exception'}
          format={(percent) => `${percent?.toFixed(1)}%`}
        />
      ),
    },
    {
      title: t('reports.totalMissing', 'חוב'),
      dataIndex: 'totalMissing',
      key: 'totalMissing',
      render: (amount: number) => (
        <Typography.Text strong style={{ color: amount > 0 ? '#cf1322' : '#3f8600' }}>
          {amount.toFixed(2)} ש"ח
        </Typography.Text>
      ),
    },
  ];

  const monthNames = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 
                     'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];

  return (
    <div>
      {data.month && data.year && (
        <Title level={4} style={{ marginBottom: 24 }}>
          {t('reports.period', 'תקופה')}: {monthNames[data.month - 1]} {data.year}
        </Title>
      )}
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title={t('reports.totalIncome', 'סה"כ הכנסות')}
              value={data.totalIncome}
              precision={2}
              suffix={`ש"ח`}
              valueStyle={{ color: '#3f8600' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title={t('reports.totalExpected', 'סה"כ צפוי')}
              value={data.totalExpected}
              precision={2}
              suffix={`ש"ח`}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title={t('reports.overallPaymentPercentage', 'אחוז תשלום כללי')}
              value={data.overallPaymentPercentage}
              precision={2}
              suffix="%"
              valueStyle={{ 
                color: data.overallPaymentPercentage >= 90 ? '#3f8600' : 
                       data.overallPaymentPercentage >= 70 ? '#faad14' : '#cf1322' 
              }}
            />
          </Card>
        </Col>
      </Row>

      <Table
        columns={columns}
        dataSource={data.buildings}
        rowKey="buildingId"
        pagination={{ pageSize: 20 }}
      />
    </div>
  );
};

