import { Typography, Row, Col } from 'antd';
import {
  FileTextOutlined,
  DollarOutlined,
  ShoppingCartOutlined,
  FileOutlined,
  CreditCardOutlined,
  TruckOutlined,
  ShoppingOutlined,
  AccountBookOutlined,
  WalletOutlined,
  BankOutlined,
  FileDoneOutlined,
  FileSyncOutlined,
  FileSearchOutlined,
  FileProtectOutlined,
  CheckOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

const { Title, Text } = Typography;

// DocumentType enum values
enum DocumentType {
  Receipt = 'receipt',
  Invoice = 'invoice',
  InvoiceReceipt = 'invoice_receipt',
  CreditNote = 'credit_note',
  BusinessDocument = 'business_document',
  Quote = 'quote',
  PurchaseOrder = 'purchase_order',
  CheckReturn = 'check_return',
  BalanceCancellation = 'balance_cancellation',
  DeliveryNote = 'delivery_note',
  Order = 'order',
  BusinessAccount = 'business_account',
  Retainer = 'retainer',
  Deposit = 'deposit',
  DepositReceipt = 'deposit_receipt'
}

interface DocumentTypeOption {
  value: DocumentType | string;
  label: string;
  description: string;
  icon: React.ReactNode;
  color: string;
}

interface DocumentTypeSelectorProps {
  value?: DocumentType | string;
  onChange?: (value: DocumentType | string) => void;
}

const documentTypes: DocumentTypeOption[] = [
  { 
    value: DocumentType.InvoiceReceipt, 
    label: 'חשבונית מס קבלה', 
    description: 'מסמך המשלב חשבונית וקבלה',
    icon: <FileDoneOutlined />,
    color: '#1a73e8'
  },
  { 
    value: DocumentType.Invoice, 
    label: 'חשבונית מס', 
    description: 'חשבונית עם פירוט מע״מ',
    icon: <FileOutlined />,
    color: '#1e8e3e'
  },
  { 
    value: DocumentType.Receipt, 
    label: 'קבלה', 
    description: 'אישור תשלום ללקוח',
    icon: <DollarOutlined />,
    color: '#e37400'
  },
  { 
    value: DocumentType.Quote, 
    label: 'הצעת מחיר', 
    description: 'הצעה ללקוח לפני עסקה',
    icon: <FileTextOutlined />,
    color: '#9334e6'
  },
  { 
    value: DocumentType.CreditNote, 
    label: 'חשבונית זיכוי', 
    description: 'זיכוי או ביטול חשבונית',
    icon: <CreditCardOutlined />,
    color: '#d93025'
  },
  { 
    value: DocumentType.DeliveryNote, 
    label: 'תעודת משלוח', 
    description: 'אישור מסירת סחורה',
    icon: <TruckOutlined />,
    color: '#00897b'
  },
  { 
    value: DocumentType.PurchaseOrder, 
    label: 'הזמנת רכש', 
    description: 'הזמנה מספק',
    icon: <ShoppingCartOutlined />,
    color: '#5c6bc0'
  },
  { 
    value: DocumentType.Order, 
    label: 'הזמנה', 
    description: 'הזמנה מלקוח',
    icon: <ShoppingOutlined />,
    color: '#f4511e'
  },
  { 
    value: DocumentType.BusinessAccount, 
    label: 'חשבון עסקה', 
    description: 'חשבון ללא מע״מ',
    icon: <AccountBookOutlined />,
    color: '#00acc1'
  },
  { 
    value: DocumentType.DepositReceipt, 
    label: 'קבלה על פיקדון', 
    description: 'קבלה על תשלום מקדמה',
    icon: <FileProtectOutlined />,
    color: '#8e24aa'
  },
  { 
    value: DocumentType.Retainer, 
    label: 'ריטיינר', 
    description: 'הסכם תשלום קבוע',
    icon: <WalletOutlined />,
    color: '#3949ab'
  },
  { 
    value: DocumentType.Deposit, 
    label: 'הפקדות', 
    description: 'רישום הפקדות בנקאיות',
    icon: <BankOutlined />,
    color: '#546e7a'
  },
  { 
    value: DocumentType.CheckReturn, 
    label: 'החזרת שיק', 
    description: 'רישום שיק חוזר',
    icon: <FileSyncOutlined />,
    color: '#c62828'
  },
  { 
    value: DocumentType.BalanceCancellation, 
    label: 'ביטולי יתרות', 
    description: 'ביטול יתרת חוב',
    icon: <FileSearchOutlined />,
    color: '#757575'
  },
];

export const DocumentTypeSelector = ({ value, onChange }: DocumentTypeSelectorProps) => {
  const { t } = useTranslation();

  const handleSelect = (type: DocumentType | string) => {
    onChange?.(type);
  };

  return (
    <Container>
      <Header>
        <SectionTitle>
          {t('documents.selectType', 'בחר סוג מסמך')}
        </SectionTitle>
        <SectionDescription>
          {t('documents.selectTypeDescription', 'בחר את סוג המסמך שברצונך ליצור')}
        </SectionDescription>
      </Header>

      <Row gutter={[16, 16]}>
        {documentTypes.map((type, index) => (
          <Col xs={12} sm={8} md={6} key={type.value}>
            <TypeCard
              $selected={value === type.value}
              $color={type.color}
              onClick={() => handleSelect(type.value)}
              className={`animate-fade-in-up animate-delay-${Math.min(index % 6 + 1, 6)}`}
            >
              {value === type.value && (
                <SelectedBadge $color={type.color}>
                  <CheckOutlined />
                </SelectedBadge>
              )}
              <IconWrapper $selected={value === type.value} $color={type.color}>
                {type.icon}
              </IconWrapper>
              <TypeLabel $selected={value === type.value}>
                {type.label}
              </TypeLabel>
              <TypeDescription>
                {type.description}
              </TypeDescription>
            </TypeCard>
          </Col>
        ))}
      </Row>
    </Container>
  );
};

// ============================================
// Styled Components
// ============================================

const Container = styled.div`
  width: 100%;
`;

const Header = styled.div`
  margin-bottom: var(--space-6);
`;

const SectionTitle = styled.h3`
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
  margin: 0 0 var(--space-2) 0;
`;

const SectionDescription = styled.p`
  font-size: var(--font-size-base);
  color: var(--text-secondary);
  margin: 0;
`;

const TypeCard = styled.div<{ $selected: boolean; $color: string }>`
  position: relative;
  padding: var(--space-5);
  background: ${props => props.$selected 
    ? `${props.$color}08` 
    : props.theme.colors.surface
  };
  border: 2px solid ${props => props.$selected 
    ? props.$color 
    : props.theme.colors.borderSubtle
  };
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all var(--transition-base);
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  
  &:hover {
    border-color: ${props => props.$color};
    background: ${props => `${props.$color}05`};
    transform: translateY(-2px);
    box-shadow: ${props => props.theme.shadows.md};
  }
`;

const SelectedBadge = styled.div<{ $color: string }>`
  position: absolute;
  top: var(--space-2);
  right: var(--space-2);
  width: 24px;
  height: 24px;
  border-radius: var(--radius-full);
  background: ${props => props.$color};
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  
  [dir="rtl"] & {
    right: auto;
    left: var(--space-2);
  }
`;

const IconWrapper = styled.div<{ $selected: boolean; $color: string }>`
  width: 56px;
  height: 56px;
  border-radius: var(--radius-sm);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  margin-bottom: var(--space-3);
  transition: all var(--transition-base);
  
  background: ${props => props.$selected 
    ? `${props.$color}15` 
    : props.theme.colors.surfaceInteractive
  };
  
  color: ${props => props.$selected 
    ? props.$color 
    : props.theme.colors.textSecondary
  };
`;

const TypeLabel = styled.div<{ $selected: boolean }>`
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: ${props => props.$selected 
    ? props.theme.colors.textPrimary 
    : props.theme.colors.textPrimary
  };
  margin-bottom: var(--space-1);
`;

const TypeDescription = styled.div`
  font-size: var(--font-size-xs);
  color: var(--text-tertiary);
  line-height: 1.4;
`;
