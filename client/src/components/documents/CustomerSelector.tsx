import { useState, useEffect } from 'react';
import { Select, Button, Typography, Empty } from 'antd';
import { PlusOutlined, UserOutlined, SearchOutlined, CheckOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { observer } from 'mobx-react-lite';
import { customerStore } from '../../stores/Customers/customer.store';
import { CreateCustomerModal } from './CreateCustomerModal';
import { useNavigate } from 'react-router-dom';
import styled from 'styled-components';

const { Text } = Typography;

interface CustomerSelectorProps {
  value?: string;
  onChange?: (customerId: string | undefined) => void;
  disabled?: boolean;
}

export const CustomerSelector = observer(({ value, onChange, disabled }: CustomerSelectorProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [createModalVisible, setCreateModalVisible] = useState(false);

  useEffect(() => {
    customerStore.loadCustomers();
  }, [createModalVisible]);

  const handleCreateSuccess = async (customerId: string) => {
    setCreateModalVisible(false);
    await customerStore.loadCustomers();
    setTimeout(() => {
      onChange?.(customerId);
    }, 300);
  };

  const handleMoreDetails = () => {
    navigate('/business/customers');
  };

  const selectedCustomer = value 
    ? customerStore.customers.find(c => c.id === value) 
    : null;

  return (
    <>
      <Container>
        <Header>
          <SectionTitle>
            {t('documents.selectCustomer', 'בחירת לקוח')}
          </SectionTitle>
          <SectionDescription>
            {t('documents.selectOrCreateCustomer', 'בחר לקוח קיים או צור לקוח חדש')}
          </SectionDescription>
        </Header>

        <SelectContainer>
          <StyledSelect
            value={value}
            onChange={onChange}
            disabled={disabled}
            placeholder={
              <PlaceholderContent>
                <SearchOutlined />
                <span>{t('documents.searchCustomer', 'חפש לקוח לפי שם או מספר עוסק...')}</span>
              </PlaceholderContent>
            }
            showSearch
            optionFilterProp="label"
            optionLabelProp="label"
            filterOption={(input, option) =>
              (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
            }
            size="large"
            dropdownStyle={{ padding: 8 }}
            notFoundContent={
              <EmptyState>
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description={t('documents.noCustomers', 'אין לקוחות')}
                />
                <Button 
                  type="primary" 
                  icon={<PlusOutlined />}
                  onClick={() => setCreateModalVisible(true)}
                  style={{ marginTop: 16 }}
                >
                  {t('documents.createFirstCustomer', 'צור לקוח ראשון')}
                </Button>
              </EmptyState>
            }
          >
            {customerStore.customers
              .filter(c => c.isActive)
              .map((customer) => (
                <Select.Option 
                  key={customer.id} 
                  value={customer.id}
                  label={`${customer.name}${customer.taxId ? ` (${customer.taxId})` : ''}`}
                >
                  <CustomerOption $selected={value === customer.id}>
                    <CustomerAvatar>
                      {customer.name.charAt(0).toUpperCase()}
                    </CustomerAvatar>
                    <CustomerInfo>
                      <CustomerName>{customer.name}</CustomerName>
                      {customer.taxId && (
                        <CustomerMeta>{customer.taxId}</CustomerMeta>
                      )}
                    </CustomerInfo>
                    {value === customer.id && (
                      <CheckIcon><CheckOutlined /></CheckIcon>
                    )}
                  </CustomerOption>
                </Select.Option>
              ))}
          </StyledSelect>

          <CreateButton
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setCreateModalVisible(true)}
            disabled={disabled}
            size="large"
          >
            {t('documents.newCustomer', 'לקוח חדש')}
          </CreateButton>
        </SelectContainer>

        {/* Selected Customer Preview */}
        {selectedCustomer && (
          <SelectedCustomerCard className="animate-fade-in-up">
            <SelectedCustomerHeader>
              <SelectedCustomerAvatar>
                {selectedCustomer.name.charAt(0).toUpperCase()}
              </SelectedCustomerAvatar>
              <SelectedCustomerInfo>
                <SelectedCustomerName>{selectedCustomer.name}</SelectedCustomerName>
                {selectedCustomer.taxId && (
                  <SelectedCustomerMeta>
                    {t('customers.taxId', 'ח.פ./מע"מ')}: {selectedCustomer.taxId}
                  </SelectedCustomerMeta>
                )}
              </SelectedCustomerInfo>
            </SelectedCustomerHeader>
            
            {(selectedCustomer.email || selectedCustomer.phone || selectedCustomer.address) && (
              <SelectedCustomerDetails>
                {selectedCustomer.email && (
                  <DetailItem>
                    <DetailLabel>{t('customers.email', 'אימייל')}:</DetailLabel>
                    <DetailValue>{selectedCustomer.email}</DetailValue>
                  </DetailItem>
                )}
                {selectedCustomer.phone && (
                  <DetailItem>
                    <DetailLabel>{t('customers.phone', 'טלפון')}:</DetailLabel>
                    <DetailValue>{selectedCustomer.phone}</DetailValue>
                  </DetailItem>
                )}
                {selectedCustomer.address && (
                  <DetailItem>
                    <DetailLabel>{t('customers.address', 'כתובת')}:</DetailLabel>
                    <DetailValue>{selectedCustomer.address}</DetailValue>
                  </DetailItem>
                )}
              </SelectedCustomerDetails>
            )}
          </SelectedCustomerCard>
        )}
      </Container>

      <CreateCustomerModal
        visible={createModalVisible}
        onCancel={() => setCreateModalVisible(false)}
        onSuccess={handleCreateSuccess}
        onMoreDetails={handleMoreDetails}
      />
    </>
  );
});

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

const SelectContainer = styled.div`
  display: flex;
  gap: var(--space-3);
  align-items: flex-start;
  
  @media (max-width: 576px) {
    flex-direction: column;
  }
`;

const StyledSelect = styled(Select)`
  flex: 1;
  
  .ant-select-selector {
    height: 48px !important;
    padding: var(--space-2) var(--space-4) !important;
    border-radius: var(--radius-md) !important;
    border: 1px solid var(--border-default) !important;
    
    .ant-select-selection-search {
      inset-inline-start: var(--space-4);
    }
    
    .ant-select-selection-placeholder {
      line-height: 32px;
    }
  }
  
  &.ant-select-focused .ant-select-selector {
    border-color: var(--color-primary) !important;
    box-shadow: 0 0 0 3px var(--color-primary-light) !important;
  }
  
  @media (max-width: 576px) {
    width: 100%;
  }
`;

const PlaceholderContent = styled.div`
  display: flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--text-tertiary);
`;

const EmptyState = styled.div`
  padding: var(--space-6);
  text-align: center;
`;

const CustomerOption = styled.div<{ $selected: boolean }>`
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2) 0;
`;

const CustomerAvatar = styled.div`
  width: 36px;
  height: 36px;
  border-radius: var(--radius-full);
  background: ${props => props.theme.colors.primaryLight};
  color: ${props => props.theme.colors.primary};
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  flex-shrink: 0;
`;

const CustomerInfo = styled.div`
  flex: 1;
  min-width: 0;
`;

const CustomerName = styled.div`
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-medium);
  color: var(--text-primary);
`;

const CustomerMeta = styled.div`
  font-size: var(--font-size-xs);
  color: var(--text-tertiary);
`;

const CheckIcon = styled.div`
  color: ${props => props.theme.colors.primary};
  font-size: 14px;
`;

const CreateButton = styled(Button)`
  height: 48px;
  padding: 0 var(--space-5);
  border-radius: var(--radius-md);
  font-weight: var(--font-weight-medium);
  
  @media (max-width: 576px) {
    width: 100%;
  }
`;

// Selected Customer Card
const SelectedCustomerCard = styled.div`
  margin-top: var(--space-6);
  padding: var(--space-5);
  background: ${props => props.theme.colors.primaryLight};
  border: 1px solid ${props => props.theme.colors.primary}30;
  border-radius: var(--radius-md);
`;

const SelectedCustomerHeader = styled.div`
  display: flex;
  align-items: center;
  gap: var(--space-4);
`;

const SelectedCustomerAvatar = styled.div`
  width: 48px;
  height: 48px;
  border-radius: var(--radius-full);
  background: ${props => props.theme.colors.primary};
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  flex-shrink: 0;
`;

const SelectedCustomerInfo = styled.div`
  flex: 1;
`;

const SelectedCustomerName = styled.div`
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
`;

const SelectedCustomerMeta = styled.div`
  font-size: var(--font-size-sm);
  color: var(--text-secondary);
  margin-top: var(--space-1);
`;

const SelectedCustomerDetails = styled.div`
  margin-top: var(--space-4);
  padding-top: var(--space-4);
  border-top: 1px solid ${props => props.theme.colors.borderSubtle};
  display: grid;
  gap: var(--space-2);
`;

const DetailItem = styled.div`
  display: flex;
  gap: var(--space-2);
  font-size: var(--font-size-sm);
`;

const DetailLabel = styled.span`
  color: var(--text-tertiary);
  min-width: 60px;
`;

const DetailValue = styled.span`
  color: var(--text-primary);
`;
