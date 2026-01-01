import { Select } from 'antd';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import axios from 'axios';

interface VATRate {
  id: string;
  rate: number;
  description?: string;
  is_active: boolean;
}

interface VATRateSelectorProps {
  value?: number;
  onChange?: (value: number) => void;
  disabled?: boolean;
}

export const VATRateSelector = ({ value, onChange, disabled }: VATRateSelectorProps) => {
  const { t } = useTranslation();
  const [rates, setRates] = useState<VATRate[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchRates = async () => {
      try {
        setLoading(true);
        const response = await axios.get('/api/vat-rates');
        setRates(response.data);
      } catch (error) {
        console.error('Error fetching VAT rates:', error);
        // Fallback to default rates
        setRates([
          { id: '1', rate: 0, description: t('vat.rateExempt', 'פטור ממע"מ'), is_active: true },
          { id: '2', rate: 8.5, description: t('vat.rateReduced', 'שיעור מע"מ מופחת'), is_active: true },
          { id: '3', rate: 17, description: t('vat.rateStandard', 'שיעור מע"מ רגיל'), is_active: true },
        ]);
      } finally {
        setLoading(false);
      }
    };

    fetchRates();
  }, [t]);

  return (
    <Select
      value={value}
      onChange={onChange}
      disabled={disabled || loading}
      loading={loading}
      style={{ width: '100%' }}
      placeholder={t('vat.selectRate', 'בחר שיעור מע"מ')}
    >
      {rates.map((rate) => (
        <Select.Option key={rate.id} value={rate.rate}>
          {rate.rate}% {rate.description ? `- ${rate.description}` : ''}
        </Select.Option>
      ))}
    </Select>
  );
};




