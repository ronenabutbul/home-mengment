import { Form, Select, Input, Checkbox, Space, Card, Typography, Radio } from 'antd';
import { UserOutlined, IdcardOutlined, PhoneOutlined, MailOutlined, HomeOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { ApartmentStore } from '../../stores/Apartments/apartment.store';
import { OwnerStore } from '../../stores/Owners/owner.store';
import { FormInstance } from 'antd/es/form';

const { Text } = Typography;

interface PayerDetailsStepProps {
  form: FormInstance;
  apartmentStore: ApartmentStore;
  ownerStore: OwnerStore;
  useOwnerDetails: boolean;
  setUseOwnerDetails: (value: boolean) => void;
}

export const PayerDetailsStep = ({ 
  form, 
  apartmentStore, 
  ownerStore, 
  useOwnerDetails, 
  setUseOwnerDetails 
}: PayerDetailsStepProps) => {
  const { t } = useTranslation();

  const apartmentId = Form.useWatch('apartmentId', form);
  const selectedApartment = apartmentStore.apartments.find(a => a.id === apartmentId);
  const ownerId = selectedApartment?.ownerId;
  const owner = ownerId ? ownerStore.owners.find(o => o.id === ownerId) : null;

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Card 
        title={
          <span>
            <UserOutlined style={{ marginLeft: 8 }} />
            {t('receipts.payerDetails', 'פרטי המשלם')}
          </span>
        }
        style={{ borderRadius: 8 }}
      >
        <Form.Item
          name="useOwnerDetails"
          valuePropName="checked"
        >
          <Radio.Group 
            value={useOwnerDetails} 
            onChange={(e) => {
              setUseOwnerDetails(e.target.value);
              form.setFieldsValue({ useOwnerDetails: e.target.value });
            }}
            style={{ width: '100%' }}
          >
            <Space direction="vertical" style={{ width: '100%' }}>
              <Radio value={true}>
                <Text strong>השתמש בפרטי הדייר המשויך לדירה</Text>
                {owner && (
                  <div style={{ marginTop: 8, padding: 12, backgroundColor: '#f0f2f5', borderRadius: 4 }}>
                    <Text type="secondary">
                      {owner.name} {owner.email ? `(${owner.email})` : ''}
                    </Text>
                  </div>
                )}
                {!owner && apartmentId && (
                  <div style={{ marginTop: 8 }}>
                    <Text type="warning">הדירה שנבחרה לא משויכת לדייר</Text>
                  </div>
                )}
              </Radio>
              <Radio value={false}>
                <Text strong>הזן פרטי משלם ידנית</Text>
              </Radio>
            </Space>
          </Radio.Group>
        </Form.Item>
      </Card>

      {useOwnerDetails && owner ? (
        <Card 
          title={t('receipts.selectedOwner', 'דייר נבחר')}
          style={{ borderRadius: 8, backgroundColor: '#fafafa' }}
        >
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <div>
              <Text strong>{t('receipts.payerName', 'שם המשלם')}: </Text>
              <Text>{owner.name}</Text>
            </div>
            {owner.idNumber && (
              <div>
                <Text strong>{t('receipts.payerIdNumber', 'תעודת זהות')}: </Text>
                <Text>{owner.idNumber}</Text>
              </div>
            )}
            {owner.phone && (
              <div>
                <Text strong>{t('receipts.payerPhone', 'טלפון')}: </Text>
                <Text>{owner.phone}</Text>
              </div>
            )}
            {owner.email && (
              <div>
                <Text strong>{t('receipts.payerEmail', 'אימייל')}: </Text>
                <Text>{owner.email}</Text>
              </div>
            )}
          </Space>
        </Card>
      ) : !useOwnerDetails ? (
        <Card 
          title={t('receipts.manualPayerDetails', 'פרטי משלם - הזנה ידנית')}
          style={{ borderRadius: 8 }}
        >
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <Form.Item
              name="payerName"
              label={
                <span>
                  <UserOutlined style={{ marginLeft: 8 }} />
                  {t('receipts.payerName', 'שם המשלם')}
                </span>
              }
              rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
            >
              <Input size="large" placeholder={t('receipts.payerName', 'שם המשלם')} />
            </Form.Item>

            <Form.Item
              name="payerIdNumber"
              label={
                <span>
                  <IdcardOutlined style={{ marginLeft: 8 }} />
                  {t('receipts.payerIdNumber', 'תעודת זהות')}
                </span>
              }
            >
              <Input size="large" placeholder={t('receipts.payerIdNumber', 'תעודת זהות')} />
            </Form.Item>

            <Form.Item
              name="payerAddress"
              label={
                <span>
                  <HomeOutlined style={{ marginLeft: 8 }} />
                  {t('receipts.payerAddress', 'כתובת')}
                </span>
              }
            >
              <Input size="large" placeholder={t('receipts.payerAddress', 'כתובת')} />
            </Form.Item>

            <Form.Item
              name="payerPhone"
              label={
                <span>
                  <PhoneOutlined style={{ marginLeft: 8 }} />
                  {t('receipts.payerPhone', 'טלפון')}
                </span>
              }
            >
              <Input size="large" placeholder={t('receipts.payerPhone', 'טלפון')} />
            </Form.Item>

            <Form.Item
              name="payerEmail"
              label={
                <span>
                  <MailOutlined style={{ marginLeft: 8 }} />
                  {t('receipts.payerEmail', 'אימייל')}
                </span>
              }
              rules={[{ type: 'email', message: t('auth.emailInvalid', 'אימייל לא תקין') }]}
            >
              <Input size="large" placeholder={t('receipts.payerEmail', 'אימייל')} />
            </Form.Item>
          </Space>
        </Card>
      ) : null}
    </Space>
  );
};










