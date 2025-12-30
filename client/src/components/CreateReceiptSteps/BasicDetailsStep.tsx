import { Form, Select, DatePicker, Space } from 'antd';
import { HomeOutlined, CalendarOutlined, UserOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { apartmentStore } from '../../stores/Apartments/apartment.store';
import { ApartmentStore } from '../../stores/Apartments/apartment.store';
import { customerStore } from '../../stores/Customers/customer.store';
import { committeeStore } from '../../stores/Committees/committee.store';
import { FormInstance } from 'antd/es/form';
import { useEffect, useState } from 'react';
import axios from 'axios';
import dayjs, { Dayjs } from 'dayjs';

interface BasicDetailsStepProps {
  form: FormInstance;
  apartmentStore: ApartmentStore;
}

export const BasicDetailsStep = ({ form, apartmentStore }: BasicDetailsStepProps) => {
  const { t } = useTranslation();
  const [lastReceiptDate, setLastReceiptDate] = useState<Dayjs | null>(null);
  const [loadingLastDate, setLoadingLastDate] = useState(false);

  useEffect(() => {
    // Load last receipt date when component mounts
    const loadLastReceiptDate = async () => {
      try {
        setLoadingLastDate(true);
        const response = await axios.get('/api/committee/receipts/last-date');
        if (response.data.lastDate) {
          setLastReceiptDate(dayjs(response.data.lastDate));
        } else {
          setLastReceiptDate(null);
        }
      } catch (error) {
        console.error('Failed to load last receipt date:', error);
        setLastReceiptDate(null);
      } finally {
        setLoadingLastDate(false);
      }
    };

    loadLastReceiptDate();
    customerStore.loadCustomers();
    committeeStore.loadCurrentCommittee();
  }, []);

  const disabledDate = (current: Dayjs) => {
    if (!lastReceiptDate) {
      return false; // No restriction if no last receipt date
    }
    // Disable dates before the last receipt date
    return current && current.isBefore(lastReceiptDate, 'day');
  };

  const businessType = committeeStore.currentCommittee?.businessType || 'building_committee';
  const isBuildingCommittee = businessType === 'building_committee';

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      {isBuildingCommittee ? (
        <div>
          <Form.Item
            name="apartmentId"
            label={
              <span>
                <HomeOutlined style={{ marginLeft: 8 }} />
                {t('wizard.apartments', 'דירה')}
              </span>
            }
            rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
            tooltip={t('receipts.selectApartmentTooltip', 'בחר את הדירה עבורה נוצרת הקבלה')}
          >
            <Select
              placeholder={t('committee.selectApartment', 'בחר דירה')}
              showSearch
              optionFilterProp="children"
              size="large"
              filterOption={(input, option) =>
                (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
              }
            >
              {[...apartmentStore.apartments]
                .sort((a, b) => {
                  const aBuilding = a.building?.name || '';
                  const bBuilding = b.building?.name || '';
                  if (aBuilding !== bBuilding) {
                    return aBuilding.localeCompare(bBuilding, 'he');
                  }
                  return a.number.localeCompare(b.number, 'he', { numeric: true });
                })
                .map((apartment) => (
                  <Select.Option 
                    key={apartment.id} 
                    value={apartment.id} 
                    label={`${apartment.building?.name || ''} - ${apartment.number}`}
                  >
                    {apartment.building?.name || ''} - {apartment.number} ({apartment.building?.address || ''})
                  </Select.Option>
                ))}
            </Select>
          </Form.Item>
        </div>
      ) : (
        <div>
          <Form.Item
            name="customerId"
            label={
              <span>
                <UserOutlined style={{ marginLeft: 8 }} />
                {t('invoices.customer', 'לקוח')}
              </span>
            }
            rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
            tooltip={t('receipts.selectCustomerTooltip', 'בחר את הלקוח עבורו נוצרת הקבלה')}
          >
            <Select
              placeholder={t('invoices.selectCustomer', 'בחר לקוח')}
              showSearch
              optionFilterProp="children"
              size="large"
              filterOption={(input, option) =>
                (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
              }
            >
              {customerStore.customers
                .filter(c => c.isActive)
                .map((customer) => (
                  <Select.Option 
                    key={customer.id} 
                    value={customer.id} 
                    label={customer.name}
                  >
                    {customer.name} {customer.taxId ? `(${customer.taxId})` : ''}
                  </Select.Option>
                ))}
            </Select>
          </Form.Item>
        </div>
      )}

      <div>
        <Form.Item
          name="date"
          label={
            <span>
              <CalendarOutlined style={{ marginLeft: 8 }} />
              {t('receipts.date', 'תאריך הקבלה')}
            </span>
          }
          rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
          tooltip="תאריך יצירת הקבלה"
        >
          <DatePicker 
            style={{ width: '100%' }} 
            format="DD/MM/YYYY"
            size="large"
            disabledDate={disabledDate}
            placeholder={lastReceiptDate 
              ? t('receipts.dateAfterLast', `תאריך לא לפני ${lastReceiptDate.format('DD/MM/YYYY')}`)
              : t('receipts.date', 'תאריך הקבלה')
            }
          />
        </Form.Item>
      </div>

    </Space>
  );
};

