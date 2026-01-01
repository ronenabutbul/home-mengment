import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import { RegistrationForm } from './components/RegistrationForm';
import { BusinessTypeSelector } from './components/BusinessTypeSelector';

export const BusinessTypeSelection = observer(function BusinessTypeSelection() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [selectedType, setSelectedType] = useState<string>('');
  const [showBuildingCommitteeForm, setShowBuildingCommitteeForm] = useState(false);

  useEffect(() => {
    const typeParam = searchParams.get('type');
    if (typeParam === 'business') {
      navigate('/business-setup');
    } else if (typeParam === 'committee') {
      setSelectedType('building_committee');
      setShowBuildingCommitteeForm(true);
    }
  }, [searchParams, navigate]);

  const handleContinue = () => {
    if (!selectedType) {
      return;
    }

    if (selectedType === 'building_committee') {
      setShowBuildingCommitteeForm(true);
    } else {
      navigate(`/register?type=business&businessType=${selectedType}`);
    }
  };

  if (showBuildingCommitteeForm) {
    return <RegistrationForm onBack={() => setShowBuildingCommitteeForm(false)} />;
  }

  return (
    <BusinessTypeSelector
      selectedType={selectedType}
      onTypeSelect={setSelectedType}
      onContinue={handleContinue}
    />
  );
});

