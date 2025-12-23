import { Form, Select, DatePicker, Input, Card, Space, Typography, Descriptions, Divider } from 'antd';
import { 
  DollarOutlined, 
  CalendarOutlined, 
  FileTextOutlined,
  HomeOutlined,
  UserOutlined
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { FormInstance } from 'antd/es/form';
import { ApartmentStore } from '../../stores/Apartments/apartment.store';
import { OwnerStore } from '../../stores/Owners/owner.store';
import { useTheme } from '../../theme/ThemeProvider';
import { useEffect, useState } from 'react';
import dayjs from 'dayjs';
import axios from 'axios';

const { Title, Text } = Typography;

interface SummaryStepProps {
  form: FormInstance;
  apartmentStore: ApartmentStore;
  ownerStore: OwnerStore;
  formData?: any;
}

export const SummaryStep = ({ form, apartmentStore, ownerStore, formData }: SummaryStepProps) => {
  const { t } = useTranslation();
  const { mode } = useTheme();
  
  // Theme-aware colors
  const isDark = mode === 'dark';
  const surfaceColor = isDark ? '#1f1f1f' : '#ffffff';
  const surfaceVariant = isDark ? '#2a2a2a' : '#f5f5f5';
  const primaryColor = isDark ? '#8b9aff' : '#667eea';
  const textPrimary = isDark ? '#ffffff' : '#262626';
  const textSecondary = isDark ? '#bfbfbf' : '#8c8c8c';
  const borderColor = isDark ? '#434343' : '#e0e0e0';
  const cardBg = isDark ? '#1f1f1f' : '#ffffff';
  const itemBg = isDark ? '#2a2a2a' : '#fafafa';
  
  // Get all values directly from form to ensure we have the latest data
  // Use form.getFieldsValue() multiple times to ensure we get the latest values
  const formValues = form.getFieldsValue();
  
  // Also try to get values using Form.useWatch as fallback - MUST be before useEffect
  const apartmentIdWatch = Form.useWatch('apartmentId', form);
  const dateWatch = Form.useWatch('date', form);
  const receiptTypeWatch = Form.useWatch('receiptType', form);
  const useOwnerDetailsWatch = Form.useWatch('useOwnerDetails', form);
  const committeeFeeMonthsWatch = Form.useWatch('committeeFeeMonths', form);
  const itemsFromFormWatch = Form.useWatch('items', form);
  const payerNameWatch = Form.useWatch('payerName', form);
  const payerIdNumberWatch = Form.useWatch('payerIdNumber', form);
  const payerPhoneWatch = Form.useWatch('payerPhone', form);
  const payerEmailWatch = Form.useWatch('payerEmail', form);
  
  // Prioritize formData (from state), then form.getFieldsValue(), then Form.useWatch
  const apartmentId = formData?.apartmentId || formValues.apartmentId || apartmentIdWatch;
  const receiptType = formData?.receiptType || formValues.receiptType || receiptTypeWatch || 'items';
  const date = formData?.date || formValues.date || dateWatch;
  const useOwnerDetails = formData?.useOwnerDetails !== undefined 
    ? formData.useOwnerDetails 
    : (formValues.useOwnerDetails !== undefined ? formValues.useOwnerDetails : (useOwnerDetailsWatch ?? true));
  const committeeFeeMonths = formData?.committeeFeeMonths || formValues.committeeFeeMonths || committeeFeeMonthsWatch || [];
  const itemsFromForm = formData?.items || formValues.items || itemsFromFormWatch || [];
  const payerName = formData?.payerName || formValues.payerName || payerNameWatch;
  const payerIdNumber = formData?.payerIdNumber || formValues.payerIdNumber || payerIdNumberWatch;
  const payerPhone = formData?.payerPhone || formValues.payerPhone || payerPhoneWatch;
  const payerEmail = formData?.payerEmail || formValues.payerEmail || payerEmailWatch;
  
  console.log('SummaryStep - All form values:', formValues);
  console.log('SummaryStep - FormData from state:', formData);
  console.log('SummaryStep - Form.useWatch values:', {
    apartmentIdWatch,
    dateWatch,
    receiptTypeWatch
  });
  console.log('SummaryStep - Extracted values:', {
    apartmentId,
    receiptType,
    date,
    dateType: typeof date,
    dateIsDayjs: dayjs.isDayjs(date),
    dateValue: date
  });
  
  // Use direct form values
  const effectiveItems = itemsFromForm;
  const effectiveCommitteeFeeMonths = committeeFeeMonths;
  
  // Calculate items and total amount
  // Get all values directly from form to ensure we have the latest data
  const allFormValues = form.getFieldsValue();
  // Always use receiptType from form directly, not from Form.useWatch
  const finalReceiptType = allFormValues.receiptType || receiptType || 'items';
  const finalCommitteeFeeMonths = effectiveCommitteeFeeMonths.length > 0 
    ? effectiveCommitteeFeeMonths 
    : (allFormValues.committeeFeeMonths || []);
  const finalItemsFromForm = effectiveItems.length > 0 
    ? effectiveItems 
    : (allFormValues.items || []);
  
  // Load apartments and owners if not loaded
  useEffect(() => {
    if (apartmentStore.apartments.length === 0) {
      apartmentStore.loadApartments();
    }
    if (ownerStore.owners.length === 0) {
      ownerStore.loadOwners();
    }
  }, [apartmentStore, ownerStore]);
  
  // Get apartment from store - try to load if not found
  const selectedApartment = apartmentId ? apartmentStore.apartments.find(a => a.id === apartmentId) : null;
  
  // State to store monthlyFee from API if apartment not found
  const [monthlyFeeFromAPI, setMonthlyFeeFromAPI] = useState<number | null>(null);
  
  // If apartment not found, try to fetch monthlyFee from API
  useEffect(() => {
    if (apartmentId && !selectedApartment && finalReceiptType === 'committeeFee' && !monthlyFeeFromAPI) {
      // Apartment might not be loaded yet, try to fetch monthlyFee from API
      console.log('SummaryStep - Apartment not found in store, fetching monthlyFee from API, apartmentId:', apartmentId);
      axios.get(`/api/committee/apartments/${apartmentId}/monthly-payments/unpaid`)
        .then(response => {
          const apiMonthlyFee = response.data.monthlyFee;
          if (apiMonthlyFee !== undefined && apiMonthlyFee !== null) {
            const fee = typeof apiMonthlyFee === 'number' ? apiMonthlyFee : Number(apiMonthlyFee);
            if (!isNaN(fee) && fee >= 0) {
              console.log('SummaryStep - Got monthlyFee from API:', fee);
              setMonthlyFeeFromAPI(fee);
            }
          }
        })
        .catch(error => {
          console.error('SummaryStep - Failed to fetch monthlyFee from API:', error);
        });
    }
  }, [apartmentId, selectedApartment, finalReceiptType, monthlyFeeFromAPI]);
  
  const ownerId = selectedApartment?.ownerId;
  const owner = ownerId ? ownerStore.owners.find(o => o.id === ownerId) : null;
  
  console.log('SummaryStep - Apartment lookup:', {
    apartmentId,
    selectedApartment: selectedApartment ? { id: selectedApartment.id, number: selectedApartment.number, monthlyFee: selectedApartment.monthlyFee } : null,
    monthlyFeeFromAPI,
    apartmentsInStore: apartmentStore.apartments.length,
    apartmentIdsInStore: apartmentStore.apartments.map(a => a.id).slice(0, 5)
  });
  
  console.log('SummaryStep - Values:', {
    receiptTypeFromWatch: receiptType,
    receiptTypeFromForm: allFormValues.receiptType,
    finalReceiptType,
    committeeFeeMonths: committeeFeeMonths.length,
    effectiveCommitteeFeeMonths: effectiveCommitteeFeeMonths.length,
    finalCommitteeFeeMonths: finalCommitteeFeeMonths.length,
    itemsFromForm: itemsFromForm.length,
    effectiveItems: effectiveItems.length,
    finalItemsFromForm: finalItemsFromForm.length,
    selectedApartment: selectedApartment ? { id: selectedApartment.id, monthlyFee: selectedApartment.monthlyFee } : null,
    allFormValues: {
      receiptType: allFormValues.receiptType,
      committeeFeeMonths: allFormValues.committeeFeeMonths?.length || 0,
      items: allFormValues.items?.length || 0
    }
  });
  
  let items: any[] = [];
  let totalAmount = 0;
  
  if (finalReceiptType === 'committeeFee') {
    // For committee fee, always generate items from selected months
    // This ensures items are always available even if not yet saved to form
    if (finalCommitteeFeeMonths.length > 0) {
      let monthlyFee = 0;
      
      // Try to get monthlyFee from selectedApartment first
      if (selectedApartment?.monthlyFee !== undefined && selectedApartment?.monthlyFee !== null) {
        monthlyFee = Number(selectedApartment.monthlyFee) || 0;
        console.log('SummaryStep - Using monthlyFee from selectedApartment:', monthlyFee);
      } else if (monthlyFeeFromAPI !== null && monthlyFeeFromAPI > 0) {
        // Use monthlyFee from API if we fetched it
        monthlyFee = monthlyFeeFromAPI;
        console.log('SummaryStep - Using monthlyFee from API:', monthlyFee);
      } else if (finalItemsFromForm.length > 0 && finalItemsFromForm[0]?.unitPrice && finalItemsFromForm[0].unitPrice > 0) {
        // Fallback: get monthlyFee from items if apartment not loaded yet
        monthlyFee = Number(finalItemsFromForm[0].unitPrice) || 0;
        console.log('SummaryStep - Using monthlyFee from items (fallback):', monthlyFee, 'from item:', finalItemsFromForm[0]);
      } else if (apartmentId) {
        // Try to get monthlyFee from apartmentStore by loading the apartment
        const apartmentFromStore = apartmentStore.apartments.find(a => a.id === apartmentId);
        if (apartmentFromStore?.monthlyFee !== undefined && apartmentFromStore?.monthlyFee !== null) {
          monthlyFee = Number(apartmentFromStore.monthlyFee) || 0;
          console.log('SummaryStep - Using monthlyFee from apartmentStore lookup:', monthlyFee);
        } else {
          // Last resort: log the issue
          console.warn('SummaryStep - Cannot determine monthlyFee, apartmentId:', apartmentId);
        }
      }
      
      console.log('SummaryStep - Generating items for committeeFee:', {
        finalCommitteeFeeMonths,
        monthlyFee,
        selectedApartmentMonthlyFee: selectedApartment?.monthlyFee,
        apartmentId,
        selectedApartmentExists: !!selectedApartment
      });
      
      items = finalCommitteeFeeMonths.map((period: any) => {
        if (period && period.month && period.year) {
          const monthName = new Date(2000, period.month - 1).toLocaleDateString('he-IL', { month: 'long' });
          return {
            description: `דמי ועד חודש ${monthName} ${period.year}`,
            quantity: 1,
            unitPrice: monthlyFee
          };
        }
        return null;
      }).filter(Boolean);
      
      console.log('SummaryStep - Generated items:', items);
    } else if (finalItemsFromForm.length > 0 && finalItemsFromForm[0]?.description?.includes('דמי ועד')) {
      // Fallback: use items from form if months not selected yet
      items = finalItemsFromForm;
      console.log('SummaryStep - Using items from form (fallback):', items);
    }
    
    totalAmount = items.reduce((sum: number, item: any) => {
      const quantity = item?.quantity || 1;
      const unitPrice = item?.unitPrice || 0;
      return sum + (quantity * unitPrice);
    }, 0);
    
    console.log('SummaryStep - Final items and total for committeeFee:', { items: items.length, totalAmount });
  } else {
    // For regular items, use items from form
    items = finalItemsFromForm;
    totalAmount = items.reduce((sum: number, item: any) => {
      const quantity = item?.quantity || 0;
      const unitPrice = item?.unitPrice || 0;
      return sum + (quantity * unitPrice);
    }, 0);
    
    console.log('SummaryStep - Final items and total for items:', { items: items.length, totalAmount });
  }
  

  const paymentPeriods = finalReceiptType === 'committeeFee' ? finalCommitteeFeeMonths : [];
  const paymentPeriodsText = paymentPeriods.map((p: any) => {
    if (p && p.month && p.year) {
      const monthName = new Date(2000, p.month - 1).toLocaleDateString('he-IL', { month: 'long' });
      return `${monthName} ${p.year}`;
    }
    return '';
  }).filter(Boolean).join(', ');

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <div>
        <Title level={5}>
          <FileTextOutlined style={{ marginLeft: 8 }} />
          {t('receipts.summary', 'סיכום')}
        </Title>
        <Text type="secondary">
          בדוק את הפרטים לפני שמירה
        </Text>
      </div>

      <Card 
        title="פרטי בסיס" 
        style={{ 
          borderRadius: 8,
          backgroundColor: cardBg,
          border: `1px solid ${borderColor}`
        }}
      >
        <Descriptions column={1} bordered size="small">
          <Descriptions.Item label={
            <span>
              <HomeOutlined style={{ marginLeft: 8 }} />
              דירה
            </span>
          }>
            {selectedApartment 
              ? `${selectedApartment.building?.name || ''} - ${selectedApartment.number || apartmentId || '-'}`
              : apartmentId ? `דירה ${apartmentId}` : '-'}
          </Descriptions.Item>
          <Descriptions.Item label={
            <span>
              <CalendarOutlined style={{ marginLeft: 8 }} />
              תאריך הקבלה
            </span>
          }>
            {date 
              ? (dayjs.isDayjs(date) 
                  ? date.format('DD/MM/YYYY') 
                  : (typeof date === 'string' 
                      ? dayjs(date).format('DD/MM/YYYY') 
                      : dayjs(date).format('DD/MM/YYYY')))
              : '-'}
          </Descriptions.Item>
          <Descriptions.Item label="סוג הכנסה">
            {finalReceiptType === 'committeeFee' ? 'דמי ועד' : 'פריטים רגילים'}
          </Descriptions.Item>
          {finalReceiptType === 'committeeFee' && paymentPeriodsText && (
            <Descriptions.Item label="חודשי תשלום">
              {paymentPeriodsText}
            </Descriptions.Item>
          )}
        </Descriptions>
      </Card>

      <Card 
        title="פרטי משלם" 
        style={{ 
          borderRadius: 8,
          backgroundColor: cardBg,
          border: `1px solid ${borderColor}`
        }}
      >
        <Descriptions column={1} bordered size="small">
          {useOwnerDetails && owner ? (
            <>
              <Descriptions.Item label={
                <span>
                  <UserOutlined style={{ marginLeft: 8 }} />
                  שם המשלם
                </span>
              }>
                {owner.name}
              </Descriptions.Item>
              {owner.idNumber && (
                <Descriptions.Item label="תעודת זהות">
                  {owner.idNumber}
                </Descriptions.Item>
              )}
              {owner.phone && (
                <Descriptions.Item label="טלפון">
                  {owner.phone}
                </Descriptions.Item>
              )}
              {owner.email && (
                <Descriptions.Item label="אימייל">
                  {owner.email}
                </Descriptions.Item>
              )}
            </>
          ) : (
            <>
              <Descriptions.Item label="שם המשלם">
                {payerName || '-'}
              </Descriptions.Item>
              {payerIdNumber && (
                <Descriptions.Item label="תעודת זהות">
                  {payerIdNumber}
                </Descriptions.Item>
              )}
              {payerPhone && (
                <Descriptions.Item label="טלפון">
                  {payerPhone}
                </Descriptions.Item>
              )}
              {payerEmail && (
                <Descriptions.Item label="אימייל">
                  {payerEmail}
                </Descriptions.Item>
              )}
            </>
          )}
        </Descriptions>
      </Card>

      <Card 
        title="פריטים" 
        style={{ 
          borderRadius: 8,
          backgroundColor: cardBg,
          border: `1px solid ${borderColor}`
        }}
      >
        {items.length > 0 ? (
          <>
            <Space direction="vertical" style={{ width: '100%' }} size="small">
              {items.map((item: any, index: number) => (
                <div 
                  key={index} 
                  style={{ 
                    padding: 16, 
                    backgroundColor: itemBg, 
                    borderRadius: 10, 
                    border: `1px solid ${borderColor}`,
                    boxShadow: isDark ? '0 1px 3px rgba(0,0,0,0.2)' : '0 1px 2px rgba(0,0,0,0.04)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text strong style={{ fontSize: 15, color: textPrimary }}>
                      {item.description || `פריט ${index + 1}`}
                    </Text>
                    <Text strong style={{ fontSize: 16, color: primaryColor, fontWeight: 600 }}>
                      {(item.quantity || 0) * (item.unitPrice || 0)} ש"ח
                    </Text>
                  </div>
                  <div style={{ marginTop: 8 }}>
                    <Text style={{ fontSize: 13, color: textSecondary }}>
                      כמות: {item.quantity || 0} × מחיר: {item.unitPrice || 0} ש"ח
                    </Text>
                  </div>
                </div>
              ))}
            </Space>
            <Divider style={{ borderColor: borderColor, margin: '20px 0' }} />
            <div style={{ textAlign: 'right', paddingTop: 8 }}>
              <Title level={4} style={{ margin: 0, color: primaryColor, fontWeight: 600 }}>
                סכום כולל: {totalAmount.toFixed(2)} ש"ח
              </Title>
            </div>
          </>
        ) : (
          <Text style={{ display: 'block', textAlign: 'center', padding: 24, color: textSecondary }}>
            אין פריטים
          </Text>
        )}
      </Card>

      <Card 
        title="פרטי תשלום" 
        style={{ 
          borderRadius: 8,
          backgroundColor: cardBg,
          border: `1px solid ${borderColor}`
        }}
      >
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <Form.Item
            name="paymentMethod"
            label={
              <span>
                <DollarOutlined style={{ marginLeft: 8 }} />
                {t('receipts.paymentMethod', 'אמצעי תשלום')}
              </span>
            }
          >
            <Select 
              placeholder={t('receipts.selectPaymentMethod', 'בחר אמצעי תשלום')}
              size="large"
            >
              <Select.Option value="מזומן">{t('receipts.cash', 'מזומן')}</Select.Option>
              <Select.Option value="צ'ק">{t('receipts.check', 'צ\'ק')}</Select.Option>
              <Select.Option value="העברה בנקאית">{t('receipts.bankTransfer', 'העברה בנקאית')}</Select.Option>
              <Select.Option value="כרטיס אשראי">{t('receipts.creditCard', 'כרטיס אשראי')}</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="paymentDate"
            label={
              <span>
                <CalendarOutlined style={{ marginLeft: 8 }} />
                {t('receipts.paymentDate', 'תאריך תשלום')}
              </span>
            }
          >
            <DatePicker 
              style={{ width: '100%' }} 
              format="DD/MM/YYYY"
              size="large"
            />
          </Form.Item>

          <Form.Item
            name="paymentReference"
            label={t('receipts.paymentReference', 'מספר הפניה/צ\'ק/העברה')}
          >
            <Input 
              placeholder={t('receipts.paymentReferencePlaceholder', 'מספר הפניה, מספר צ\'ק, או פרטי העברה')}
              size="large"
            />
          </Form.Item>

          <Form.Item
            name="description"
            label={
              <span>
                <FileTextOutlined style={{ marginLeft: 8 }} />
                {t('receipts.description', 'הערות')}
              </span>
            }
          >
            <Input.TextArea rows={3} placeholder={t('receipts.description', 'הערות')} />
          </Form.Item>
        </Space>
      </Card>
    </Space>
  );
};

