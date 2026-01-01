import { useState, useEffect } from 'react';
import { Card, Typography, Button, App } from 'antd';
import { useTranslation } from 'react-i18next';
import { observer } from 'mobx-react-lite';
import { useNavigate } from 'react-router-dom';
import { Form } from 'antd';
import styled from 'styled-components';
import { 
  ArrowRightOutlined, 
  ArrowLeftOutlined, 
  CheckOutlined,
  FileTextOutlined,
  UserOutlined,
  EditOutlined
} from '@ant-design/icons';
import { DocumentTypeSelector } from '../../components/documents/DocumentTypeSelector';
import { CustomerSelector } from '../../components/documents/CustomerSelector';
import { DocumentDetailsStep } from './components/DocumentDetailsStep';
import { userStore } from '../../stores/Users/user.store';
import { invoiceStore } from '../../stores/Invoices/invoice.store';
import { documentPaymentStore } from '../../stores/DocumentPayments/document-payment.store';
import { PaymentMethod, PaymentDetails } from '../../stores/DocumentPayments/document-payment.interface';
import { i18nStore } from '../../stores/I18n/i18n.store';
import { Layout } from '../../components/Layout';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

type DocumentType = 'receipt' | 'invoice' | 'invoice_receipt' | 'credit_note' | 'business_document' | 'quote' | 'purchase_order' | 'check_return' | 'balance_cancellation' | 'delivery_note' | 'order' | 'business_account' | 'retainer' | 'deposit' | 'deposit_receipt';

interface DocumentItem {
  description: string;
  quantity: number;
  unitPrice: number;
  vatRate?: number;
  sku?: string;
}

interface FormValues {
  date?: dayjs.Dayjs;
  dueDate?: dayjs.Dayjs;
  description?: string;
  items?: DocumentItem[];
  notes?: string;
  currency?: string;
  incomeType?: string;
  purchaseOrder?: string;
  vatRate?: number;
  discountPercent?: number;
  discountAmount?: number;
  rounding?: number;
  useRounding?: boolean;
  payments?: Array<{
    paymentMethod: string;
    amount: number;
    paymentDate?: dayjs.Dayjs;
    paymentDetails?: Record<string, unknown>;
  }>;
}

interface AxiosErrorResponse {
  message?: string;
  response?: {
    data?: {
      error?: string;
    };
  };
}

const steps = [
  {
    key: 'type',
    titleKey: 'documents.steps.selectType',
    titleFallback: 'סוג מסמך',
    icon: <FileTextOutlined />,
  },
  {
    key: 'customer',
    titleKey: 'documents.steps.selectCustomer',
    titleFallback: 'בחירת לקוח',
    icon: <UserOutlined />,
  },
  {
    key: 'details',
    titleKey: 'documents.steps.documentDetails',
    titleFallback: 'פרטי המסמך',
    icon: <EditOutlined />,
  },
];

export const CreateDocumentPage = observer(function CreateDocumentPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { message } = App.useApp();
  const [form] = Form.useForm<FormValues>();
  const isRTL = i18nStore.currentLanguage === 'he';

  const [currentStep, setCurrentStep] = useState(0);
  const [selectedDocumentType, setSelectedDocumentType] = useState<DocumentType | string>('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    form.setFieldsValue({
      date: dayjs(),
      dueDate: dayjs().add(30, 'days'),
      currency: 'ILS',
      vatRate: 18,
      discountPercent: 0,
      discountAmount: 0,
      rounding: 0,
      useRounding: false,
      items: [{ description: '', quantity: 1, unitPrice: 0, vatRate: 18 }],
    });
  }, [form]);

  const handleDocumentTypeChange = (documentType: DocumentType | string) => {
    setSelectedDocumentType(documentType);
    if (documentType && currentStep === 0) {
      setCurrentStep(1);
    }
  };

  const handleCustomerChange = (customerId: string | undefined) => {
    setSelectedCustomerId(customerId || '');
    if (customerId && currentStep === 1) {
      setCurrentStep(2);
    }
  };

  const handleNext = async () => {
    try {
      if (currentStep === 0) {
        if (!selectedDocumentType) {
          message.error(t('documents.errors.selectType', 'יש לבחור סוג מסמך'));
          return;
        }
      } else if (currentStep === 1) {
        if (!selectedCustomerId) {
          message.error(t('documents.errors.selectCustomer', 'יש לבחור לקוח'));
          return;
        }
      }
      setCurrentStep(currentStep + 1);
    } catch (error) {
      const axiosError = error as AxiosErrorResponse;
      message.error(axiosError.message || t('common.validationError', 'שגיאה בוולידציה'));
    }
  };

  const handlePrev = () => {
    setCurrentStep(currentStep - 1);
  };

  const handleIssueDocument = async () => {
    try {
      setIsSubmitting(true);
      const businessId = userStore.currentUser?.currentBusinessId;
      if (!businessId) {
        message.error(t('documents.errors.noBusiness', 'לא נמצא מזהה עסק'));
        return;
      }

      const formValues = form.getFieldsValue();
      const items = formValues.items || [];
      const defaultVatRate = formValues.vatRate || 18;

      const invoice = await invoiceStore.createInvoice({
        businessId,
        customerId: selectedCustomerId || undefined,
        date: formValues.date?.toDate() || new Date(),
        dueDate: formValues.dueDate?.toDate(),
        description: formValues.description,
        items: items.map((item) => ({
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          vatRate: item.vatRate || defaultVatRate,
          sku: item.sku,
        })),
        notes: formValues.notes || '',
        currency: formValues.currency || 'ILS',
        incomeType: formValues.incomeType,
        purchaseOrder: formValues.purchaseOrder,
        discountPercent: formValues.discountPercent || 0,
        discountAmount: formValues.discountAmount || 0,
        rounding: formValues.useRounding ? (formValues.rounding || 0) : 0,
      });

      const formPayments = formValues.payments || [];
      for (const payment of formPayments) {
        await documentPaymentStore.createPayment({
          documentId: invoice.id,
          documentType: selectedDocumentType as DocumentType,
          paymentMethod: payment.paymentMethod as PaymentMethod,
          amount: payment.amount,
          paymentDate: payment.paymentDate?.toDate(),
          paymentDetails: (payment.paymentDetails || {}) as PaymentDetails,
        });
      }

      message.success(t('documents.createSuccess', 'המסמך נוצר בהצלחה'));
      navigate(`/business/documents/${selectedDocumentType}/${invoice.id}`);
    } catch (error) {
      const axiosError = error as AxiosErrorResponse;
      message.error(axiosError.message || t('common.error', 'שגיאה ביצירת המסמך'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleIssueAndSend = async () => {
    try {
      await handleIssueDocument();
    } catch (error) {
      const axiosError = error as AxiosErrorResponse;
      message.error(axiosError.message || t('common.error', 'שגיאה ביצירת המסמך'));
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return (
          <DocumentTypeSelector
            value={selectedDocumentType}
            onChange={handleDocumentTypeChange}
          />
        );
      case 1:
        return (
          <CustomerSelector
            value={selectedCustomerId}
            onChange={handleCustomerChange}
          />
        );
      case 2:
        return (
          <DocumentDetailsStep
            form={form}
            customerId={selectedCustomerId}
            documentType={selectedDocumentType}
            onIssueDocument={handleIssueDocument}
            onIssueAndSend={handleIssueAndSend}
            isSubmitting={isSubmitting}
          />
        );
      default:
        return null;
    }
  };

  return (
    <Layout>
      <PageContainer className="animate-fade-in">
        {/* Header */}
        <PageHeader>
          <HeaderContent>
            <PageTitle>{t('documents.createDocument', 'יצירת מסמך חדש')}</PageTitle>
            <PageSubtitle>
              {t('documents.createDocumentDesc', 'מלא את הפרטים ליצירת מסמך עסקי')}
            </PageSubtitle>
          </HeaderContent>
        </PageHeader>

        {/* Progress Steps */}
        <StepsContainer className="animate-fade-in-up animate-delay-1">
          {steps.map((step, index) => (
            <StepItem 
              key={step.key}
              $active={currentStep === index}
              $completed={currentStep > index}
              onClick={() => {
                if (currentStep > index) setCurrentStep(index);
              }}
            >
              <StepIndicator $active={currentStep === index} $completed={currentStep > index}>
                {currentStep > index ? <CheckOutlined /> : step.icon}
              </StepIndicator>
              <StepLabel $active={currentStep === index} $completed={currentStep > index}>
                {t(step.titleKey, step.titleFallback)}
              </StepLabel>
              {index < steps.length - 1 && (
                <StepConnector $completed={currentStep > index} />
              )}
            </StepItem>
          ))}
        </StepsContainer>

        {/* Content Card */}
        <ContentCard className="animate-fade-in-up animate-delay-2">
          <StepContent>
            {renderStepContent()}
          </StepContent>

          {currentStep < steps.length - 1 && (
            <ActionBar>
              <BackButton
                onClick={handlePrev}
                disabled={currentStep === 0}
                icon={isRTL ? <ArrowRightOutlined /> : <ArrowLeftOutlined />}
              >
                {t('common.previous', 'הקודם')}
              </BackButton>
              <NextButton
                type="primary"
                onClick={handleNext}
                icon={isRTL ? <ArrowLeftOutlined /> : <ArrowRightOutlined />}
                iconPosition="end"
              >
                {t('common.next', 'הבא')}
              </NextButton>
            </ActionBar>
          )}
        </ContentCard>
      </PageContainer>
    </Layout>
  );
});

// ============================================
// Styled Components
// ============================================

const PageContainer = styled.div`
  max-width: 1200px;
  margin: 0 auto;
  padding: var(--space-6);
  
  @media (max-width: 768px) {
    padding: var(--space-4);
  }
`;

const PageHeader = styled.header`
  margin-bottom: var(--space-6);
`;

const HeaderContent = styled.div``;

const PageTitle = styled.h1`
  font-size: var(--font-size-3xl);
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
  margin: 0 0 var(--space-2) 0;
`;

const PageSubtitle = styled.p`
  font-size: var(--font-size-md);
  color: var(--text-secondary);
  margin: 0;
`;

// Steps
const StepsContainer = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-5);
  background: ${props => props.theme.colors.surface};
  border-radius: var(--radius-md);
  margin-bottom: var(--space-6);
  gap: var(--space-2);
  overflow-x: auto;
  
  @media (max-width: 768px) {
    padding: var(--space-4);
    gap: var(--space-1);
  }
`;

const StepItem = styled.div<{ $active: boolean; $completed: boolean }>`
  display: flex;
  align-items: center;
  gap: var(--space-3);
  cursor: ${props => props.$completed ? 'pointer' : 'default'};
  opacity: ${props => props.$active || props.$completed ? 1 : 0.5};
  transition: all var(--transition-fast);
  flex-shrink: 0;
  
  &:hover {
    opacity: ${props => props.$completed ? 0.8 : props.$active ? 1 : 0.5};
  }
  
  @media (max-width: 576px) {
    gap: var(--space-2);
  }
`;

const StepIndicator = styled.div<{ $active: boolean; $completed: boolean }>`
  width: 40px;
  height: 40px;
  border-radius: var(--radius-full);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  flex-shrink: 0;
  transition: all var(--transition-base);
  
  background: ${props => {
    if (props.$completed) return props.theme.colors.success;
    if (props.$active) return props.theme.colors.primary;
    return props.theme.colors.surfaceInteractive;
  }};
  
  color: ${props => {
    if (props.$completed || props.$active) return 'white';
    return props.theme.colors.textTertiary;
  }};
  
  box-shadow: ${props => {
    if (props.$active) return `0 0 0 4px ${props.theme.colors.primaryLight}`;
    return 'none';
  }};
  
  @media (max-width: 576px) {
    width: 36px;
    height: 36px;
    font-size: 14px;
  }
`;

const StepLabel = styled.span<{ $active: boolean; $completed: boolean }>`
  font-size: var(--font-size-sm);
  font-weight: ${props => props.$active ? 'var(--font-weight-semibold)' : 'var(--font-weight-medium)'};
  color: ${props => {
    if (props.$active) return props.theme.colors.primary;
    if (props.$completed) return props.theme.colors.success;
    return props.theme.colors.textTertiary;
  }};
  white-space: nowrap;
  
  @media (max-width: 576px) {
    display: none;
  }
`;

const StepConnector = styled.div<{ $completed: boolean }>`
  width: 60px;
  height: 2px;
  background: ${props => props.$completed 
    ? props.theme.colors.success 
    : props.theme.colors.borderSubtle
  };
  border-radius: var(--radius-full);
  transition: background var(--transition-base);
  
  @media (max-width: 768px) {
    width: 32px;
  }
  
  @media (max-width: 576px) {
    width: 24px;
  }
`;

// Content
const ContentCard = styled(Card)`
  border-radius: var(--radius-md);
  border: 1px solid var(--border-subtle);
  box-shadow: ${props => props.theme.shadows.sm};
  
  .ant-card-body {
    padding: var(--space-7);
    
    @media (max-width: 768px) {
      padding: var(--space-5);
    }
  }
`;

const StepContent = styled.div`
  min-height: 400px;
`;

const ActionBar = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: var(--space-7);
  padding-top: var(--space-6);
  border-top: 1px solid var(--border-subtle);
  gap: var(--space-4);
`;

const BackButton = styled(Button)`
  display: flex;
  align-items: center;
  gap: var(--space-2);
  height: 44px;
  padding: 0 var(--space-5);
  border-radius: var(--radius-sm);
  font-weight: var(--font-weight-medium);
`;

const NextButton = styled(Button)`
  display: flex;
  align-items: center;
  gap: var(--space-2);
  height: 44px;
  padding: 0 var(--space-6);
  border-radius: var(--radius-sm);
  font-weight: var(--font-weight-medium);
  min-width: 120px;
  justify-content: center;
`;
