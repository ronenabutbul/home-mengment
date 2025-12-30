import { useState, useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import { 
  Modal, 
  Form, 
  Steps, 
  Card, 
  Space, 
  Button, 
  App,
  Typography,
  Divider,
  Spin
} from 'antd';
import { 
  FileTextOutlined, 
  UserOutlined, 
  ShoppingCartOutlined, 
  CheckCircleOutlined,
  ArrowLeftOutlined,
  ArrowRightOutlined
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';
import axios from 'axios';
import { receiptStore } from '../stores/Receipts/receipt.store';
import { apartmentStore } from '../stores/Apartments/apartment.store';
import { ownerStore } from '../stores/Owners/owner.store';
import { BasicDetailsStep } from './CreateReceiptSteps/BasicDetailsStep';
import { PayerDetailsStep } from './CreateReceiptSteps/PayerDetailsStep';
import { ItemsStep } from './CreateReceiptSteps/ItemsStep';
import { SummaryStep } from './CreateReceiptSteps/SummaryStep';

const { Title } = Typography;

interface CreateReceiptModalProps {
  visible: boolean;
  onCancel: () => void;
  onSuccess: () => void;
}

const steps = [
  {
    title: 'פרטי בסיס',
    icon: <FileTextOutlined />,
  },
  {
    title: 'פרטי משלם',
    icon: <UserOutlined />,
  },
  {
    title: 'פריטים',
    icon: <ShoppingCartOutlined />,
  },
  {
    title: 'סיכום',
    icon: <CheckCircleOutlined />,
  },
];

export const CreateReceiptModal = observer(({ visible, onCancel, onSuccess }: CreateReceiptModalProps) => {
  const { t } = useTranslation();
  const { message: antdMessage } = App.useApp();
  const [form] = Form.useForm();
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [useOwnerDetails, setUseOwnerDetails] = useState(true);
  
  // Store form values in state to ensure they persist across steps
  const [formData, setFormData] = useState<any>({
    apartmentId: undefined,
    date: dayjs(),
    receiptType: 'items',
    items: [{ description: '', quantity: 1, unitPrice: 0 }],
    committeeFeeMonths: [],
    useOwnerDetails: true
  });

  useEffect(() => {
    if (visible) {
      form.resetFields();
      setCurrentStep(0);
      setIsSubmitting(false);
      const initialData = {
        useOwnerDetails: true,
        date: dayjs(),
        receiptType: 'items',
        items: [{ description: '', quantity: 1, unitPrice: 0 }],
        committeeFeeMonths: []
      };
      form.setFieldsValue(initialData);
      setFormData(initialData);
      setUseOwnerDetails(true);
      // Load apartments and owners
      apartmentStore.loadApartments();
      ownerStore.loadOwners();
    }
  }, [visible, form]);
  
  // Sync form values to state whenever form changes using Form.useWatch
  const apartmentIdFromForm = Form.useWatch('apartmentId', form);
  const dateFromForm = Form.useWatch('date', form);
  const receiptTypeFromForm = Form.useWatch('receiptType', form);
  const committeeFeeMonthsFromForm = Form.useWatch('committeeFeeMonths', form);
  const itemsFromForm = Form.useWatch('items', form);
  
  useEffect(() => {
    const values = form.getFieldsValue();
    setFormData((prev: any) => ({
      ...prev,
      ...values,
      apartmentId: apartmentIdFromForm || values.apartmentId || prev.apartmentId,
      date: dateFromForm || values.date || prev.date,
      receiptType: receiptTypeFromForm || values.receiptType || prev.receiptType,
      committeeFeeMonths: committeeFeeMonthsFromForm || values.committeeFeeMonths || prev.committeeFeeMonths,
      items: itemsFromForm || values.items || prev.items
    }));
  }, [apartmentIdFromForm, dateFromForm, receiptTypeFromForm, committeeFeeMonthsFromForm, itemsFromForm, form]);

  const validateCurrentStep = async (): Promise<boolean> => {
    try {
      const fieldsToValidate: string[] = [];
      
      if (currentStep === 0) {
        fieldsToValidate.push('apartmentId', 'date');
      } else if (currentStep === 1) {
        const useOwner = form.getFieldValue('useOwnerDetails');
        if (useOwner) {
          // Validate apartment has owner
          const apartmentId = form.getFieldValue('apartmentId');
          const apartment = apartmentStore.apartments.find(a => a.id === apartmentId);
          if (!apartment?.ownerId) {
            antdMessage.warning('הדירה שנבחרה לא משויכת לדייר. אנא בחר דירה אחרת או הזן פרטי משלם ידנית.');
            return false;
          }
        } else {
          fieldsToValidate.push('payerName');
        }
      } else if (currentStep === 2) {
        // Validate based on receipt type
        const receiptType = form.getFieldValue('receiptType') || 'items';
        
        if (receiptType === 'items') {
          // Validate items - use form validation which will trigger the validator in ItemsStep
          try {
            await form.validateFields(['items']);
          } catch (error: any) {
            // Check if error is about empty items
            const items = form.getFieldValue('items') || [];
            if (!items || !Array.isArray(items) || items.length === 0) {
              antdMessage.error('יש להוסיף לפחות פריט אחד');
              return false;
            }
            
            // Filter out empty items and validate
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
              antdMessage.error('יש להוסיף לפחות פריט אחד תקין עם תיאור, כמות ומחיר');
              return false;
            }
            
            // If validation failed for other reasons, return false
            return false;
          }
        } else if (receiptType === 'committeeFee') {
          // Validate committee fee months and auto-generated items
          try {
            await form.validateFields(['committeeFeeMonths']);
            const months = form.getFieldValue('committeeFeeMonths') || [];
            if (!months || !Array.isArray(months) || months.length === 0) {
              antdMessage.error('יש לבחור לפחות חודש אחד שלא שולם');
              return false;
            }
            
            // Check if items were auto-generated
            const items = form.getFieldValue('items') || [];
            const apartment = apartmentStore.apartments.find(a => a.id === form.getFieldValue('apartmentId'));
            const monthlyFee = apartment?.monthlyFee || 0;
            
            if (monthlyFee === 0) {
              antdMessage.error('לא ניתן ליצור קבלה לדמי ועד ללא תשלום חודשי מוגדר');
              return false;
            }
            
            // Auto-generate items if not already generated
            if (!items || items.length === 0 || items.length !== months.length) {
              const generatedItems = months.map((period: any) => {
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
              form.setFieldsValue({ items: generatedItems });
            }
          } catch (error: any) {
            const months = form.getFieldValue('committeeFeeMonths') || [];
            if (!months || !Array.isArray(months) || months.length === 0) {
              antdMessage.error('יש לבחור לפחות חודש אחד שלא שולם');
              return false;
            }
            return false;
          }
        }
      }
      
      if (fieldsToValidate.length > 0) {
        await form.validateFields(fieldsToValidate);
      }
      return true;
    } catch (error) {
      return false;
    }
  };

  const next = async () => {
    const isValid = await validateCurrentStep();
    if (isValid) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prev = () => {
    setCurrentStep(currentStep - 1);
  };

  const handleSubmit = async () => {
    try {
      setIsSubmitting(true);
      const values = form.getFieldsValue();
      // Use formData as fallback for apartmentId and date
      const effectiveApartmentId = formData?.apartmentId || values.apartmentId;
      const effectiveDate = formData?.date || values.date;
      const receiptType = formData?.receiptType || values.receiptType || 'items';
      
      // Prepare receipt items and payment periods
      const items: Array<{ description: string; quantity: number; unitPrice: number; sku?: string }> = [];
      const paymentPeriods: Array<{ month: number; year: number }> = [];
      
      if (receiptType === 'committeeFee') {
        // For committee fee, generate items from selected months
        const apartment = apartmentStore.apartments.find(a => a.id === effectiveApartmentId);
        let monthlyFee = 0;
        
        // Try to get monthlyFee from apartment
        if (apartment?.monthlyFee !== undefined && apartment?.monthlyFee !== null) {
          monthlyFee = Number(apartment.monthlyFee) || 0;
        }
        
        // If monthlyFee is still 0, try to get it from API
        if (monthlyFee === 0 && effectiveApartmentId) {
          try {
            const response = await axios.get(`/api/committee/apartments/${effectiveApartmentId}/monthly-payments/unpaid`);
            const apiMonthlyFee = response.data.monthlyFee;
            if (apiMonthlyFee !== undefined && apiMonthlyFee !== null) {
              monthlyFee = typeof apiMonthlyFee === 'number' ? apiMonthlyFee : Number(apiMonthlyFee);
            }
          } catch (error) {
            console.error('Failed to fetch monthlyFee from API:', error);
          }
        }
        
        // If still 0, try to get from items in form
        if (monthlyFee === 0 && values.items && Array.isArray(values.items) && values.items.length > 0) {
          const firstItem = values.items[0];
          if (firstItem?.unitPrice && firstItem.unitPrice > 0) {
            monthlyFee = Number(firstItem.unitPrice) || 0;
          }
        }
        
        if (monthlyFee === 0) {
          throw new Error('לא ניתן ליצור קבלה לדמי ועד ללא תשלום חודשי מוגדר');
        }
        
        const committeeFeeMonths = formData?.committeeFeeMonths || values.committeeFeeMonths || [];
        if (committeeFeeMonths && Array.isArray(committeeFeeMonths)) {
          committeeFeeMonths.forEach((period: any) => {
            if (period && period.month && period.year) {
              const monthName = new Date(2000, period.month - 1).toLocaleDateString('he-IL', { month: 'long' });
              items.push({
                description: `דמי ועד חודש ${monthName} ${period.year}`,
                quantity: 1,
                unitPrice: monthlyFee,
                sku: undefined
              });
              paymentPeriods.push({ month: period.month, year: period.year });
            }
          });
        }
      } else {
        // For regular items
        if (values.items && Array.isArray(values.items)) {
          values.items.forEach((item: any) => {
            // Filter out empty items (items with only empty strings or zeros)
            // Check if item exists and has valid values
            if (item && 
                item.description !== undefined && item.description !== null && 
                String(item.description).trim() !== '' && 
                item.quantity !== undefined && item.quantity !== null && 
                typeof item.quantity === 'number' && item.quantity > 0 && 
                item.unitPrice !== undefined && item.unitPrice !== null && 
                typeof item.unitPrice === 'number' && item.unitPrice > 0) {
              items.push({
                description: String(item.description).trim(),
                quantity: Number(item.quantity),
                unitPrice: Number(item.unitPrice),
                sku: item.sku ? String(item.sku).trim() : undefined
              });
            }
          });
        }
      }

      // Calculate total amount from items
      if (items.length === 0) {
        throw new Error('יש להוסיף לפחות פריט אחד תקין (עם תיאור, כמות ומחיר)');
      }
      const totalAmount = items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);

      // If using owner details, get them from the selected owner
      let payerData: any = {};
      const finalApartmentId = effectiveApartmentId || values.apartmentId;
      if (values.useOwnerDetails && finalApartmentId) {
        const selectedApartment = apartmentStore.apartments.find(a => a.id === finalApartmentId);
        if (selectedApartment?.ownerId) {
          const selectedOwner = ownerStore.owners.find(o => o.id === selectedApartment.ownerId);
          if (selectedOwner) {
            payerData = {
              payerName: selectedOwner.name,
              payerIdNumber: selectedOwner.idNumber,
              payerAddress: '',
              payerPhone: selectedOwner.phone,
              payerEmail: selectedOwner.email,
              payerFromOwner: true
            };
          }
        }
      } else {
        // Manual entry
        payerData = {
          payerName: values.payerName,
          payerIdNumber: values.payerIdNumber,
          payerAddress: values.payerAddress,
          payerPhone: values.payerPhone,
          payerEmail: values.payerEmail,
          payerFromOwner: false
        };
      }

      // Fix date issue - send as YYYY-MM-DD string to avoid timezone issues
      let receiptDate: string;
      const finalDate = effectiveDate || values.date;
      if (finalDate) {
        if (dayjs.isDayjs(finalDate)) {
          receiptDate = finalDate.format('YYYY-MM-DD');
        } else if (typeof finalDate === 'string') {
          receiptDate = finalDate;
        } else {
          receiptDate = dayjs(finalDate).format('YYYY-MM-DD');
        }
      } else {
        const today = new Date();
        receiptDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
      }

      // Handle payment date
      let paymentDate: string | undefined;
      if (values.paymentDate) {
        paymentDate = values.paymentDate.format('YYYY-MM-DD');
      }

      const receiptData: any = {
        amount: totalAmount,
        date: receiptDate,
        description: values.description,
        paymentPeriods: paymentPeriods.length > 0 ? paymentPeriods : undefined,
        paymentMethod: values.paymentMethod,
        paymentDate: paymentDate,
        paymentReference: values.paymentReference,
        items: items.length > 0 ? items : undefined,
        ...payerData
      };

      // Add apartmentId or customerId based on business type
      if (effectiveApartmentId || values.apartmentId) {
        receiptData.apartmentId = effectiveApartmentId || values.apartmentId;
      }
      if (values.customerId) {
        receiptData.customerId = values.customerId;
      }

      await receiptStore.createReceipt(receiptData);
      antdMessage.success(t('common.created', 'נוצר בהצלחה'));
      onSuccess();
    } catch (error: any) {
      antdMessage.error(error.message || t('common.error', 'שגיאה'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return <BasicDetailsStep form={form} apartmentStore={apartmentStore} />;
      case 1:
        return (
          <PayerDetailsStep 
            form={form} 
            apartmentStore={apartmentStore} 
            ownerStore={ownerStore}
            useOwnerDetails={useOwnerDetails}
            setUseOwnerDetails={setUseOwnerDetails}
          />
        );
      case 2:
        return <ItemsStep form={form} />;
      case 3:
        return (
          <SummaryStep 
            form={form} 
            apartmentStore={apartmentStore}
            ownerStore={ownerStore}
            formData={formData}
          />
        );
      default:
        return null;
    }
  };

  return (
    <Modal
      title={
        <div style={{ textAlign: 'center', paddingBottom: 16 }}>
          <Title level={4} style={{ margin: 0 }}>{t('common.add', 'הוסף קבלה')}</Title>
        </div>
      }
      open={visible}
      onCancel={onCancel}
      footer={null}
      width={window.innerWidth < 768 ? '95%' : 1000}
      destroyOnHidden
      style={{ top: 20 }}
    >
      <Form
        form={form}
        layout="vertical"
        preserve={true}
        initialValues={{ 
          useOwnerDetails: true,
          date: dayjs(),
          receiptType: 'items',
          items: [{ description: '', quantity: 1, unitPrice: 0 }],
          committeeFeeMonths: []
        }}
      >
        <Steps
          current={currentStep}
          items={steps.map((step, index) => ({
            title: step.title,
            icon: step.icon,
            status: index < currentStep ? 'finish' : index === currentStep ? 'process' : 'wait'
          }))}
          style={{ marginBottom: 32 }}
          responsive
        />

        <Card 
          style={{ 
            minHeight: 400,
            borderRadius: 8,
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
          }}
        >
          <Spin spinning={isSubmitting}>
            {renderStepContent()}
          </Spin>
        </Card>

        <Divider />

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 24 }}>
          <Space>
            {currentStep > 0 && (
              <Button 
                icon={<ArrowLeftOutlined />} 
                onClick={prev}
                disabled={isSubmitting}
              >
                {t('common.previous', 'הקודם')}
              </Button>
            )}
          </Space>
          <Space>
            <Button onClick={onCancel} disabled={isSubmitting}>
              {t('common.cancel', 'בטל')}
            </Button>
            {currentStep < steps.length - 1 ? (
              <Button 
                type="primary" 
                icon={<ArrowRightOutlined />}
                onClick={next}
                disabled={isSubmitting}
              >
                {t('common.next', 'הבא')}
              </Button>
            ) : (
              <Button 
                type="primary" 
                onClick={handleSubmit}
                loading={isSubmitting}
              >
                {t('common.save', 'שמור')}
              </Button>
            )}
          </Space>
        </div>
      </Form>
    </Modal>
  );
});
