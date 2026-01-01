import { Card, Radio, Button, Space, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

const { Title, Text } = Typography;

interface BusinessTypeSelectorProps {
  selectedType: string;
  onTypeSelect: (type: string) => void;
  onContinue: () => void;
}

type BusinessType = 'building_committee' | 'authorized_dealer' | 'exempt_dealer';

const businessTypes: { value: BusinessType; titleKey: string; descriptionKey: string }[] = [
  {
    value: 'building_committee',
    titleKey: 'business.buildingCommittee',
    descriptionKey: 'business.buildingCommitteeDescription',
  },
  {
    value: 'authorized_dealer',
    titleKey: 'business.authorizedDealer',
    descriptionKey: 'business.authorizedDealerDescription',
  },
  {
    value: 'exempt_dealer',
    titleKey: 'business.exemptDealer',
    descriptionKey: 'business.exemptDealerDescription',
  },
];

export function BusinessTypeSelector({ selectedType, onTypeSelect, onContinue }: BusinessTypeSelectorProps) {
  const { t } = useTranslation();

  return (
    <Container>
      <div className="header">
        <Title level={2}>{t('auth.selectBusinessType', 'בחר סוג עסק')}</Title>
        <Text type="secondary" className="description">
          {t('auth.selectBusinessTypeDescription', 'אנא בחר את סוג העסק שלך כדי להתחיל')}
        </Text>
      </div>

      <Space direction="vertical" className="types-list" size="large">
        {businessTypes.map((type) => (
          <Card
            key={type.value}
            className={`type-card ${selectedType === type.value ? 'selected' : ''}`}
            onClick={() => onTypeSelect(type.value)}
          >
            <Radio checked={selectedType === type.value}>
              <Title level={4} className="type-title">
                {t(type.titleKey)}
              </Title>
              <Text type="secondary" className="type-description">
                {t(type.descriptionKey)}
              </Text>
            </Radio>
          </Card>
        ))}
      </Space>

      <Button
        type="primary"
        size="large"
        block
        onClick={onContinue}
        disabled={!selectedType}
        className="continue-button"
      >
        {t('common.continue', 'המשך')}
      </Button>
    </Container>
  );
}

const Container = styled.div`
  max-width: 600px;
  margin: 50px auto;
  text-align: center;

  .header {
    margin-bottom: 24px;
  }

  .description {
    display: block;
    margin-bottom: 24px;
  }

  .types-list {
    width: 100%;
  }

  .type-card {
    margin: 16px 0;
    cursor: pointer;
    transition: all 0.3s;
    border: 2px solid transparent;
    
    &:hover {
      border-color: #1890ff;
      box-shadow: 0 4px 12px rgba(24, 144, 255, 0.15);
    }
    
    &.selected {
      border-color: #1890ff;
      background-color: #e6f7ff;
    }
  }

  .type-title {
    margin: 0;
  }

  .type-description {
    display: block;
    margin-top: 8px;
  }

  .continue-button {
    margin-top: 24px;
  }
`;

