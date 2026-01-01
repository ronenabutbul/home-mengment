import { Button, Space } from 'antd';
import { useTranslation } from 'react-i18next';
import { FormInstance } from 'antd/es/form';
import styled from 'styled-components';
import { 
  SendOutlined, 
  FileTextOutlined,
  CheckCircleOutlined
} from '@ant-design/icons';
import { DocumentEditor } from '../../../components/documents/DocumentEditor';
import { PaymentMethodsSection } from '../../../components/documents/PaymentMethodsSection';
import { calculateDocumentTotals } from '../utils/documentCalculations';

interface DocumentDetailsStepProps {
  form: FormInstance;
  customerId: string;
  documentType: string;
  onIssueDocument: () => void;
  onIssueAndSend: () => void;
  isSubmitting: boolean;
}

export function DocumentDetailsStep({
  form,
  customerId,
  documentType,
  onIssueDocument,
  onIssueAndSend,
  isSubmitting,
}: DocumentDetailsStepProps) {
  const { t } = useTranslation();
  const formValues = form.getFieldsValue();
  const { invoiceTotal } = calculateDocumentTotals(formValues);

  return (
    <Container>
      {/* Document Editor */}
      <Section className="animate-fade-in-up">
        <DocumentEditor
          form={form}
          customerId={customerId}
          documentType={documentType}
        />
      </Section>

      {/* Payment Methods */}
      <Section className="animate-fade-in-up animate-delay-1">
        <PaymentMethodsSection
          form={form}
          documentType={documentType}
          totalAmount={invoiceTotal}
        />
      </Section>

      {/* Action Buttons */}
      <ActionSection className="animate-fade-in-up animate-delay-2">
        <ActionInfo>
          <TotalLabel>{t('documents.documentTotal', 'סה״כ לתשלום')}</TotalLabel>
          <TotalValue>₪ {invoiceTotal.toFixed(2)}</TotalValue>
        </ActionInfo>
        
        <ActionButtons>
          <IssueButton
            type="default"
            size="large"
            onClick={onIssueDocument}
            loading={isSubmitting}
            icon={<FileTextOutlined />}
          >
            {t('documents.issueDocument', 'הפקת המסמך')}
          </IssueButton>
          
          <PrimaryButton
            type="primary"
            size="large"
            onClick={onIssueAndSend}
            loading={isSubmitting}
            icon={<SendOutlined />}
          >
            {t('documents.issueAndSend', 'הפקה ושליחה')}
          </PrimaryButton>
        </ActionButtons>
      </ActionSection>
    </Container>
  );
}

// ============================================
// Styled Components
// ============================================

const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  width: 100%;
`;

const Section = styled.div`
  width: 100%;
`;

const ActionSection = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-5);
  background: ${props => props.theme.colors.surfaceInteractive};
  border-radius: var(--radius-md);
  margin-top: var(--space-4);
  gap: var(--space-4);
  
  @media (max-width: 768px) {
    flex-direction: column;
    align-items: stretch;
  }
`;

const ActionInfo = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  
  @media (max-width: 768px) {
    text-align: center;
    padding-bottom: var(--space-4);
    border-bottom: 1px solid var(--border-subtle);
  }
`;

const TotalLabel = styled.span`
  font-size: var(--font-size-sm);
  color: var(--text-secondary);
`;

const TotalValue = styled.span`
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
  color: ${props => props.theme.colors.primary};
`;

const ActionButtons = styled.div`
  display: flex;
  gap: var(--space-3);
  
  @media (max-width: 768px) {
    flex-direction: column;
  }
`;

const IssueButton = styled(Button)`
  height: 48px;
  padding: 0 var(--space-6);
  border-radius: var(--radius-sm);
  font-weight: var(--font-weight-medium);
  display: flex;
  align-items: center;
  gap: var(--space-2);
  
  @media (max-width: 768px) {
    width: 100%;
    justify-content: center;
  }
`;

const PrimaryButton = styled(Button)`
  height: 48px;
  padding: 0 var(--space-7);
  border-radius: var(--radius-sm);
  font-weight: var(--font-weight-medium);
  display: flex;
  align-items: center;
  gap: var(--space-2);
  
  @media (max-width: 768px) {
    width: 100%;
    justify-content: center;
  }
`;
