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
  message,
  Table,
  Statistic,
  Row,
  Col,
  Tag
} from 'antd';
import { 
  DownloadOutlined,
  BarChartOutlined,
  DollarOutlined,
  UserOutlined,
  FileTextOutlined
} from '@ant-design/icons';
import { Layout } from '../../components/Layout';
import { useTranslation } from 'react-i18next';
import { invoiceStore } from '../../stores/Invoices/invoice.store';
import { customerStore } from '../../stores/Customers/customer.store';
import { vatStore } from '../../stores/VAT/vat.store';
import { userStore } from '../../stores/Users/user.store';
import dayjs from 'dayjs';

const { Title } = Typography;
const { RangePicker } = DatePicker;

type ReportType = 'profit-loss' | 'cashflow' | 'sales' | 'vat' | 'customers';

export const BusinessReportsPage = observer(() => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<ReportType>('profit-loss');
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs]>([
    dayjs().startOf('month'),
    dayjs().endOf('month')
  ]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        await invoiceStore.loadInvoices();
        await customerStore.loadCustomers();
        await vatStore.loadVATReturns();
      } catch (error) {
        console.error('Failed to load data:', error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const businessId = userStore.currentUser?.currentBusinessId;

  const filteredInvoices = invoiceStore.invoices.filter(inv => {
    if (!businessId || inv.businessId !== businessId) return false;
    if (inv.isCancellation) return false;
    const invDate = dayjs(inv.date);
    return invDate.isAfter(dateRange[0].subtract(1, 'day')) && invDate.isBefore(dateRange[1].add(1, 'day'));
  });

  const calculateProfitLoss = () => {
    const sales = filteredInvoices
      .filter(inv => inv.documentType === 'invoice' || inv.documentType === 'invoice_receipt')
      .reduce((sum, inv) => sum + inv.totalAmount, 0);
    
    const vatCollected = filteredInvoices
      .filter(inv => inv.documentType === 'invoice' || inv.documentType === 'invoice_receipt')
      .reduce((sum, inv) => sum + inv.vatAmount, 0);
    
    // Expenses would come from expenses table - for now using 0
    const expenses = 0;
    const vatPaid = 0;
    
    const revenue = sales - vatCollected;
    const netProfit = revenue - expenses;
    
    return {
      sales,
      vatCollected,
      revenue,
      expenses,
      vatPaid,
      netProfit
    };
  };

  const calculateCashflow = () => {
    const income = filteredInvoices
      .filter(inv => inv.paymentStatus === 'paid')
      .reduce((sum, inv) => sum + inv.totalAmount, 0);
    
    const expenses = 0; // Would come from expenses table
    
    const balance = income - expenses;
    
    return {
      income,
      expenses,
      balance
    };
  };

  const calculateSalesReport = () => {
    const byCustomer = filteredInvoices
      .filter(inv => inv.documentType === 'invoice' || inv.documentType === 'invoice_receipt')
      .reduce((acc: any, inv) => {
        const customerId = inv.customerId || 'unknown';
        if (!acc[customerId]) {
          acc[customerId] = {
            customerId,
            customerName: inv.customer?.name || 'ללא לקוח',
            count: 0,
            total: 0
          };
        }
        acc[customerId].count++;
        acc[customerId].total += inv.totalAmount;
        return acc;
      }, {});
    
    return Object.values(byCustomer);
  };

  const renderProfitLoss = () => {
    const data = calculateProfitLoss();
    
    return (
      <div>
        <Row gutter={16} style={{ marginBottom: 24 }}>
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Statistic
                title={t('reports.sales', 'מכירות')}
                value={data.sales}
                precision={2}
                prefix="₪"
                valueStyle={{ color: '#1890ff' }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Statistic
                title={t('reports.vatCollected', 'מע"מ שגבה')}
                value={data.vatCollected}
                precision={2}
                prefix="₪"
                valueStyle={{ color: '#722ed1' }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Statistic
                title={t('reports.revenue', 'הכנסות נטו')}
                value={data.revenue}
                precision={2}
                prefix="₪"
                valueStyle={{ color: '#52c41a' }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Statistic
                title={t('reports.netProfit', 'רווח נקי')}
                value={data.netProfit}
                precision={2}
                prefix="₪"
                valueStyle={{ color: data.netProfit >= 0 ? '#52c41a' : '#f5222d' }}
              />
            </Card>
          </Col>
        </Row>
      </div>
    );
  };

  const renderCashflow = () => {
    const data = calculateCashflow();
    
    return (
      <div>
        <Row gutter={16} style={{ marginBottom: 24 }}>
          <Col xs={24} sm={8}>
            <Card>
              <Statistic
                title={t('reports.income', 'הכנסות')}
                value={data.income}
                precision={2}
                prefix="₪"
                valueStyle={{ color: '#52c41a' }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={8}>
            <Card>
              <Statistic
                title={t('reports.expenses', 'הוצאות')}
                value={data.expenses}
                precision={2}
                prefix="₪"
                valueStyle={{ color: '#f5222d' }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={8}>
            <Card>
              <Statistic
                title={t('reports.balance', 'יתרה')}
                value={data.balance}
                precision={2}
                prefix="₪"
                valueStyle={{ color: data.balance >= 0 ? '#52c41a' : '#f5222d' }}
              />
            </Card>
          </Col>
        </Row>
      </div>
    );
  };

  const renderSalesReport = () => {
    const data = calculateSalesReport();
    
    const columns = [
      { 
        title: t('reports.customer', 'לקוח'), 
        dataIndex: 'customerName', 
        key: 'customerName' 
      },
      { 
        title: t('reports.invoiceCount', 'מספר חשבוניות'), 
        dataIndex: 'count', 
        key: 'count' 
      },
      { 
        title: t('reports.total', 'סך הכל'), 
        dataIndex: 'total', 
        key: 'total',
        render: (total: number) => `₪${total.toFixed(2)}`
      }
    ];
    
    return (
      <Table
        dataSource={data}
        columns={columns}
        rowKey="customerId"
        pagination={{ pageSize: 20 }}
      />
    );
  };

  const renderVATReport = () => {
    const vatReturns = vatStore.vatReturns.filter(
      v => v.businessId === businessId
    );
    
    const columns = [
      { 
        title: t('vat.period', 'תקופה'), 
        key: 'period',
        render: (_: any, record: any) => {
          if (record.periodType === 'monthly') {
            return `${record.periodMonth}/${record.periodYear}`;
          } else if (record.periodType === 'quarterly') {
            return `${t('vat.periodQuarter', 'רבעון')} ${record.periodQuarter}/${record.periodYear}`;
          }
          return `${record.periodYear}`;
        }
      },
      { 
        title: t('vat.totalSales', 'סך מכירות'), 
        dataIndex: 'totalSales', 
        key: 'totalSales',
        render: (val: number) => `₪${val.toFixed(2)}`
      },
      { 
        title: t('vat.vatCollected', 'מע"מ שגבה'), 
        dataIndex: 'totalVatCollected', 
        key: 'totalVatCollected',
        render: (val: number) => `₪${val.toFixed(2)}`
      },
      { 
        title: t('vat.vatOwed', 'מע"מ לתשלום'), 
        dataIndex: 'vatOwed', 
        key: 'vatOwed',
        render: (val: number) => (
          <span style={{ color: val > 0 ? '#f5222d' : '#52c41a' }}>
            ₪{val.toFixed(2)}
          </span>
        )
      },
      { 
        title: t('vat.status', 'סטטוס'), 
        dataIndex: 'status', 
        key: 'status',
        render: (status: string) => {
          const colors: Record<string, string> = {
            draft: 'default',
            submitted: 'blue',
            approved: 'green',
            rejected: 'red'
          };
          return <Tag color={colors[status]}>{t(`vat.status.${status}`, status)}</Tag>;
        }
      }
    ];
    
    return (
      <Table
        dataSource={vatReturns}
        columns={columns}
        rowKey="id"
        pagination={{ pageSize: 20 }}
      />
    );
  };

  const renderCustomersReport = () => {
    const customerData = customerStore.customers.map(customer => {
      const customerInvoices = filteredInvoices.filter(inv => inv.customerId === customer.id);
      const total = customerInvoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
      const paid = customerInvoices
        .filter(inv => inv.paymentStatus === 'paid')
        .reduce((sum, inv) => sum + inv.totalAmount, 0);
      const unpaid = total - paid;
      
      return {
        id: customer.id,
        name: customer.name,
        invoiceCount: customerInvoices.length,
        total,
        paid,
        unpaid
      };
    });
    
    const columns = [
      { 
        title: t('reports.customer', 'לקוח'), 
        dataIndex: 'name', 
        key: 'name' 
      },
      { 
        title: t('reports.invoiceCount', 'מספר חשבוניות'), 
        dataIndex: 'invoiceCount', 
        key: 'invoiceCount' 
      },
      { 
        title: t('reports.total', 'סך הכל'), 
        dataIndex: 'total', 
        key: 'total',
        render: (total: number) => `₪${total.toFixed(2)}`
      },
      { 
        title: t('reports.paid', 'שולם'), 
        dataIndex: 'paid', 
        key: 'paid',
        render: (paid: number) => (
          <span style={{ color: '#52c41a' }}>₪{paid.toFixed(2)}</span>
        )
      },
      { 
        title: t('reports.unpaid', 'חוב'), 
        dataIndex: 'unpaid', 
        key: 'unpaid',
        render: (unpaid: number) => (
          <span style={{ color: unpaid > 0 ? '#f5222d' : '#52c41a' }}>
            ₪{unpaid.toFixed(2)}
          </span>
        )
      }
    ];
    
    return (
      <Table
        dataSource={customerData}
        columns={columns}
        rowKey="id"
        pagination={{ pageSize: 20 }}
      />
    );
  };

  const tabItems = [
    {
      key: 'profit-loss',
      label: t('reports.profitLoss', 'רווח והפסד'),
      icon: <BarChartOutlined />,
      children: renderProfitLoss()
    },
    {
      key: 'cashflow',
      label: t('reports.cashflow', 'תזרים מזומנים'),
      icon: <DollarOutlined />,
      children: renderCashflow()
    },
    {
      key: 'sales',
      label: t('reports.sales', 'דוח מכירות'),
      icon: <FileTextOutlined />,
      children: renderSalesReport()
    },
    {
      key: 'vat',
      label: t('reports.vat', 'דוח מע"מ'),
      icon: <FileTextOutlined />,
      children: renderVATReport()
    },
    {
      key: 'customers',
      label: t('reports.customers', 'דוח לקוחות'),
      icon: <UserOutlined />,
      children: renderCustomersReport()
    }
  ];

  return (
    <Layout>
      <Card>
        <Space style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }}>
          <Title level={2}>{t('reports.title', 'דוחות כספיים')}</Title>
          <Space>
            <RangePicker
              value={dateRange}
              onChange={(dates) => {
                if (dates) {
                  setDateRange(dates as [dayjs.Dayjs, dayjs.Dayjs]);
                }
              }}
            />
            <Button icon={<DownloadOutlined />}>
              {t('reports.export', 'ייצוא')}
            </Button>
          </Space>
        </Space>

        {loading ? (
          <Spin size="large" />
        ) : (
          <Tabs
            activeKey={activeTab}
            onChange={(key) => setActiveTab(key as ReportType)}
            items={tabItems}
          />
        )}
      </Card>
    </Layout>
  );
});



