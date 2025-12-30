import { Select } from 'antd';
import { useTranslation } from 'react-i18next';

export type BusinessType = 'building_committee' | 'authorized_dealer' | 'exempt_dealer';

interface BusinessTypeSelectorProps {
  value?: BusinessType;
  onChange?: (value: BusinessType) => void;
  disabled?: boolean;
}

export const BusinessTypeSelector = ({ value, onChange, disabled }: BusinessTypeSelectorProps) => {
  const { t } = useTranslation();
  
  return (
    <Select
      value={value}
      onChange={onChange}
      disabled={disabled}
      style={{ width: '100%' }}
      placeholder={t('business.selectBusinessType', 'בחר סוג עסק')}
    >
      <Select.Option value="building_committee">{t('business.buildingCommittee', 'ועד בית')}</Select.Option>
      <Select.Option value="authorized_dealer">{t('business.authorizedDealer', 'עוסק מורשה')}</Select.Option>
      <Select.Option value="exempt_dealer">{t('business.exemptDealer', 'עוסק פטור')}</Select.Option>
    </Select>
  );
};

