import { useState, useEffect } from 'react';
import { Form, Input, InputNumber, Button, Space, Table, Card, Typography, Radio, Select, Checkbox, Spin, Alert } from 'antd';
import { PlusOutlined, DeleteOutlined, ShoppingCartOutlined, DollarOutlined, CalendarOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { FormInstance } from 'antd/es/form';
import type { ColumnsType } from 'antd/es/table';
import { apartmentStore } from '../../stores/Apartments/apartment.store';
import { apartmentService } from '../../stores/Apartments/apartment.service';
import { useTheme } from '../../theme/ThemeProvider';
import axios from 'axios';

const { Title, Text } = Typography;

interface ItemsStepProps {
  form: FormInstance;
}

interface ReceiptItem {
  key: string;
  description: string;
  sku?: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export const ItemsStep = ({ form }: ItemsStepProps) => {
  const { t } = useTranslation();
  const { mode } = useTheme();
  const receiptType = Form.useWatch('receiptType', form) || 'items';
  const apartmentId = Form.useWatch('apartmentId', form);
  const selectedApartment = apartmentStore.apartments.find(a => a.id === apartmentId);
  const [monthlyFee, setMonthlyFee] = useState<number>(0);
  
  // Theme-aware colors (Material Design inspired)
  const isDark = mode === 'dark';
  const surfaceColor = isDark ? '#1f1f1f' : '#ffffff';
  const surfaceVariant = isDark ? '#2a2a2a' : '#f5f5f5';
  const primaryColor = isDark ? '#8b9aff' : '#667eea';
  const primaryLight = isDark ? 'rgba(139, 154, 255, 0.1)' : 'rgba(102, 126, 234, 0.08)';
  const primaryHover = isDark ? 'rgba(139, 154, 255, 0.15)' : 'rgba(102, 126, 234, 0.12)';
  const successColor = isDark ? '#52c41a' : '#52c41a';
  const successBg = isDark ? 'rgba(82, 196, 26, 0.1)' : 'rgba(82, 196, 26, 0.06)';
  const warningColor = isDark ? '#faad14' : '#faad14';
  const warningBg = isDark ? 'rgba(250, 173, 20, 0.1)' : 'rgba(250, 173, 20, 0.06)';
  const textPrimary = isDark ? '#ffffff' : '#262626';
  const textSecondary = isDark ? '#bfbfbf' : '#8c8c8c';
  const borderColor = isDark ? '#434343' : '#e0e0e0';
  const dividerColor = isDark ? '#303030' : '#f0f0f0';
  
  // Debug: log form values
  useEffect(() => {
    const formValues = form.getFieldsValue();
    console.log('ItemsStep - Form values:', {
      receiptType: formValues.receiptType,
      apartmentId: formValues.apartmentId,
      allValues: formValues
    });
  }, [form, receiptType, apartmentId]);
  
  // Load apartment details and update monthlyFee when apartmentId changes
  // For 'items' type, load from store. For 'committeeFee', will be loaded from API (don't override)
  useEffect(() => {
    // Only load from store if receiptType is 'items'
    // For 'committeeFee', monthlyFee will be loaded from unpaid-months API in the other useEffect
    if (apartmentId && receiptType === 'items') {
      const apartment = apartmentStore.apartments.find(a => a.id === apartmentId);
      if (apartment) {
        const rawFee = apartment.monthlyFee;
        const fee = (rawFee !== undefined && rawFee !== null && rawFee !== '') 
          ? Number(rawFee) 
          : 0;
        setMonthlyFee(isNaN(fee) ? 0 : fee);
      } else {
        // Apartment not in store, try to load it
        apartmentService.getById(apartmentId).then((apt) => {
          const rawFee = apt.monthlyFee;
          const fee = (rawFee !== undefined && rawFee !== null && rawFee !== '') 
            ? Number(rawFee) 
            : 0;
          setMonthlyFee(isNaN(fee) ? 0 : fee);
          apartmentStore.loadApartments();
        }).catch((error) => {
          console.error('ItemsStep - Failed to load apartment:', error);
          setMonthlyFee(0);
        });
      }
    } else if (receiptType === 'committeeFee' && apartmentId) {
      // For committeeFee, don't set monthlyFee here - it will be set from API
      // But we can set it from store as initial value
      const apartment = apartmentStore.apartments.find(a => a.id === apartmentId);
      if (apartment && apartment.monthlyFee !== undefined && apartment.monthlyFee !== null) {
        const fee = Number(apartment.monthlyFee) || 0;
        // Only set if not already set (to avoid overriding API value)
        setMonthlyFee(prev => prev === 0 ? fee : prev);
      }
    } else if (!apartmentId) {
      // Only reset if no apartment selected
      setMonthlyFee(0);
    }
  }, [apartmentId, receiptType]);
  const committeeFeeMonths = Form.useWatch('committeeFeeMonths', form) || [];
  const itemsFromForm = Form.useWatch('items', form) || [];
  
  const [unpaidMonths, setUnpaidMonths] = useState<Array<{ month: number; year: number }>>([]);
  const [loadingUnpaidMonths, setLoadingUnpaidMonths] = useState(false);
  const [unpaidMonthsError, setUnpaidMonthsError] = useState<string | null>(null);
  
  // Track committeeFeeMonths with useState to ensure updates
  const [committeeFeeMonthsState, setCommitteeFeeMonthsState] = useState<Array<{ month: number; year: number }>>([]);
  
  // Track items with useState to ensure updates
  const [itemsState, setItemsState] = useState<any[]>([]);
  
  // Sync committeeFeeMonths from form to state when form value changes
  useEffect(() => {
    const formMonths = form.getFieldValue('committeeFeeMonths') || [];
    const formMonthsStr = JSON.stringify(formMonths);
    const stateMonthsStr = JSON.stringify(committeeFeeMonthsState);
    if (formMonthsStr !== stateMonthsStr) {
      setCommitteeFeeMonthsState(formMonths);
    }
  }, [committeeFeeMonths]); // Watch the Form.useWatch value
  
  // Use state value instead of Form.useWatch for more reliable updates
  const effectiveCommitteeFeeMonths = committeeFeeMonths.length > 0 ? committeeFeeMonths : committeeFeeMonthsState;
  
  // Sync items from form to state
  useEffect(() => {
    const formItems = form.getFieldValue('items') || [];
    const formItemsStr = JSON.stringify(formItems);
    const stateItemsStr = JSON.stringify(itemsState);
    if (formItemsStr !== stateItemsStr) {
      setItemsState(formItems);
    }
  }, [itemsFromForm]);
  
  // Use state value for items
  const items = itemsFromForm.length > 0 ? itemsFromForm : itemsState;
  
  // Auto-generate items when committeeFeeMonths or monthlyFee changes
  useEffect(() => {
    if (receiptType === 'committeeFee' && effectiveCommitteeFeeMonths.length > 0 && monthlyFee > 0) {
      const generatedItems = effectiveCommitteeFeeMonths.map((period: any) => {
        if (period && period.month && period.year) {
          const monthName = new Date(2000, period.month - 1).toLocaleDateString('he-IL', { month: 'long' });
          return {
            description: `דמי ועד חודש ${monthName} ${period.year}`,
            quantity: 1,
            unitPrice: monthlyFee,
            sku: ''
          };
        }
        return null;
      }).filter(Boolean);
      
      // Always update to ensure items are synced
      form.setFieldsValue({ items: generatedItems });
      setItemsState(generatedItems);
    } else if (receiptType === 'committeeFee' && effectiveCommitteeFeeMonths.length === 0) {
      // Clear items if no months selected
      form.setFieldsValue({ items: [] });
      setItemsState([]);
    }
  }, [receiptType, effectiveCommitteeFeeMonths, monthlyFee, form]);

  // Calculate total amount
  let totalAmount = 0;
  if (receiptType === 'items') {
    totalAmount = items.reduce((sum: number, item: any) => {
      const quantity = item?.quantity || 0;
      const unitPrice = item?.unitPrice || 0;
      return sum + (quantity * unitPrice);
    }, 0);
  } else if (receiptType === 'committeeFee') {
    totalAmount = effectiveCommitteeFeeMonths.length * monthlyFee;
  }

  const tableData = items.map((item: any, index: number) => ({
    key: index.toString(),
    ...item
  }));

  // Load unpaid months when apartment is selected and receipt type is committeeFee
  // Using the new simplified API endpoint
  useEffect(() => {
    const formApartmentId = form.getFieldValue('apartmentId');
    console.log('ItemsStep - useEffect triggered:', { 
      receiptType, 
      apartmentId, 
      formApartmentId,
      hasApartmentId: !!apartmentId,
      hasFormApartmentId: !!formApartmentId,
      apartmentsInStore: apartmentStore.apartments.length
    });
    
    // Use apartmentId from form if available, otherwise use the watched value
    const effectiveApartmentId = apartmentId || formApartmentId;
    
    if (receiptType === 'committeeFee' && effectiveApartmentId) {
      console.log('ItemsStep - Conditions met, calling API for apartment:', effectiveApartmentId);
      setLoadingUnpaidMonths(true);
      setUnpaidMonthsError(null);
      
      // Use the new simplified API endpoint
      console.log('ItemsStep - Calling API for apartment:', effectiveApartmentId);
      axios.get(`/api/committee/apartments/${effectiveApartmentId}/monthly-payments/unpaid`)
        .then(response => {
          console.log('ItemsStep - Full API response:', JSON.stringify(response.data, null, 2));
          const unpaidMonthsData = response.data.unpaidMonths || [];
          const apiMonthlyFee = response.data.monthlyFee;
          
          console.log('ItemsStep - Parsed data:', {
            unpaidMonthsCount: unpaidMonthsData.length,
            apiMonthlyFee,
            apiMonthlyFeeType: typeof apiMonthlyFee,
            apiMonthlyFeeIsNull: apiMonthlyFee === null,
            apiMonthlyFeeIsUndefined: apiMonthlyFee === undefined
          });
          
          setUnpaidMonths(unpaidMonthsData);
          
          // Update monthlyFee from API response - ALWAYS set it if it exists
          if (apiMonthlyFee !== undefined && apiMonthlyFee !== null) {
            const fee = typeof apiMonthlyFee === 'number' ? apiMonthlyFee : Number(apiMonthlyFee);
            if (!isNaN(fee) && fee >= 0) {
              console.log('ItemsStep - Setting monthlyFee from API:', fee, 'type:', typeof fee);
              setMonthlyFee(fee);
            } else {
              console.warn('ItemsStep - Invalid monthlyFee from API, trying store:', apiMonthlyFee);
              // Try fallback to store
              const apartment = apartmentStore.apartments.find(a => a.id === effectiveApartmentId);
              if (apartment && apartment.monthlyFee !== undefined && apartment.monthlyFee !== null) {
                const storeFee = Number(apartment.monthlyFee) || 0;
                console.log('ItemsStep - Using monthlyFee from store as fallback:', storeFee);
                setMonthlyFee(storeFee);
              } else {
                console.warn('ItemsStep - No monthlyFee in store either, setting to 0');
                setMonthlyFee(0);
              }
            }
          } else {
            // Fallback to store value
            console.log('ItemsStep - monthlyFee not in API response (null/undefined), using store');
            const apartment = apartmentStore.apartments.find(a => a.id === effectiveApartmentId);
            if (apartment && apartment.monthlyFee !== undefined && apartment.monthlyFee !== null) {
              const fee = Number(apartment.monthlyFee) || 0;
              console.log('ItemsStep - Setting monthlyFee from store:', fee);
              setMonthlyFee(fee);
            } else {
              console.warn('ItemsStep - No monthlyFee found in API or store, setting to 0');
              setMonthlyFee(0);
            }
          }
          
          // If no unpaid months, show message
          if (unpaidMonthsData.length === 0) {
            setUnpaidMonthsError('כל החודשים שולמו עבור דירה זו');
          }
          setLoadingUnpaidMonths(false);
        })
        .catch(error => {
          console.error('ItemsStep - Error loading unpaid months:', error);
          setUnpaidMonthsError('שגיאה בטעינת חודשים שלא שולמו');
          setLoadingUnpaidMonths(false);
          // On error, try to get monthlyFee from store
          const apartment = apartmentStore.apartments.find(a => a.id === effectiveApartmentId);
          if (apartment && apartment.monthlyFee !== undefined && apartment.monthlyFee !== null) {
            const fee = Number(apartment.monthlyFee) || 0;
            setMonthlyFee(fee);
          } else {
            setMonthlyFee(0);
          }
        });
    } else {
      setUnpaidMonths([]);
      setUnpaidMonthsError(null);
    }
  }, [receiptType, apartmentId, form]);

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <div style={{ marginBottom: 8 }}>
        <Title level={5} style={{ marginBottom: 8, color: textPrimary, fontWeight: 600 }}>
          <ShoppingCartOutlined style={{ marginLeft: 8, color: primaryColor }} />
          {t('receipts.items', 'פריטים')}
        </Title>
        <Text style={{ fontSize: 14, color: textSecondary }}>
          בחר סוג הכנסה והוסף את הפריטים עבורם נוצרת הקבלה
        </Text>
      </div>

      <Card 
        style={{ 
          borderRadius: 12, 
          marginBottom: 24,
          backgroundColor: surfaceColor,
          border: `1px solid ${borderColor}`,
          boxShadow: isDark ? '0 2px 8px rgba(0,0,0,0.3)' : '0 1px 3px rgba(0,0,0,0.08)'
        }}
        bodyStyle={{ padding: '20px 24px' }}
      >
        <Form.Item
          name="receiptType"
          rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
        >
          <Radio.Group 
            value={receiptType}
            onChange={(e) => {
              form.setFieldsValue({ receiptType: e.target.value });
              if (e.target.value === 'items') {
                form.setFieldsValue({ 
                  items: [{ description: '', quantity: 1, unitPrice: 0 }],
                  committeeFeeMonths: []
                });
              } else {
                form.setFieldsValue({ 
                  items: [],
                  committeeFeeMonths: [{ month: new Date().getMonth() + 1, year: new Date().getFullYear() }]
                });
              }
            }}
            style={{ width: '100%' }}
          >
            <Space direction="vertical" style={{ width: '100%' }} size={16}>
              <Radio value="items">
                <div style={{ padding: '4px 0' }}>
                  <Text strong style={{ fontSize: 15, color: textPrimary, display: 'block', marginBottom: 4 }}>
                    פריטים רגילים
                  </Text>
                  <Text style={{ fontSize: 13, color: textSecondary, display: 'block' }}>
                    הוסף פריטים ידנית עם תיאור, כמות ומחיר
                  </Text>
                </div>
              </Radio>
              <Radio value="committeeFee">
                <div style={{ padding: '4px 0' }}>
                  <Text strong style={{ fontSize: 15, color: textPrimary, display: 'block', marginBottom: 4 }}>
                    דמי ועד
                  </Text>
                  <Text style={{ fontSize: 13, color: textSecondary, display: 'block' }}>
                    תשלום חודשי אוטומטי לפי דמי ועד של הדירה
                  </Text>
                </div>
              </Radio>
            </Space>
          </Radio.Group>
        </Form.Item>
      </Card>

      {receiptType === 'items' ? (
        <Form.Item
          name="items"
          rules={[
            {
              validator: async (_, items) => {
                if (!items || !Array.isArray(items) || items.length === 0) {
                  return Promise.reject(new Error('יש להוסיף לפחות פריט אחד'));
                }
                // Filter out empty items
                const validItems = items.filter((item: any) => {
                  if (!item || typeof item !== 'object') return false;
                  const hasDescription = item.description !== undefined && 
                                        item.description !== null && 
                                        String(item.description).trim() !== '';
                  const hasQuantity = item.quantity !== undefined && 
                                     item.quantity !== null && 
                                     typeof item.quantity === 'number' && 
                                     item.quantity > 0;
                  const hasUnitPrice = item.unitPrice !== undefined && 
                                       item.unitPrice !== null && 
                                       typeof item.unitPrice === 'number' && 
                                       item.unitPrice > 0;
                  return hasDescription && hasQuantity && hasUnitPrice;
                });
                if (validItems.length === 0) {
                  return Promise.reject(new Error('יש להוסיף לפחות פריט אחד תקין עם תיאור, כמות ומחיר'));
                }
              }
            }
          ]}
        >
          <Form.List name="items">
          {(fields, { add, remove }, { errors }) => {
            const columns: ColumnsType<ReceiptItem> = [
              {
                title: t('receipts.itemDescription', 'תיאור'),
                dataIndex: 'description',
                key: 'description',
                render: (_, record, index) => {
                  const field = fields[index];
                  if (!field) return null;
                  const { key, ...fieldProps } = field;
                  return (
                    <Form.Item
                      key={key}
                      {...fieldProps}
                      name={[field.name, 'description']}
                      rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
                      style={{ marginBottom: 0 }}
                    >
                      <Input placeholder={t('receipts.itemDescription', 'תיאור הפריט')} />
                    </Form.Item>
                  );
                },
              },
              {
                title: t('receipts.sku', 'מק"ט'),
                dataIndex: 'sku',
                key: 'sku',
                width: 120,
                render: (_, record, index) => {
                  const field = fields[index];
                  if (!field) return null;
                  const { key, ...fieldProps } = field;
                  return (
                    <Form.Item
                      key={key}
                      {...fieldProps}
                      name={[field.name, 'sku']}
                      style={{ marginBottom: 0 }}
                    >
                      <Input placeholder={t('receipts.sku', 'מק"ט')} />
                    </Form.Item>
                  );
                },
              },
              {
                title: t('receipts.quantity', 'כמות'),
                dataIndex: 'quantity',
                key: 'quantity',
                width: 120,
                render: (_, record, index) => {
                  const field = fields[index];
                  if (!field) return null;
                  const { key, ...fieldProps } = field;
                  return (
                    <Form.Item
                      key={key}
                      {...fieldProps}
                      name={[field.name, 'quantity']}
                      rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
                      style={{ marginBottom: 0 }}
                    >
                      <InputNumber 
                        min={0.01} 
                        step={0.01} 
                        placeholder={t('receipts.quantity', 'כמות')}
                        style={{ width: '100%' }}
                      />
                    </Form.Item>
                  );
                },
              },
              {
                title: t('receipts.unitPrice', 'מחיר ליחידה'),
                dataIndex: 'unitPrice',
                key: 'unitPrice',
                width: 150,
                render: (_, record, index) => {
                  const field = fields[index];
                  if (!field) return null;
                  const { key, ...fieldProps } = field;
                  return (
                    <Form.Item
                      key={key}
                      {...fieldProps}
                      name={[field.name, 'unitPrice']}
                      rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
                      style={{ marginBottom: 0 }}
                    >
                      <InputNumber 
                        min={0} 
                        step={0.01} 
                        placeholder={t('receipts.unitPrice', 'מחיר')}
                        style={{ width: '100%' }}
                        addonAfter='ש"ח'
                      />
                    </Form.Item>
                  );
                },
              },
              {
                title: t('receipts.total', 'סכום'),
                key: 'total',
                width: 150,
                render: (_, record, index) => {
                  const field = fields[index];
                  if (!field) return null;
                  return (
                    <Form.Item
                      noStyle
                      shouldUpdate={(prevValues, currentValues) => {
                        const prevItem = prevValues.items?.[field.name];
                        const currentItem = currentValues.items?.[field.name];
                        return prevItem?.quantity !== currentItem?.quantity || prevItem?.unitPrice !== currentItem?.unitPrice;
                      }}
                    >
                      {({ getFieldValue }) => {
                        const quantity = getFieldValue(['items', field.name, 'quantity']) || 0;
                        const unitPrice = getFieldValue(['items', field.name, 'unitPrice']) || 0;
                        const total = quantity * unitPrice;
                        return (
                          <InputNumber 
                            value={total} 
                            disabled 
                            style={{ width: '100%' }}
                            addonAfter='ש"ח'
                          />
                        );
                      }}
                    </Form.Item>
                  );
                },
              },
              {
                title: t('common.actions', 'פעולות'),
                key: 'actions',
                width: 100,
                render: (_, record, index) => {
                  const field = fields[index];
                  if (!field) return null;
                  return (
                    <Button 
                      type="text" 
                      danger 
                      icon={<DeleteOutlined />}
                      onClick={() => {
                        if (fields.length > 1) {
                          remove(field.name);
                        } else {
                          form.setFieldsValue({
                            items: [{ description: '', quantity: 1, unitPrice: 0 }]
                          });
                        }
                      }}
                      disabled={fields.length <= 1}
                    />
                  );
                },
              },
            ];

            return (
              <>
                <div style={{ 
                  borderRadius: 12, 
                  overflow: 'hidden',
                  border: `1px solid ${borderColor}`,
                  backgroundColor: surfaceColor
                }}>
                  <Table
                    columns={columns}
                    dataSource={tableData}
                    pagination={false}
                    size="middle"
                    scroll={{ x: 'max-content' }}
                    style={{ backgroundColor: surfaceColor }}
                  />
                </div>
                {errors && (
                  <div style={{ 
                    color: isDark ? '#ff7875' : '#ff4d4f', 
                    marginTop: 12,
                    padding: '12px 16px',
                    borderRadius: 8,
                    backgroundColor: isDark ? 'rgba(255, 77, 79, 0.1)' : '#fff1f0',
                    border: `1px solid ${isDark ? 'rgba(255, 77, 79, 0.3)' : '#ffccc7'}`
                  }}>
                    {errors.map((error, index) => (
                      <div key={index} style={{ fontSize: 13 }}>{error}</div>
                    ))}
                  </div>
                )}
                <Button 
                  type="dashed" 
                  onClick={() => add()}
                  block 
                  icon={<PlusOutlined />}
                  size="large"
                  style={{ 
                    marginTop: 20,
                    height: 48,
                    borderRadius: 12,
                    borderColor: borderColor,
                    borderStyle: 'dashed',
                    borderWidth: 2,
                    color: textSecondary,
                    fontWeight: 500
                  }}
                >
                  {t('receipts.addItem', 'הוסף פריט')}
                </Button>
              </>
            );
          }}
          </Form.List>
        </Form.Item>
      ) : (
        <>
          <Card 
            style={{ 
              borderRadius: 12, 
              marginBottom: 24,
              border: `1px solid ${monthlyFee > 0 ? (isDark ? 'rgba(82, 196, 26, 0.3)' : '#e8f5e9') : (isDark ? 'rgba(250, 173, 20, 0.3)' : '#fff3e0')}`,
              backgroundColor: monthlyFee > 0 ? (isDark ? 'rgba(82, 196, 26, 0.08)' : '#f6ffed') : (isDark ? 'rgba(250, 173, 20, 0.08)' : '#fffbe6'),
              boxShadow: isDark ? '0 2px 8px rgba(0,0,0,0.3)' : '0 1px 3px rgba(0,0,0,0.08)'
            }}
            bodyStyle={{ padding: '20px 24px' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: monthlyFee === 0 ? 16 : 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 40,
                  height: 40,
                  borderRadius: '50%',
                  backgroundColor: monthlyFee > 0 ? (isDark ? 'rgba(82, 196, 26, 0.2)' : successBg) : (isDark ? 'rgba(250, 173, 20, 0.2)' : warningBg),
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <DollarOutlined style={{ fontSize: 20, color: monthlyFee > 0 ? successColor : warningColor }} />
                </div>
                <Text strong style={{ fontSize: 16, color: textPrimary }}>תשלום חודשי לדירה</Text>
              </div>
              <div style={{ 
                padding: '10px 20px', 
                borderRadius: 12,
                backgroundColor: monthlyFee > 0 ? (isDark ? 'rgba(82, 196, 26, 0.15)' : successBg) : (isDark ? 'rgba(255, 77, 79, 0.15)' : '#fff1f0'),
                border: `1px solid ${monthlyFee > 0 ? (isDark ? 'rgba(82, 196, 26, 0.3)' : '#b7eb8f') : (isDark ? 'rgba(255, 77, 79, 0.3)' : '#ffccc7')}`
              }}>
                <Text 
                  strong 
                  style={{ 
                    fontSize: 18, 
                    color: monthlyFee > 0 ? successColor : (isDark ? '#ff7875' : '#cf1322'),
                    fontWeight: 600,
                    fontFamily: 'system-ui, -apple-system, sans-serif',
                    letterSpacing: '0.5px'
                  }}
                >
                  {monthlyFee > 0 ? `${monthlyFee.toFixed(2)} ש"ח` : 'לא הוגדר'}
                </Text>
              </div>
            </div>
            {monthlyFee === 0 && (
              <Alert
                message="תשלום חודשי לא הוגדר"
                description="אנא הגדר תשלום חודשי לדירה זו בדף ניהול הדירות לפני יצירת קבלה לדמי ועד."
                type="warning"
                icon={<ExclamationCircleOutlined />}
                showIcon
                style={{ marginTop: 16, borderRadius: 8 }}
              />
            )}
          </Card>

          {loadingUnpaidMonths ? (
            <Card 
              style={{ 
                borderRadius: 12, 
                marginBottom: 24, 
                textAlign: 'center', 
                padding: '60px 0',
                backgroundColor: surfaceColor,
                border: `1px solid ${borderColor}`
              }}
            >
              <Spin size="large" tip={<span style={{ color: textSecondary, marginTop: 16 }}>טוען חודשים שלא שולמו...</span>} />
            </Card>
          ) : monthlyFee === 0 ? (
            // Don't show unpaid months section if monthlyFee is not defined
            null
          ) : unpaidMonthsError ? (
            <Alert
              message={unpaidMonthsError}
              type="warning"
              icon={<ExclamationCircleOutlined />}
              style={{ 
                marginBottom: 24, 
                borderRadius: 12,
                backgroundColor: isDark ? 'rgba(250, 173, 20, 0.1)' : '#fffbe6',
                border: `1px solid ${isDark ? 'rgba(250, 173, 20, 0.3)' : '#ffe58f'}`
              }}
              showIcon
            />
          ) : unpaidMonths.length === 0 ? (
            <Alert
              message="כל החודשים שולמו עבור דירה זו"
              description="אין חודשים שלא שולמו עבור דירה זו. אם ברצונך ליצור קבלה עבור חודש שכבר שולם, אנא בחר 'פריטים רגילים' במקום 'דמי ועד'."
              type="info"
              icon={<ExclamationCircleOutlined />}
              style={{ 
                marginBottom: 24, 
                borderRadius: 12,
                backgroundColor: isDark ? 'rgba(24, 144, 255, 0.1)' : '#e6f7ff',
                border: `1px solid ${isDark ? 'rgba(24, 144, 255, 0.3)' : '#91d5ff'}`
              }}
              showIcon
            />
          ) : (
            <Card 
              title={
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <CalendarOutlined style={{ fontSize: 18, color: primaryColor }} />
                  <Text strong style={{ fontSize: 16, color: textPrimary }}>
                    {t('receipts.paymentPeriods', 'חודשי תשלום שלא שולמו')}
                  </Text>
                </span>
              }
              style={{ 
                borderRadius: 12, 
                marginBottom: 24,
                backgroundColor: surfaceColor,
                border: `1px solid ${borderColor}`,
                boxShadow: isDark ? '0 2px 8px rgba(0,0,0,0.3)' : '0 1px 3px rgba(0,0,0,0.08)'
              }}
              bodyStyle={{ padding: '20px 24px' }}
            >
              <Form.Item
                name="committeeFeeMonths"
                rules={[
                  { required: true, message: t('common.required', 'שדה חובה') },
                  {
                    validator: async (_, months) => {
                      if (!months || !Array.isArray(months) || months.length === 0) {
                        return Promise.reject(new Error('יש לבחור לפחות חודש אחד'));
                      }
                      if (monthlyFee === 0) {
                        return Promise.reject(new Error('לא ניתן ליצור קבלה לדמי ועד ללא תשלום חודשי מוגדר'));
                      }
                    }
                  }
                ]}
                tooltip="בחר את החודשים שלא שולמו עבורם נוצרת הקבלה"
                getValueFromEvent={(checkedValues) => {
                  return checkedValues.map((value: any) => {
                    const [year, month] = String(value).split('-').map(Number);
                    return { year, month };
                  });
                }}
                getValueProps={(value) => {
                  return {
                    value: value ? value.map((p: any) => p && p.year && p.month ? `${p.year}-${p.month}` : '').filter(Boolean) : []
                  };
                }}
              >
                <Checkbox.Group
                  style={{ width: '100%' }}
                  onChange={(checkedValues) => {
                    const result = checkedValues.map((value: any) => {
                      const [year, month] = String(value).split('-').map(Number);
                      return { year, month };
                    });
                    form.setFieldsValue({ committeeFeeMonths: result });
                    setCommitteeFeeMonthsState(result);
                    // Items will be auto-generated by useEffect
                  }}
                >
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
                    {unpaidMonths.map((period) => {
                      const monthName = new Date(2000, period.month - 1).toLocaleDateString('he-IL', { month: 'long' });
                      const value = `${period.year}-${period.month}`;
                      const isSelected = effectiveCommitteeFeeMonths.some((p: any) => p && p.year === period.year && p.month === period.month);
                      return (
                        <Checkbox key={value} value={value} style={{ margin: 0 }}>
                          <Card 
                            size="small" 
                            hoverable
                            style={{ 
                              backgroundColor: isSelected ? primaryLight : surfaceVariant, 
                              borderRadius: 12,
                              border: isSelected ? `2px solid ${primaryColor}` : `1px solid ${borderColor}`,
                              transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                              marginTop: 8,
                              cursor: 'pointer',
                              boxShadow: isSelected 
                                ? (isDark ? `0 4px 12px rgba(102, 126, 234, 0.2)` : `0 2px 8px rgba(102, 126, 234, 0.15)`)
                                : 'none'
                            }}
                            bodyStyle={{ padding: '16px' }}
                            onMouseEnter={(e) => {
                              if (!isSelected) {
                                e.currentTarget.style.backgroundColor = isDark ? '#2a2a2a' : '#fafafa';
                                e.currentTarget.style.borderColor = primaryColor;
                              }
                            }}
                            onMouseLeave={(e) => {
                              if (!isSelected) {
                                e.currentTarget.style.backgroundColor = surfaceVariant;
                                e.currentTarget.style.borderColor = borderColor;
                              }
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <div>
                                <Text strong style={{ 
                                  fontSize: 15, 
                                  color: isSelected ? primaryColor : textPrimary, 
                                  display: 'block', 
                                  marginBottom: 6,
                                  fontWeight: 600
                                }}>
                                  {monthName} {period.year}
                                </Text>
                                <Text style={{ fontSize: 12, color: textSecondary }}>
                                  חודש שלא שולם
                                </Text>
                              </div>
                              <div style={{ 
                                padding: '6px 14px', 
                                borderRadius: 8,
                                backgroundColor: isSelected ? primaryColor : (isDark ? '#2a2a2a' : '#f0f0f0'),
                                transition: 'all 0.2s'
                              }}>
                                <Text strong style={{ 
                                  fontSize: 14, 
                                  color: isSelected ? '#fff' : textSecondary, 
                                  fontFamily: 'system-ui, -apple-system, sans-serif',
                                  fontWeight: 600
                                }}>
                                  {monthlyFee.toFixed(2)} ש"ח
                                </Text>
                              </div>
                            </div>
                          </Card>
                        </Checkbox>
                      );
                    })}
                  </div>
                </Checkbox.Group>
              </Form.Item>
            </Card>
          )}

              {items.length > 0 && (
                <Card 
                  style={{ 
                    borderRadius: 12, 
                    backgroundColor: primaryLight, 
                    marginTop: 24, 
                    boxShadow: isDark ? '0 2px 8px rgba(0,0,0,0.3)' : '0 1px 3px rgba(0,0,0,0.08)',
                    border: `1px solid ${isDark ? 'rgba(102, 126, 234, 0.3)' : 'rgba(102, 126, 234, 0.2)'}`
                  }}
                  bodyStyle={{ padding: '20px 24px' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
                    <div style={{
                      width: 36,
                      height: 36,
                      borderRadius: '50%',
                      backgroundColor: isDark ? 'rgba(102, 126, 234, 0.2)' : 'rgba(102, 126, 234, 0.1)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <ShoppingCartOutlined style={{ fontSize: 18, color: primaryColor }} />
                    </div>
                    <Title level={5} style={{ margin: 0, color: textPrimary, fontWeight: 600 }}>
                      פריטים שייווצרו אוטומטית
                    </Title>
                  </div>
                  <Space direction="vertical" style={{ width: '100%' }} size={12}>
                    {items.map((item: any, index: number) => {
                      if (item && item.description) {
                        return (
                          <div 
                            key={index} 
                            style={{ 
                              padding: '16px', 
                              backgroundColor: surfaceColor, 
                              borderRadius: 10,
                              border: `1px solid ${isDark ? 'rgba(102, 126, 234, 0.2)' : 'rgba(102, 126, 234, 0.15)'}`,
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              boxShadow: isDark ? '0 1px 3px rgba(0,0,0,0.2)' : '0 1px 2px rgba(0,0,0,0.04)',
                              transition: 'all 0.2s'
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                              <div style={{ 
                                width: 6, 
                                height: 6, 
                                borderRadius: '50%', 
                                backgroundColor: primaryColor 
                              }} />
                              <Text strong style={{ fontSize: 15, color: textPrimary, fontWeight: 500 }}>
                                {item.description}
                              </Text>
                            </div>
                            <div style={{ 
                              padding: '6px 14px', 
                              borderRadius: 8,
                              backgroundColor: isDark ? 'rgba(102, 126, 234, 0.15)' : primaryLight
                            }}>
                              <Text strong style={{ 
                                fontSize: 14, 
                                color: primaryColor, 
                                fontFamily: 'system-ui, -apple-system, sans-serif',
                                fontWeight: 600
                              }}>
                                {((item.quantity || 0) * (item.unitPrice || 0)).toFixed(2)} ש"ח
                              </Text>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    })}
                  </Space>
                </Card>
              )}
        </>
      )}

          <Card 
            style={{ 
              background: isDark 
                ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              borderRadius: 16,
              marginTop: 32,
              boxShadow: isDark 
                ? '0 8px 24px rgba(102, 126, 234, 0.4)' 
                : '0 4px 16px rgba(102, 126, 234, 0.25)',
              border: 'none',
              position: 'relative',
              overflow: 'hidden'
            }}
            bodyStyle={{ padding: '24px 28px', position: 'relative', zIndex: 1 }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text strong style={{ 
                fontSize: 18, 
                color: '#fff',
                fontWeight: 500,
                letterSpacing: '0.3px'
              }}>
                {t('receipts.totalAmount', 'סכום כולל')}
              </Text>
              <Text strong style={{ 
                fontSize: 28, 
                color: '#fff', 
                fontFamily: 'system-ui, -apple-system, sans-serif', 
                fontWeight: 700,
                letterSpacing: '0.5px'
              }}>
                {totalAmount.toFixed(2)} ש"ח
              </Text>
            </div>
          </Card>
    </Space>
  );
};
