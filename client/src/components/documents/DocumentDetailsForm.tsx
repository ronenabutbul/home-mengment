import { useState, useEffect } from 'react';
import { Form, Input, InputNumber, Select, DatePicker, Table, Button, Card, Space, Typography, Row, Col, Divider, Checkbox } from 'antd';
import { PlusOutlined, DeleteOutlined, ShoppingCartOutlined, DollarOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { observer } from 'mobx-react-lite';
import { FormInstance } from 'antd/es/form';
import dayjs, { Dayjs } from 'dayjs';
import { customerStore } from '../../stores/Customers/customer.store';
import { productServiceStore } from '../../stores/ProductsServices/product-service.store';
import styled from 'styled-components';
import { useTheme } from '../../theme/ThemeProvider';

const { Title, Text } = Typography;

const FormContainer = styled.div`
  display: grid;
  grid-template-columns: 280px 1fr 320px;
  gap: 24px;
  
  @media (max-width: 1400px) {
    grid-template-columns: 260px 1fr 300px;
  }
  
  @media (max-width: 1200px) {
    grid-template-columns: 1fr;
    gap: 16px;
  }
`;

const SidebarCard = styled(Card)`
  height: fit-content;
  position: sticky;
  top: 24px;
`;

const ItemsTableCard = styled(Card)`
  min-height: 400px;
`;

const SummaryCard = styled(Card)`
  height: fit-content;
  position: sticky;
  top: 24px;
`;

interface DocumentItem {
  description: string;
  quantity: number;
  unitPrice: number;
  vatRate?: number;
  sku?: string;
}

interface DocumentDetailsFormProps {
  form: FormInstance;
  customerId?: string;
  documentType?: string;
}

export const DocumentDetailsForm = observer(({ form, customerId, documentType }: DocumentDetailsFormProps) => {
  const { t } = useTranslation();
  const { mode } = useTheme();
  const isDark = mode === 'dark';
  
  const [items, setItems] = useState<DocumentItem[]>([{ description: '', quantity: 1, unitPrice: 0 }]);
  const [vatRate, setVatRate] = useState<number>(18);
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [rounding, setRounding] = useState<number>(0);
  const [useRounding, setUseRounding] = useState<boolean>(false);

  const selectedCustomer = customerId 
    ? customerStore.customers.find(c => c.id === customerId)
    : undefined;

  useEffect(() => {
    customerStore.loadCustomers();
    productServiceStore.loadProductsServices();
  }, []);

  // Reload customers when customerId changes (e.g., after creating a new customer)
  useEffect(() => {
    if (customerId) {
      customerStore.loadCustomers();
    }
  }, [customerId]);

  // Watch form values
  const formVatRate = Form.useWatch('vatRate', form);
  const formDiscountPercent = Form.useWatch('discountPercent', form);
  const formDiscountAmount = Form.useWatch('discountAmount', form);
  const formRounding = Form.useWatch('rounding', form);
  const formUseRounding = Form.useWatch('useRounding', form);
  const formItems = Form.useWatch('items', form);

  useEffect(() => {
    if (formVatRate !== undefined) setVatRate(formVatRate || 18);
    if (formDiscountPercent !== undefined) setDiscountPercent(formDiscountPercent || 0);
    if (formDiscountAmount !== undefined) setDiscountAmount(formDiscountAmount || 0);
    if (formRounding !== undefined) setRounding(formRounding || 0);
    if (formUseRounding !== undefined) setUseRounding(formUseRounding || false);
    if (formItems) setItems(formItems || [{ description: '', quantity: 1, unitPrice: 0 }]);
  }, [formVatRate, formDiscountPercent, formDiscountAmount, formRounding, formUseRounding, formItems]);

  const calculateTotals = () => {
    let totalAmount = 0;
    let totalVat = 0;

    items.forEach(item => {
      const itemVatRate = item.vatRate || vatRate;
      const itemAmount = item.quantity * item.unitPrice;
      const itemVat = itemAmount * (itemVatRate / 100);
      totalAmount += itemAmount;
      totalVat += itemVat;
    });

    // Apply discount
    let amountAfterDiscount = totalAmount;
    if (discountPercent > 0) {
      amountAfterDiscount = totalAmount * (1 - discountPercent / 100);
    } else if (discountAmount > 0) {
      amountAfterDiscount = totalAmount - discountAmount;
    }

    // Recalculate VAT on discounted amount
    const vatAfterDiscount = amountAfterDiscount * (vatRate / 100);
    let invoiceTotal = amountAfterDiscount + vatAfterDiscount;

    // Apply rounding
    if (useRounding && rounding !== 0) {
      invoiceTotal = Math.round((invoiceTotal + rounding) * 100) / 100;
    }

    return {
      totalAmount: parseFloat(totalAmount.toFixed(2)),
      amountAfterDiscount: parseFloat(amountAfterDiscount.toFixed(2)),
      vatAfterDiscount: parseFloat(vatAfterDiscount.toFixed(2)),
      totalVat: parseFloat(totalVat.toFixed(2)),
      invoiceTotal: parseFloat(invoiceTotal.toFixed(2)),
      rounding: useRounding ? rounding : 0
    };
  };

  const totals = calculateTotals();

  const addItem = () => {
    const newItems = [...items, { description: '', quantity: 1, unitPrice: 0 }];
    setItems(newItems);
    form.setFieldsValue({ items: newItems });
  };

  const removeItem = (index: number) => {
    const newItems = items.filter((_, i) => i !== index);
    if (newItems.length === 0) {
      newItems.push({ description: '', quantity: 1, unitPrice: 0 });
    }
    setItems(newItems);
    form.setFieldsValue({ items: newItems });
  };

  const updateItem = (index: number, field: keyof DocumentItem, value: any) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    setItems(newItems);
    form.setFieldsValue({ items: newItems });
  };

  const columns = [
    {
      title: t('documents.itemDescription', 'תיאור'),
      dataIndex: 'description',
      key: 'description',
      render: (_: string, record: any, index: number) => (
        <Input
          value={record.description}
          onChange={(e) => updateItem(index, 'description', e.target.value)}
          placeholder={t('documents.itemDescriptionPlaceholder', 'תיאור הפריט')}
        />
      )
    },
    {
      title: t('documents.quantity', 'כמות'),
      dataIndex: 'quantity',
      key: 'quantity',
      width: 120,
      render: (_: number, record: any, index: number) => (
        <InputNumber
          value={record.quantity}
          onChange={(value) => updateItem(index, 'quantity', value || 1)}
          min={0.01}
          step={0.01}
          style={{ width: '100%' }}
        />
      )
    },
    {
      title: t('documents.unitPrice', 'מחיר יחידה'),
      dataIndex: 'unitPrice',
      key: 'unitPrice',
      width: 150,
      render: (_: number, record: any, index: number) => (
        <Space.Compact style={{ width: '100%' }}>
          <InputNumber
            value={record.unitPrice}
            onChange={(value) => updateItem(index, 'unitPrice', value || 0)}
            min={0}
            step={0.01}
            style={{ width: '100%' }}
          />
          <Button disabled style={{ pointerEvents: 'none' }}>₪</Button>
        </Space.Compact>
      )
    },
    {
      title: t('documents.vatRate', 'מע"מ %'),
      dataIndex: 'vatRate',
      key: 'vatRate',
      width: 120,
      render: (_: number, record: any, index: number) => (
        <Space.Compact style={{ width: '100%' }}>
          <InputNumber
            value={record.vatRate || vatRate}
            onChange={(value) => updateItem(index, 'vatRate', value || vatRate)}
            min={0}
            max={100}
            step={0.01}
            style={{ width: '100%' }}
          />
          <Button disabled style={{ pointerEvents: 'none' }}>%</Button>
        </Space.Compact>
      )
    },
    {
      title: t('documents.total', 'סה"כ'),
      key: 'total',
      width: 150,
      render: (_: any, record: any, index: number) => {
        const itemVatRate = record.vatRate || vatRate;
        const itemAmount = record.quantity * record.unitPrice;
        const itemVat = itemAmount * (itemVatRate / 100);
        const itemTotal = itemAmount + itemVat;
        return (
          <Space.Compact style={{ width: '100%' }}>
            <InputNumber
              value={itemTotal}
              disabled
              style={{ width: '100%' }}
            />
            <Button disabled style={{ pointerEvents: 'none' }}>₪</Button>
          </Space.Compact>
        );
      }
    },
    {
      title: t('common.actions', 'פעולות'),
      key: 'actions',
      width: 80,
      render: (_: any, record: any, index: number) => (
        <Button
          danger
          icon={<DeleteOutlined />}
          onClick={() => removeItem(index)}
          disabled={items.length === 1}
        />
      )
    }
  ];

  return (
    <FormContainer>
      {/* Left Sidebar - Document Settings */}
      <SidebarCard title={t('documents.documentSettings', 'הגדרות המסמך')}>
        <Form form={form} layout="vertical">
          <Form.Item label={t('documents.customer', 'לקוח')}>
            <Input
              value={selectedCustomer?.name || ''}
              disabled
              prefix={<DollarOutlined />}
            />
          </Form.Item>

          <Form.Item label={t('documents.idVatCompany', 'ת.ז./ע.מ./ח.פ.')}>
            <Input
              value={selectedCustomer?.taxId || selectedCustomer?.idNumber || ''}
              disabled
            />
          </Form.Item>

          <Form.Item
            name="currency"
            label={t('documents.documentCurrency', 'מטבע המסמך')}
            initialValue="ILS"
          >
            <Select size="large">
              <Select.Option value="ILS">ILS ₪</Select.Option>
              <Select.Option value="USD">USD $</Select.Option>
              <Select.Option value="EUR">EUR €</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="vatRate"
            label={t('documents.vatPercentage', 'אחוז מע"מ')}
            initialValue={18}
          >
            <Space.Compact style={{ width: '100%' }}>
              <InputNumber
                min={0}
                max={100}
                step={0.01}
                style={{ width: '100%' }}
                size="large"
                onChange={(value) => {
                  setVatRate(value || 18);
                  form.setFieldsValue({ vatRate: value || 18 });
                }}
              />
              <Button disabled style={{ pointerEvents: 'none' }} size="large">%</Button>
            </Space.Compact>
          </Form.Item>

          <Form.Item
            name="incomeType"
            label={t('documents.incomeType', 'סוג הכנסה')}
          >
            <Select size="large" placeholder={t('documents.none', 'ללא')}>
              <Select.Option value="">{t('documents.none', 'ללא')}</Select.Option>
              <Select.Option value="salary">{t('documents.salary', 'משכורת')}</Select.Option>
              <Select.Option value="business">{t('documents.business', 'עסקי')}</Select.Option>
              <Select.Option value="rental">{t('documents.rental', 'השכרה')}</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="purchaseOrder"
            label={t('documents.purchaseOrder', 'הזמנת רכש')}
          >
            <Input size="large" placeholder={t('documents.purchaseOrderPlaceholder', 'מספר הזמנת רכש')} />
          </Form.Item>
        </Form>
      </SidebarCard>

      {/* Center - Items Table */}
      <ItemsTableCard>
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <div>
            <Title level={5} style={{ marginBottom: 8 }}>
              <ShoppingCartOutlined style={{ marginLeft: 8 }} />
              {t('documents.items', 'פריטים')}
            </Title>
            <Text type="secondary" style={{ fontSize: 13 }}>
              {t('documents.addItemsDescription', 'הוסף פריטים למסמך')}
            </Text>
          </div>

          <Form.Item name="items" initialValue={items}>
            <Table
              dataSource={items.map((item, index) => ({ ...item, key: index }))}
              columns={columns}
              pagination={false}
              size="middle"
            />
          </Form.Item>

          <Button
            type="dashed"
            onClick={addItem}
            block
            icon={<PlusOutlined />}
            size="large"
          >
            {t('documents.addRow', 'הוסף שורה')}
          </Button>
        </Space>
      </ItemsTableCard>

      {/* Right Sidebar - Summary */}
      <SummaryCard title={t('documents.summary', 'סיכום')}>
        <Form form={form} layout="vertical">
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <Text>{t('documents.totalBeforeVat', 'סה"כ לפני מע"מ')}:</Text>
              <Text strong>{totals.totalAmount.toFixed(2)} ₪</Text>
            </div>

            <Form.Item
              name="discountPercent"
              label={t('documents.discount', 'הנחה')}
              style={{ marginBottom: 8 }}
            >
              <Space.Compact style={{ width: '100%' }}>
                <InputNumber
                  min={0}
                  max={100}
                  step={0.01}
                  style={{ width: '100%' }}
                  placeholder="0"
                  onChange={(value) => {
                    setDiscountPercent(value || 0);
                    setDiscountAmount(0);
                    form.setFieldsValue({ discountPercent: value || 0, discountAmount: 0 });
                  }}
                />
                <Button disabled style={{ pointerEvents: 'none' }}>%</Button>
              </Space.Compact>
            </Form.Item>

            <Form.Item
              name="discountAmount"
              label={t('documents.discountAmount', 'הנחה בכסף')}
              style={{ marginBottom: 8 }}
            >
              <Space.Compact style={{ width: '100%' }}>
                <InputNumber
                  min={0}
                  step={0.01}
                  style={{ width: '100%' }}
                  placeholder="0"
                  onChange={(value) => {
                    setDiscountAmount(value || 0);
                    setDiscountPercent(0);
                    form.setFieldsValue({ discountAmount: value || 0, discountPercent: 0 });
                  }}
                />
                <Button disabled style={{ pointerEvents: 'none' }}>₪</Button>
              </Space.Compact>
            </Form.Item>

            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <Text>{t('documents.totalAfterDiscount', 'סה"כ אחרי הנחה')}:</Text>
              <Text strong>{totals.amountAfterDiscount.toFixed(2)} ₪</Text>
            </div>

            <Divider style={{ margin: '12px 0' }} />

            <Form.Item name="useRounding" valuePropName="checked" style={{ marginBottom: 8 }}>
              <Checkbox onChange={(e) => {
                setUseRounding(e.target.checked);
                if (!e.target.checked) {
                  setRounding(0);
                  form.setFieldsValue({ rounding: 0, useRounding: false });
                }
              }}>
                {t('documents.rounding', 'עיגול')}
              </Checkbox>
            </Form.Item>

            {useRounding && (
              <Form.Item name="rounding" style={{ marginBottom: 8 }}>
                <Space.Compact style={{ width: '100%' }}>
                  <InputNumber
                    min={-999}
                    max={999}
                    step={0.01}
                    style={{ width: '100%' }}
                    placeholder="0"
                    onChange={(value) => {
                      setRounding(value || 0);
                      form.setFieldsValue({ rounding: value || 0 });
                    }}
                  />
                  <Button disabled style={{ pointerEvents: 'none' }}>₪</Button>
                </Space.Compact>
              </Form.Item>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <Text>{t('documents.vat', 'מע"מ')}:</Text>
              <Text strong>{totals.vatAfterDiscount.toFixed(2)} ₪</Text>
            </div>

            <Divider style={{ margin: '12px 0' }} />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text strong style={{ fontSize: 16 }}>
                {t('documents.totalIncludingVat', 'סה"כ כולל מע"מ')}:
              </Text>
              <Text strong style={{ fontSize: 20, color: isDark ? '#8b9aff' : '#667eea' }}>
                {totals.invoiceTotal.toFixed(2)} ₪
              </Text>
            </div>
          </Space>
        </Form>
      </SummaryCard>
    </FormContainer>
  );
});

