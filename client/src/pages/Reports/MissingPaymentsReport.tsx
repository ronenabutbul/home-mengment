import { Table, Typography, Statistic, Card, Tag } from 'antd';
import { useTranslation } from 'react-i18next';
import { IMissingPaymentsReport } from '../../stores/Reports/report.interface';
import type { ColumnsType } from 'antd/es/table';

const { Title } = Typography;

interface MissingPaymentsReportProps {
  data: IMissingPaymentsReport;
}

export const MissingPaymentsReport = ({ data }: MissingPaymentsReportProps) => {
  const { t } = useTranslation();

  if (!data) {
    return <div>{t('reports.noData', 'אין נתונים להצגה')}</div>;
  }

  if (!data.apartments || !Array.isArray(data.apartments)) {
    return <div>{t('reports.noData', 'אין נתונים להצגה')}</div>;
  }

  const monthNames = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 
                     'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];

  const columns: ColumnsType<any> = [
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
      title: t('reports.owner', 'בעל דירה'),
      dataIndex: 'ownerName',
      key: 'ownerName',
      render: (name: string) => name || '-',
    },
    {
      title: t('reports.monthlyFee', 'דמי ועד חודשי'),
      dataIndex: 'monthlyFee',
      key: 'monthlyFee',
      render: (fee: number) => `${fee.toFixed(2)} ש"ח`,
    },
    {
      title: t('reports.missingMonths', 'חודשים חסרים'),
      dataIndex: 'missingMonths',
      key: 'missingMonths',
      render: (months: Array<{ month: number; year: number }>) => {
        if (!months || months.length === 0) {
          return <Tag color="green">כל החודשים שולמו</Tag>;
        }
        return (
          <div>
            {months.map((m, idx) => (
              <Tag key={idx} color="red" style={{ marginBottom: 4 }}>
                {monthNames[m.month - 1]} {m.year}
              </Tag>
            ))}
          </div>
        );
      },
    },
    {
      title: t('reports.totalMissing', 'סה"כ חוב'),
      dataIndex: 'totalMissing',
      key: 'totalMissing',
      render: (amount: number) => (
        <Typography.Text strong style={{ color: '#cf1322' }}>
          {amount.toFixed(2)} ש"ח
        </Typography.Text>
      ),
    },
  ];

  return (
    <div>
      <Card style={{ marginBottom: 24 }}>
        <Statistic
          title={t('reports.totalMissingAll', 'סה"כ חוב כללי')}
          value={data.totalMissing}
          precision={2}
          suffix={`ש"ח`}
          valueStyle={{ color: '#cf1322' }}
        />
      </Card>

      <Table
        columns={columns}
        dataSource={data.apartments}
        rowKey="apartmentId"
        pagination={{ pageSize: 20 }}
      />
    </div>
  );
};

