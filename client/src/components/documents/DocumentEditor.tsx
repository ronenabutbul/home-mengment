import { useState, useEffect } from 'react';
import { Form, Input, InputNumber, Select, DatePicker, Button, Space, Typography, Row, Col, Checkbox, Popover } from 'antd';
import { PlusOutlined, DeleteOutlined, CopyOutlined, MoreOutlined, EditOutlined, SettingOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { observer } from 'mobx-react-lite';
import { FormInstance } from 'antd/es/form';
import dayjs from 'dayjs';
import { customerStore } from '../../stores/Customers/customer.store';
import styled from 'styled-components';
import { useTheme } from '../../theme/ThemeProvider';

const { Title, Text } = Typography;
const { Option } = Select;

const DocumentContainer = styled.div<{ $isDark: boolean }>`
  background: ${props => props.$isDark ? '#1f1f1f' : '#ffffff'};
  border-radius: 16px;
  padding: 32px;
  box-shadow: ${props => props.$isDark 
    ? '0 4px 16px rgba(0, 0, 0, 0.3)' 
    : '0 2px 8px rgba(0, 0, 0, 0.08)'};
  max-width: 1200px;
  margin: 0 auto;
`;

const DocumentHeader = styled.div<{ $isDark: boolean }>`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 32px;
  padding-bottom: 24px;
  border-bottom: 1px solid ${props => props.$isDark ? '#434343' : '#e8e8e8'};
`;

const DocumentTitleSection = styled.div`
  flex: 1;
  text-align: right;
`;

const DocumentTitle = styled(Title)<{ $isDark: boolean }>`
  margin: 0 !important;
  font-size: 28px !important;
  font-weight: 600 !important;
  color: ${props => props.$isDark ? '#ffffff' : '#262626'} !important;
  line-height: 1.2 !important;
`;

const DocumentDateSection = styled.div`
  text-align: left;
`;

const DateLabel = styled(Text)<{ $isDark: boolean }>`
  display: block;
  font-size: 13px;
  color: ${props => props.$isDark ? '#bfbfbf' : '#8c8c8c'};
  margin-bottom: 4px;
`;

const DateValue = styled(Text)<{ $isDark: boolean }>`
  font-size: 15px;
  font-weight: 500;
  color: ${props => props.$isDark ? '#ffffff' : '#262626'};
`;

const CustomerInfo = styled.div`
  margin-top: 16px;
  text-align: right;
`;

const CustomerLabel = styled(Text)<{ $isDark: boolean }>`
  display: block;
  font-size: 13px;
  color: ${props => props.$isDark ? '#bfbfbf' : '#8c8c8c'};
  margin-bottom: 4px;
`;

const CustomerValue = styled(Text)<{ $isDark: boolean }>`
  font-size: 15px;
  color: ${props => props.$isDark ? '#ffffff' : '#262626'};
`;

const ItemsSection = styled.div`
  margin: 32px 0;
`;

const ItemsHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
`;

const ItemsTitle = styled(Title)`
  margin: 0 !important;
  font-size: 18px !important;
  font-weight: 600 !important;
`;

const ItemRow = styled.div<{ $isDark: boolean }>`
  display: grid;
  grid-template-columns: 40px 1fr 120px 140px 140px 160px 100px;
  gap: 12px;
  align-items: center;
  padding: 16px;
  background: ${props => props.$isDark ? '#2a2a2a' : '#fafafa'};
  border-radius: 12px;
  margin-bottom: 12px;
  transition: all 0.2s;
  
  &:hover {
    background: ${props => props.$isDark ? '#333333' : '#f5f5f5'};
  }
`;

const ItemNumber = styled(Text)<{ $isDark: boolean }>`
  font-size: 14px;
  font-weight: 500;
  color: ${props => props.$isDark ? '#bfbfbf' : '#8c8c8c'};
`;

const ItemInput = styled(Input)<{ $isDark: boolean }>`
  border-radius: 8px;
  border: 1px solid ${props => props.$isDark ? '#434343' : '#d9d9d9'};
  transition: all 0.2s;
  
  &:hover {
    border-color: #667eea;
  }
  
  &:focus {
    border-color: #667eea;
    box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.2);
  }
`;

const ItemInputNumber = styled(InputNumber)<{ $isDark: boolean }>`
  width: 100%;
  border-radius: 8px;
  
  .ant-input-number {
    border-radius: 8px;
    border: 1px solid ${props => props.$isDark ? '#434343' : '#d9d9d9'};
    transition: all 0.2s;
    
    &:hover {
      border-color: #667eea;
    }
    
    &:focus {
      border-color: #667eea;
      box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.2);
    }
  }
`;

const ItemSelect = styled(Select)<{ $isDark: boolean }>`
  width: 100%;
  border-radius: 8px;
  
  .ant-select-selector {
    border-radius: 8px !important;
    border: 1px solid ${props => props.$isDark ? '#434343' : '#d9d9d9'} !important;
    transition: all 0.2s !important;
    
    &:hover {
      border-color: #667eea !important;
    }
  }
  
  &.ant-select-focused .ant-select-selector {
    border-color: #667eea !important;
    box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.2) !important;
  }
`;

const ItemActions = styled(Space)`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const ActionButton = styled(Button)<{ $isDark: boolean }>`
  border: none;
  background: transparent;
  color: ${props => props.$isDark ? '#bfbfbf' : '#8c8c8c'};
  padding: 4px 8px;
  border-radius: 6px;
  transition: all 0.2s;
  
  &:hover {
    background: ${props => props.$isDark ? '#333333' : '#f5f5f5'};
    color: ${props => props.$isDark ? '#ffffff' : '#262626'};
  }
`;

const AddRowButton = styled(Button)<{ $isDark: boolean }>`
  margin-top: 16px;
  border: 1px dashed ${props => props.$isDark ? '#434343' : '#d9d9d9'};
  border-radius: 8px;
  height: 48px;
  color: ${props => props.$isDark ? '#bfbfbf' : '#8c8c8c'};
  background: transparent;
  transition: all 0.2s;
  
  &:hover {
    border-color: #667eea;
    color: #667eea;
    background: rgba(102, 126, 234, 0.1);
  }
`;

const SummarySection = styled.div<{ $isDark: boolean }>`
  margin-top: 32px;
  padding-top: 24px;
  border-top: 1px solid ${props => props.$isDark ? '#434343' : '#e8e8e8'};
`;

const SummaryRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  font-size: 15px;
`;

const SummaryLabel = styled(Text)<{ $isDark: boolean }>`
  color: ${props => props.$isDark ? '#bfbfbf' : '#8c8c8c'};
`;

const SummaryValue = styled(Text)<{ $isDark: boolean }>`
  font-weight: 500;
  color: ${props => props.$isDark ? '#ffffff' : '#262626'};
`;

const TotalRow = styled(SummaryRow)<{ $isDark: boolean }>`
  margin-top: 16px;
  padding-top: 16px;
  border-top: 2px solid ${props => props.$isDark ? '#434343' : '#e8e8e8'};
`;

const TotalLabel = styled(Title)<{ $isDark: boolean }>`
  margin: 0 !important;
  font-size: 18px !important;
  font-weight: 600 !important;
  color: ${props => props.$isDark ? '#ffffff' : '#262626'} !important;
`;

const TotalValue = styled(Title)`
  margin: 0 !important;
  font-size: 24px !important;
  font-weight: 700 !important;
  color: #667eea !important;
`;

const OptionalButton = styled(Button)<{ $isDark: boolean }>`
  border: none;
  background: transparent;
  color: ${props => props.$isDark ? '#bfbfbf' : '#8c8c8c'};
  padding: 0;
  height: auto;
  font-size: 13px;
  margin-top: 8px;
  
  &:hover {
    color: #667eea;
  }
`;

interface DocumentItem {
  description: string;
  quantity: number;
  unitPrice: number;
  vatRate?: number;
  sku?: string;
}

interface DocumentEditorProps {
  form: FormInstance;
  customerId?: string;
  documentType?: string;
}

export const DocumentEditor = observer(({ form, customerId, documentType }: DocumentEditorProps) => {
  const { t } = useTranslation();
  const { mode } = useTheme();
  const isDark = mode === 'dark';
  
  const [items, setItems] = useState<DocumentItem[]>([{ description: '', quantity: 1, unitPrice: 0 }]);
  const [vatRate, setVatRate] = useState<number>(18);
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [rounding, setRounding] = useState<number>(0);
  const [useRounding, setUseRounding] = useState<boolean>(false);
  const [documentTitle, setDocumentTitle] = useState<string>('');
  const [showTitleInput, setShowTitleInput] = useState<boolean>(false);
  const [customerDisplayName, setCustomerDisplayName] = useState<string>('');
  const [isEditingCustomerName, setIsEditingCustomerName] = useState<boolean>(false);
  const [showDocumentSettings, setShowDocumentSettings] = useState<boolean>(false);

  const selectedCustomer = customerId 
    ? customerStore.customers.find(c => c.id === customerId)
    : undefined;

  useEffect(() => {
    customerStore.loadCustomers();
  }, [customerId]);

  // Initialize customer display name
  useEffect(() => {
    if (selectedCustomer && !customerDisplayName) {
      setCustomerDisplayName(selectedCustomer.name);
    }
  }, [selectedCustomer]);

  // Watch form values
  const formVatRate = Form.useWatch('vatRate', form);
  const formDiscountPercent = Form.useWatch('discountPercent', form);
  const formDiscountAmount = Form.useWatch('discountAmount', form);
  const formRounding = Form.useWatch('rounding', form);
  const formUseRounding = Form.useWatch('useRounding', form);
  const formItems = Form.useWatch('items', form);
  const formDate = Form.useWatch('date', form);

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

    let amountAfterDiscount = totalAmount;
    if (discountPercent > 0) {
      amountAfterDiscount = totalAmount * (1 - discountPercent / 100);
    } else if (discountAmount > 0) {
      amountAfterDiscount = totalAmount - discountAmount;
    }

    const vatAfterDiscount = amountAfterDiscount * (vatRate / 100);
    let invoiceTotal = amountAfterDiscount + vatAfterDiscount;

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
    if (items.length === 1) return;
    const newItems = items.filter((_, i) => i !== index);
    setItems(newItems);
    form.setFieldsValue({ items: newItems });
  };

  const duplicateItem = (index: number) => {
    const itemToDuplicate = items[index];
    const newItems = [...items, { ...itemToDuplicate }];
    setItems(newItems);
    form.setFieldsValue({ items: newItems });
  };

  const updateItem = (index: number, field: keyof DocumentItem, value: any) => {
    const newItems = items.map((item, i) =>
      i === index ? { ...item, [field]: value } : item
    );
    setItems(newItems);
    form.setFieldsValue({ items: newItems });
  };

  const getDocumentTypeLabel = (): string => {
    const labels: Record<string, string> = {
      quote: t('documents.quote', 'הצעת מחיר'),
      invoice_receipt: t('documents.invoiceReceipt', 'חשבונית מס קבלה'),
      purchase_order: t('documents.purchaseOrder', 'הזמנת רכש'),
      check_return: t('documents.checkReturn', 'החזרת שיק'),
      balance_cancellation: t('documents.balanceCancellation', 'ביטולי יתרות'),
      receipt: t('documents.receipt', 'קבלה'),
      credit_note: t('documents.creditNote', 'חשבונית זיכוי'),
      delivery_note: t('documents.deliveryNote', 'תעודת משלוח'),
      deposit_receipt: t('documents.depositReceipt', 'קבלה על פיקדון'),
      invoice: t('documents.invoice', 'חשבונית מס'),
      order: t('documents.order', 'הזמנה'),
      business_account: t('documents.businessAccount', 'חשבון עסקה'),
      retainer: t('documents.retainer', 'ריטיינר'),
      deposit: t('documents.deposit', 'הפקדות')
    };
    return documentType ? labels[documentType] || documentType : t('documents.document', 'מסמך');
  };

  const getDocumentNumber = (): string => {
    // This would come from the document series/numbering system
    return '3028';
  };

  return (
    <DocumentContainer $isDark={isDark}>
      <Form form={form} layout="vertical">
        {/* Document Header */}
        <DocumentHeader $isDark={isDark}>
          <DocumentTitleSection>
            <DocumentTitle $isDark={isDark}>
              {documentTitle || `${getDocumentTypeLabel()} ${getDocumentNumber()}`}
            </DocumentTitle>
            {!showTitleInput ? (
              <OptionalButton 
                $isDark={isDark}
                type="link" 
                icon={<PlusOutlined />}
                onClick={() => setShowTitleInput(true)}
              >
                {t('documents.addTitle', 'הוספת כותרת מסמך (אופציונלי)')}
              </OptionalButton>
            ) : (
              <Space.Compact style={{ marginTop: 8, width: '100%', maxWidth: 400 }}>
                <Input
                  value={documentTitle}
                  onChange={(e) => setDocumentTitle(e.target.value)}
                  placeholder={t('documents.documentTitle', 'כותרת מסמך')}
                  onBlur={() => {
                    if (!documentTitle) setShowTitleInput(false);
                  }}
                  onPressEnter={() => {
                    if (!documentTitle) setShowTitleInput(false);
                  }}
                />
                <Button 
                  icon={<EditOutlined />}
                  onClick={() => {
                    setDocumentTitle('');
                    setShowTitleInput(false);
                  }}
                />
              </Space.Compact>
            )}
            {selectedCustomer && (
              <CustomerInfo>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <CustomerLabel $isDark={isDark} style={{ margin: 0 }}>{t('documents.to', 'לכבוד')}:</CustomerLabel>
                  {!isEditingCustomerName ? (
                    <>
                      <CustomerValue $isDark={isDark} style={{ flex: 1 }}>{customerDisplayName || selectedCustomer.name}</CustomerValue>
                      <Button
                        type="text"
                        size="small"
                        icon={<EditOutlined />}
                        onClick={() => setIsEditingCustomerName(true)}
                        style={{ padding: 0, height: 'auto', minWidth: 'auto' }}
                      />
                    </>
                  ) : (
                    <Space.Compact style={{ flex: 1, maxWidth: 300 }}>
                      <Input
                        value={customerDisplayName}
                        onChange={(e) => setCustomerDisplayName(e.target.value)}
                        onBlur={() => {
                          if (!customerDisplayName) {
                            setCustomerDisplayName(selectedCustomer.name);
                          }
                          setIsEditingCustomerName(false);
                        }}
                        onPressEnter={() => {
                          if (!customerDisplayName) {
                            setCustomerDisplayName(selectedCustomer.name);
                          }
                          setIsEditingCustomerName(false);
                        }}
                        autoFocus
                      />
                    </Space.Compact>
                  )}
                </div>
                {selectedCustomer.address && (
                  <>
                    <CustomerLabel $isDark={isDark} style={{ marginTop: 8 }}>{t('documents.address', 'כתובת')}:</CustomerLabel>
                    <CustomerValue $isDark={isDark}>{selectedCustomer.address}</CustomerValue>
                  </>
                )}
              </CustomerInfo>
            )}
          </DocumentTitleSection>
          
          <DocumentDateSection>
            <DateLabel $isDark={isDark}>{t('documents.issueDate', 'תאריך הפקה')}</DateLabel>
            <Form.Item name="date" style={{ margin: 0 }}>
              <DatePicker
                format="DD/MM/YYYY"
                style={{ width: 140 }}
                size="large"
                value={formDate ? dayjs(formDate) : dayjs()}
                onChange={(date) => {
                  form.setFieldsValue({ date: date });
                }}
              />
            </Form.Item>
          </DocumentDateSection>
        </DocumentHeader>

        {/* Document Settings Section */}
        <div style={{ marginBottom: 24, paddingBottom: 16, borderBottom: `1px solid ${isDark ? '#434343' : '#e8e8e8'}` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <Text strong style={{ fontSize: 14 }}>{t('documents.documentSettings', 'הגדרות המסמך')}</Text>
            <Button
              type="text"
              size="small"
              onClick={() => setShowDocumentSettings(!showDocumentSettings)}
            >
              {showDocumentSettings ? t('common.hide', 'הסתר') : t('common.show', 'הצג')}
            </Button>
          </div>
          
          {showDocumentSettings && (
            <Row gutter={[16, 16]}>
              <Col xs={24} sm={12} md={6}>
                <Form.Item
                  name="currency"
                  label={t('documents.documentCurrency', 'מטבע המסמך')}
                  initialValue="ILS"
                  style={{ marginBottom: 0 }}
                >
                  <Select size="large">
                    <Option value="ILS">ILS ₪</Option>
                    <Option value="USD">USD $</Option>
                    <Option value="EUR">EUR €</Option>
                  </Select>
                </Form.Item>
              </Col>
              
              <Col xs={24} sm={12} md={6}>
                <Form.Item
                  name="vatRate"
                  label={t('documents.vatPercentage', 'אחוז מע"מ')}
                  initialValue={18}
                  style={{ marginBottom: 0 }}
                >
                  <Space.Compact style={{ width: '100%' }}>
                    <InputNumber
                      min={0}
                      max={100}
                      step={0.01}
                      style={{ width: '100%' }}
                      size="large"
                      value={vatRate}
                      onChange={(value) => {
                        setVatRate(value || 18);
                        form.setFieldsValue({ vatRate: value || 18 });
                      }}
                    />
                    <Button disabled style={{ pointerEvents: 'none' }} size="large">%</Button>
                  </Space.Compact>
                </Form.Item>
              </Col>
              
              <Col xs={24} sm={12} md={6}>
                <Form.Item
                  name="incomeType"
                  label={t('documents.incomeType', 'סוג הכנסה')}
                  style={{ marginBottom: 0 }}
                >
                  <Select size="large" placeholder={t('documents.none', 'ללא')}>
                    <Option value="">{t('documents.none', 'ללא')}</Option>
                    <Option value="salary">{t('documents.salary', 'משכורת')}</Option>
                    <Option value="business">{t('documents.business', 'עסקי')}</Option>
                    <Option value="rental">{t('documents.rental', 'השכרה')}</Option>
                  </Select>
                </Form.Item>
              </Col>
              
              <Col xs={24} sm={12} md={6}>
                <Form.Item
                  name="purchaseOrder"
                  label={t('documents.purchaseOrder', 'הזמנת רכש')}
                  style={{ marginBottom: 0 }}
                >
                  <Input size="large" placeholder={t('documents.purchaseOrderPlaceholder', 'מספר הזמנת רכש')} />
                </Form.Item>
              </Col>
            </Row>
          )}
        </div>

        {/* Items Section */}
        <ItemsSection>
          <ItemsHeader>
            <ItemsTitle level={5}>{t('documents.items', 'פריטים')}</ItemsTitle>
          </ItemsHeader>

          <Form.List name="items">
            {(fields, { add, remove }) => (
              <>
                {fields.map((field, index) => {
                  const item = items[index] || { description: '', quantity: 1, unitPrice: 0 };
                  const itemTotal = item.quantity * item.unitPrice;
                  
                  return (
                    <ItemRow key={field.key} $isDark={isDark}>
                      <ItemNumber $isDark={isDark}>{index + 1}.</ItemNumber>
                      
                      <Form.Item
                        name={[field.name, 'description']}
                        style={{ margin: 0 }}
                        rules={[{ required: true, message: '' }]}
                      >
                        <ItemInput
                          $isDark={isDark}
                          placeholder={t('documents.itemDescription', 'תיאור *')}
                          value={item.description}
                          onChange={(e) => updateItem(index, 'description', e.target.value)}
                        />
                      </Form.Item>

                      <Form.Item
                        name={[field.name, 'quantity']}
                        style={{ margin: 0 }}
                        rules={[{ required: true, message: '' }]}
                      >
                        <ItemInputNumber
                          $isDark={isDark}
                          value={item.quantity}
                          onChange={(value) => updateItem(index, 'quantity', value || 1)}
                          min={0.01}
                          step={0.01}
                          placeholder="1"
                        />
                      </Form.Item>

                      <Form.Item
                        name={[field.name, 'unitPrice']}
                        style={{ margin: 0 }}
                        rules={[{ required: true, message: '' }]}
                      >
                        <Space.Compact style={{ width: '100%' }}>
                          <ItemInputNumber
                            $isDark={isDark}
                            value={item.unitPrice}
                            onChange={(value) => updateItem(index, 'unitPrice', value || 0)}
                            min={0}
                            step={0.01}
                            placeholder="0"
                          />
                          <Button disabled style={{ pointerEvents: 'none' }}>₪</Button>
                        </Space.Compact>
                      </Form.Item>

                      <Space.Compact style={{ width: '100%' }}>
                        <ItemInputNumber
                          $isDark={isDark}
                          value={itemTotal}
                          disabled
                          style={{ width: '100%' }}
                        />
                        <Button disabled style={{ pointerEvents: 'none' }}>₪</Button>
                      </Space.Compact>

                      <Form.Item
                        name={[field.name, 'vatRate']}
                        style={{ margin: 0 }}
                      >
                        <ItemSelect
                          $isDark={isDark}
                          value={item.vatRate || vatRate}
                          onChange={(value) => {
                            updateItem(index, 'vatRate', value);
                            setVatRate(value);
                            form.setFieldsValue({ vatRate: value });
                          }}
                          placeholder={t('documents.vat', 'מע"מ')}
                        >
                          <Option value={0}>{t('documents.beforeVat', 'לפני 0% מע"מ')}</Option>
                          <Option value={18}>{t('documents.beforeVat18', 'לפני 18% מע"מ')}</Option>
                        </ItemSelect>
                      </Form.Item>

                      <ItemActions>
                        <ActionButton
                          $isDark={isDark}
                          icon={<DeleteOutlined />}
                          onClick={() => {
                            removeItem(index);
                            remove(field.name);
                          }}
                          disabled={items.length === 1}
                        />
                        <ActionButton
                          $isDark={isDark}
                          icon={<CopyOutlined />}
                          onClick={() => duplicateItem(index)}
                        />
                        <Popover
                          content={
                            <Space direction="vertical">
                              <Button type="text" size="small">{t('common.edit', 'עריכה')}</Button>
                              <Button type="text" size="small">{t('common.duplicate', 'שכפול')}</Button>
                            </Space>
                          }
                          trigger="click"
                        >
                          <ActionButton $isDark={isDark} icon={<MoreOutlined />} />
                        </Popover>
                      </ItemActions>
                    </ItemRow>
                  );
                })}

                <AddRowButton
                  $isDark={isDark}
                  icon={<PlusOutlined />}
                  onClick={() => {
                    add({ description: '', quantity: 1, unitPrice: 0, vatRate: vatRate });
                    addItem();
                  }}
                  block
                >
                  {t('documents.addRow', '+ שורה')}
                </AddRowButton>
              </>
            )}
          </Form.List>
        </ItemsSection>

        {/* Summary Section */}
        <SummarySection $isDark={isDark}>
          <SummaryRow>
            <SummaryLabel $isDark={isDark}>{t('documents.totalBeforeVat', 'סה"כ לפני מע"מ')}</SummaryLabel>
            <SummaryValue $isDark={isDark}>₪ {totals.totalAmount.toFixed(2)}</SummaryValue>
          </SummaryRow>

          <SummaryRow>
            <SummaryLabel $isDark={isDark}>{t('documents.discount', 'הנחה')}</SummaryLabel>
            <Space.Compact style={{ width: 200 }}>
              <Form.Item name="discountPercent" style={{ margin: 0, width: '50%' }}>
                <InputNumber
                  value={discountPercent}
                  onChange={(value) => {
                    setDiscountPercent(value || 0);
                    setDiscountAmount(0);
                    form.setFieldsValue({ discountPercent: value || 0, discountAmount: 0 });
                  }}
                  min={0}
                  max={100}
                  step={0.01}
                  placeholder="0"
                  style={{ width: '100%' }}
                />
              </Form.Item>
              <Button disabled style={{ pointerEvents: 'none' }}>%</Button>
            </Space.Compact>
            <SummaryValue $isDark={isDark}>% {discountPercent.toFixed(2)}</SummaryValue>
          </SummaryRow>

          <SummaryRow>
            <SummaryLabel $isDark={isDark}>{t('documents.totalAfterDiscount', 'סה"כ אחרי הנחה')}</SummaryLabel>
            <SummaryValue $isDark={isDark}>₪ {totals.amountAfterDiscount.toFixed(2)}</SummaryValue>
          </SummaryRow>

          <SummaryRow>
            <Space>
              <Form.Item name="useRounding" valuePropName="checked" style={{ margin: 0 }}>
                <Checkbox
                  checked={useRounding}
                  onChange={(e) => {
                    setUseRounding(e.target.checked);
                    form.setFieldsValue({ useRounding: e.target.checked });
                  }}
                >
                  {t('documents.rounding', 'עיגול')}
                </Checkbox>
              </Form.Item>
              {useRounding && (
                <Form.Item name="rounding" style={{ margin: 0, width: 120 }}>
                  <Space.Compact style={{ width: '100%' }}>
                    <InputNumber
                      value={rounding}
                      onChange={(value) => {
                        setRounding(value || 0);
                        form.setFieldsValue({ rounding: value || 0 });
                      }}
                      min={-999}
                      max={999}
                      step={0.01}
                      placeholder="0"
                      style={{ width: '100%' }}
                    />
                    <Button disabled style={{ pointerEvents: 'none' }}>₪</Button>
                  </Space.Compact>
                </Form.Item>
              )}
            </Space>
            <SummaryValue $isDark={isDark}>₪ {totals.rounding.toFixed(2)}</SummaryValue>
          </SummaryRow>

          <SummaryRow>
            <SummaryLabel $isDark={isDark}>{t('documents.vat', 'מע"מ')}</SummaryLabel>
            <SummaryValue $isDark={isDark}>₪ {totals.vatAfterDiscount.toFixed(2)}</SummaryValue>
          </SummaryRow>

          <TotalRow $isDark={isDark}>
            <TotalLabel $isDark={isDark} level={5}>{t('documents.totalIncludingVat', 'סה"כ כולל מע"מ')}</TotalLabel>
            <TotalValue level={4}>₪ {totals.invoiceTotal.toFixed(2)}</TotalValue>
          </TotalRow>
        </SummarySection>
      </Form>
    </DocumentContainer>
  );
});

