import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { 
  Card, 
  Typography, 
  Tabs, 
  Space, 
  Button, 
  DatePicker, 
  Select, 
  Spin, 
  Alert,
  message
} from 'antd';
import { 
  FileTextOutlined, 
  DownloadOutlined,
  BarChartOutlined,
  DollarOutlined,
  HomeOutlined,
  UserOutlined,
  BankOutlined,
  LineChartOutlined
} from '@ant-design/icons';
import { Layout } from '../components/Layout';
import { useTranslation } from 'react-i18next';
import { reportStore, ReportType } from '../stores/Reports/report.store';
import { ownerStore } from '../stores/Owners/owner.store';
import dayjs from 'dayjs';
import { ApartmentsByMonthsReport } from './Reports/ApartmentsByMonthsReport';
import { OverdueReport } from './Reports/OverdueReport';
import { SummaryReport } from './Reports/SummaryReport';
import { MissingPaymentsReport } from './Reports/MissingPaymentsReport';
import { OwnerReport } from './Reports/OwnerReport';
import { BuildingReport } from './Reports/BuildingReport';
import { CashflowReport } from './Reports/CashflowReport';

const { Title } = Typography;
const { RangePicker } = DatePicker;

export const Reports = observer(() => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<ReportType>('apartments-by-months');
  const [params, setParams] = useState<any>({
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
    startDate: dayjs().startOf('year'),
    endDate: dayjs()
  });
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    ownerStore.loadOwners();
  }, []);

  useEffect(() => {
    loadReport();
  }, [activeTab, params]);

  const loadReport = async () => {
    try {
      let reportParams: any = {};
      
      if (activeTab === 'apartments-by-months') {
        reportParams = {
          year: params.year || new Date().getFullYear(),
          startMonth: params.startMonth,
          endMonth: params.endMonth
        };
      } else if (activeTab === 'summary' || activeTab === 'cashflow') {
        reportParams = {
          startDate: params.startDate ? params.startDate.format('YYYY-MM-DD') : dayjs().startOf('year').format('YYYY-MM-DD'),
          endDate: params.endDate ? params.endDate.format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD')
        };
      } else if (activeTab === 'owner') {
        if (!params.ownerId) {
          reportStore.clearReport();
          return; // Don't load if no owner selected
        }
        reportParams = { ownerId: params.ownerId };
      } else if (activeTab === 'building') {
        reportParams = {
          month: params.month || new Date().getMonth() + 1,
          year: params.year || new Date().getFullYear()
        };
      }
      
      await reportStore.loadReport(activeTab, reportParams);
    } catch (error: any) {
      console.error('Error loading report:', error);
      message.error(error.message || t('common.error', 'שגיאה'));
    }
  };

  const handleExport = async () => {
    try {
      setExporting(true);
      let exportParams: any = {};
      
      if (activeTab === 'apartments-by-months') {
        exportParams = {
          year: params.year,
          startMonth: params.startMonth,
          endMonth: params.endMonth
        };
      } else if (activeTab === 'summary' || activeTab === 'cashflow') {
        exportParams = {
          startDate: params.startDate ? params.startDate.format('YYYY-MM-DD') : dayjs().startOf('year').format('YYYY-MM-DD'),
          endDate: params.endDate ? params.endDate.format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD')
        };
      } else if (activeTab === 'owner') {
        exportParams = { ownerId: params.ownerId };
      } else if (activeTab === 'building') {
        exportParams = {
          month: params.month || new Date().getMonth() + 1,
          year: params.year || new Date().getFullYear()
        };
      }
      
      await reportStore.exportToExcel(activeTab, exportParams);
      message.success(t('reports.exportSuccess', 'הייצוא הושלם בהצלחה'));
    } catch (error: any) {
      message.error(error.message || t('common.error', 'שגיאה'));
    } finally {
      setExporting(false);
    }
  };

  const renderReportContent = () => {
    if (reportStore.isLoading) {
      return <Spin size="large" style={{ display: 'block', textAlign: 'center', padding: 50 }} />;
    }

    if (reportStore.error) {
      return <Alert message={reportStore.error} type="error" />;
    }

    if (!reportStore.reportData) {
      return <Alert message={t('reports.noData', 'אין נתונים להצגה')} type="info" />;
    }

    switch (activeTab) {
      case 'apartments-by-months':
        return <ApartmentsByMonthsReport data={reportStore.reportData} />;
      case 'overdue':
        return <OverdueReport data={reportStore.reportData} />;
      case 'summary':
        return <SummaryReport data={reportStore.reportData} />;
      case 'missing':
        return <MissingPaymentsReport data={reportStore.reportData} />;
      case 'owner':
        return <OwnerReport data={reportStore.reportData} />;
      case 'building':
        return <BuildingReport data={reportStore.reportData} />;
      case 'cashflow':
        return <CashflowReport data={reportStore.reportData} />;
      default:
        return null;
    }
  };

  const renderParams = () => {
    if (activeTab === 'apartments-by-months') {
      return (
        <Space>
          <Select
            value={params.year}
            onChange={(value) => setParams({ ...params, year: value })}
            style={{ width: 120 }}
            options={Array.from({ length: 5 }, (_, i) => {
              const year = new Date().getFullYear() - i;
              return { label: year, value: year };
            })}
          />
        </Space>
      );
    }

    if (activeTab === 'summary' || activeTab === 'cashflow') {
      return (
        <Space>
          <RangePicker
            value={[params.startDate, params.endDate]}
            onChange={(dates) => {
              if (dates) {
                setParams({
                  ...params,
                  startDate: dates[0],
                  endDate: dates[1]
                });
              }
            }}
            format="DD/MM/YYYY"
          />
        </Space>
      );
    }

    if (activeTab === 'owner') {
      return (
        <Space>
          <Select
            placeholder={t('reports.selectOwner', 'בחר בעל דירה')}
            value={params.ownerId}
            onChange={(value) => setParams({ ...params, ownerId: value })}
            style={{ width: 250 }}
            showSearch
            optionFilterProp="children"
            filterOption={(input, option) =>
              (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
            }
            options={ownerStore.owners.map(owner => ({
              label: owner.name,
              value: owner.id
            }))}
          />
        </Space>
      );
    }

    if (activeTab === 'building') {
      const monthNames = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 
                         'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
      return (
        <Space>
          <Select
            value={params.month || new Date().getMonth() + 1}
            onChange={(value) => setParams({ ...params, month: value })}
            style={{ width: 150 }}
            options={monthNames.map((name, index) => ({
              label: name,
              value: index + 1
            }))}
          />
          <Select
            value={params.year || new Date().getFullYear()}
            onChange={(value) => setParams({ ...params, year: value })}
            style={{ width: 120 }}
            options={Array.from({ length: 5 }, (_, i) => {
              const year = new Date().getFullYear() - i;
              return { label: year, value: year };
            })}
          />
        </Space>
      );
    }

    return null;
  };

  const tabItems = [
    {
      key: 'apartments-by-months',
      label: (
        <span>
          <HomeOutlined /> {t('reports.apartmentsByMonths', 'דירות לפי חודשים')}
        </span>
      ),
    },
    {
      key: 'overdue',
      label: (
        <span>
          <FileTextOutlined /> {t('reports.overdue', 'תשלומים שפג תוקפם')}
        </span>
      ),
    },
    {
      key: 'summary',
      label: (
        <span>
          <BarChartOutlined /> {t('reports.summary', 'סיכום כללי')}
        </span>
      ),
    },
    {
      key: 'missing',
      label: (
        <span>
          <DollarOutlined /> {t('reports.missing', 'תשלומים חסרים')}
        </span>
      ),
    },
    {
      key: 'owner',
      label: (
        <span>
          <UserOutlined /> {t('reports.owner', 'דוח בעל דירה')}
        </span>
      ),
    },
    {
      key: 'building',
      label: (
        <span>
          <BankOutlined /> {t('reports.building', 'דוח מבנים')}
        </span>
      ),
    },
    {
      key: 'cashflow',
      label: (
        <span>
          <LineChartOutlined /> {t('reports.cashflow', 'תזרים מזומנים')}
        </span>
      ),
    },
  ];

  return (
    <Layout>
      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <Title level={2} style={{ margin: 0 }}>
            {t('reports.title', 'דוחות')}
          </Title>
          <Button
            type="primary"
            icon={<DownloadOutlined />}
            onClick={handleExport}
            loading={exporting}
            disabled={!reportStore.reportData || reportStore.isLoading}
          >
            {t('reports.export', 'ייצא ל-Excel')}
          </Button>
        </div>

        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          {renderParams()}

          <Tabs
            activeKey={activeTab}
            onChange={(key) => setActiveTab(key as ReportType)}
            items={tabItems}
            size="large"
          />

          {renderReportContent()}
        </Space>
      </Card>
    </Layout>
  );
});

