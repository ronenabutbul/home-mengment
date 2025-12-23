import { Card, Row, Col, Statistic, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { ISummaryReport } from '../../stores/Reports/report.interface';
import { DollarOutlined, ArrowUpOutlined, ArrowDownOutlined, FileTextOutlined, ShoppingOutlined } from '@ant-design/icons';

const { Title } = Typography;

interface SummaryReportProps {
  data: ISummaryReport;
}

export const SummaryReport = ({ data }: SummaryReportProps) => {
  const { t } = useTranslation();

  if (!data) {
    return <div>{t('reports.noData', 'אין נתונים להצגה')}</div>;
  }

  return (
    <div>
      {data.period && (
        <Title level={4} style={{ marginBottom: 24 }}>
          {t('reports.period', 'תקופה')}: {new Date(data.period.startDate).toLocaleDateString('he-IL')} - {new Date(data.period.endDate).toLocaleDateString('he-IL')}
        </Title>
      )}

      <Row gutter={16}>
        <Col xs={24} sm={12} lg={6}>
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
        <Col xs={24} sm={12} lg={6}>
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
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title={t('reports.balance', 'יתרה')}
              value={data.balance}
              precision={2}
              suffix={`ש"ח`}
              prefix={<DollarOutlined />}
              valueStyle={{ color: data.balance >= 0 ? '#3f8600' : '#cf1322' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title={t('reports.receiptCount', 'מספר קבלות')}
              value={data.receiptCount}
              prefix={<FileTextOutlined />}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={16} style={{ marginTop: 16 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title={t('reports.expenseCount', 'מספר הוצאות')}
              value={data.expenseCount}
              prefix={<ShoppingOutlined />}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

