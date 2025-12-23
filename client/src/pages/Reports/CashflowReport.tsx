import { Table, Typography, Statistic, Card, Row, Col } from 'antd';
import { useTranslation } from 'react-i18next';
import { ICashflowReport } from '../../stores/Reports/report.interface';
import type { ColumnsType } from 'antd/es/table';
import { ArrowUpOutlined, ArrowDownOutlined, DollarOutlined } from '@ant-design/icons';

const { Title } = Typography;

interface CashflowReportProps {
  data: ICashflowReport;
}

export const CashflowReport = ({ data }: CashflowReportProps) => {
  const { t } = useTranslation();

  if (!data) {
    return <div>{t('reports.noData', 'אין נתונים להצגה')}</div>;
  }

  if (!data.items || !Array.isArray(data.items)) {
    return <div>{t('reports.noData', 'אין נתונים להצגה')}</div>;
  }

  const columns: ColumnsType<any> = [
    {
      title: t('reports.date', 'תאריך'),
      dataIndex: 'date',
      key: 'date',
      render: (date: string) => new Date(date).toLocaleDateString('he-IL'),
    },
    {
      title: t('reports.income', 'הכנסות'),
      dataIndex: 'income',
      key: 'income',
      render: (amount: number) => (
        <Typography.Text style={{ color: '#3f8600' }}>
          {amount.toFixed(2)} ש"ח
        </Typography.Text>
      ),
    },
    {
      title: t('reports.expenses', 'הוצאות'),
      dataIndex: 'expenses',
      key: 'expenses',
      render: (amount: number) => (
        <Typography.Text style={{ color: '#cf1322' }}>
          {amount.toFixed(2)} ש"ח
        </Typography.Text>
      ),
    },
    {
      title: t('reports.dailyBalance', 'יתרה יומית'),
      dataIndex: 'balance',
      key: 'balance',
      render: (amount: number) => (
        <Typography.Text strong style={{ color: amount >= 0 ? '#3f8600' : '#cf1322' }}>
          {amount.toFixed(2)} ש"ח
        </Typography.Text>
      ),
    },
    {
      title: t('reports.cumulativeBalance', 'יתרה מצטברת'),
      dataIndex: 'cumulativeBalance',
      key: 'cumulativeBalance',
      render: (amount: number) => (
        <Typography.Text strong style={{ color: amount >= 0 ? '#3f8600' : '#cf1322' }}>
          {amount.toFixed(2)} ש"ח
        </Typography.Text>
      ),
    },
  ];

  return (
    <div>
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title={t('reports.totalIncome', 'סה"כ הכנסות')}
              value={data.totalIncome}
              precision={2}
              suffix={`ש"ח`}
              prefix={<ArrowUpOutlined />}
              valueStyle={{ color: '#3f8600' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title={t('reports.totalExpenses', 'סה"כ הוצאות')}
              value={data.totalExpenses}
              precision={2}
              suffix={`ש"ח`}
              prefix={<ArrowDownOutlined />}
              valueStyle={{ color: '#cf1322' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title={t('reports.finalBalance', 'יתרה סופית')}
              value={data.finalBalance}
              precision={2}
              suffix={`ש"ח`}
              prefix={<DollarOutlined />}
              valueStyle={{ color: data.finalBalance >= 0 ? '#3f8600' : '#cf1322' }}
            />
          </Card>
        </Col>
      </Row>

      <Table
        columns={columns}
        dataSource={data.items}
        rowKey="date"
        pagination={{ pageSize: 30 }}
      />
    </div>
  );
};

