import { Table, Typography, Statistic, Card } from 'antd';
import { useTranslation } from 'react-i18next';
import { IOverdueReport } from '../../stores/Reports/report.interface';
import type { ColumnsType } from 'antd/es/table';

const { Title } = Typography;

interface OverdueReportProps {
  data: IOverdueReport;
}

export const OverdueReport = ({ data }: OverdueReportProps) => {
  const { t } = useTranslation();

  if (!data) {
    return <div>{t('reports.noData', 'אין נתונים להצגה')}</div>;
  }

  if (!data.items || !Array.isArray(data.items)) {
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
      title: t('reports.month', 'חודש'),
      key: 'month',
      render: (_: any, record: any) => `${monthNames[record.month - 1]} ${record.year}`,
    },
    {
      title: t('reports.amount', 'סכום'),
      dataIndex: 'amount',
      key: 'amount',
      render: (amount: number) => `${amount.toFixed(2)} ש"ח`,
    },
    {
      title: t('reports.daysOverdue', 'ימים באיחור'),
      dataIndex: 'daysOverdue',
      key: 'daysOverdue',
    },
  ];

  return (
    <div>
      <Card style={{ marginBottom: 24 }}>
        <Statistic
          title={t('reports.totalOverdue', 'סה"כ חוב')}
          value={data.totalOverdue}
          precision={2}
          suffix={`ש"ח`}
          valueStyle={{ color: '#cf1322' }}
        />
      </Card>

      <Table
        columns={columns}
        dataSource={data.items}
        rowKey={(record) => `${record.apartmentId}-${record.year}-${record.month}`}
        pagination={{ pageSize: 20 }}
      />
    </div>
  );
};

