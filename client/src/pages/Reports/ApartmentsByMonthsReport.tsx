import { Table, Tag, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { IApartmentsByMonthsReport } from '../../stores/Reports/report.interface';
import type { ColumnsType } from 'antd/es/table';

const { Text } = Typography;

interface ApartmentsByMonthsReportProps {
  data: IApartmentsByMonthsReport;
}

export const ApartmentsByMonthsReport = ({ data }: ApartmentsByMonthsReportProps) => {
  const { t } = useTranslation();

  if (!data) {
    return <div>{t('reports.noData', 'אין נתונים להצגה')}</div>;
  }

  if (!data.months || !Array.isArray(data.months)) {
    return <div>{t('reports.noData', 'אין נתונים להצגה')}</div>;
  }

  if (!data.apartments || !Array.isArray(data.apartments)) {
    return <div>{t('reports.noData', 'אין נתונים להצגה')}</div>;
  }

  // Build table columns
  const columns: ColumnsType<any> = [
    {
      title: t('reports.building', 'מבנה'),
      dataIndex: 'buildingName',
      key: 'buildingName',
      fixed: 'right',
      width: 120,
    },
    {
      title: t('reports.apartment', 'דירה'),
      dataIndex: 'apartmentNumber',
      key: 'apartmentNumber',
      fixed: 'right',
      width: 100,
    },
    {
      title: t('reports.monthlyFee', 'דמי ועד'),
      dataIndex: 'monthlyFee',
      key: 'monthlyFee',
      width: 100,
      render: (fee: number) => `${fee.toFixed(2)} ש"ח`,
    },
    ...data.months.map(month => ({
      title: `${month.monthName} ${month.year}`,
      key: `${month.year}-${month.month}`,
      width: 100,
      align: 'center' as const,
      render: (_: any, record: any) => {
        const monthData = record.months.find((m: any) => 
          m.month === month.month && m.year === month.year
        );
        
        if (!monthData || monthData.status === 'not_applicable') {
          return <Text type="secondary">-</Text>;
        }
        
        if (monthData.status === 'paid') {
          return <Tag color="green">✓</Tag>;
        } else if (monthData.status === 'unpaid') {
          return <Tag color="red">✗</Tag>;
        } else {
          return <Tag color="orange">◐</Tag>;
        }
      },
    })),
  ];

  const tableData = data.apartments.map(apt => ({
    key: apt.apartmentId,
    buildingName: apt.buildingName,
    apartmentNumber: apt.apartmentNumber,
    monthlyFee: apt.monthlyFee,
    months: apt.months,
  }));

  return (
    <Table
      columns={columns}
      dataSource={tableData}
      scroll={{ x: 'max-content' }}
      pagination={{ pageSize: 20 }}
      size="small"
    />
  );
};

