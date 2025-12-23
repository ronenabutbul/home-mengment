import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useNavigate } from 'react-router-dom';
import { 
  Tabs, 
  Table, 
  Card, 
  Typography, 
  Spin, 
  Space, 
  Button, 
  Modal, 
  Form, 
  Input, 
  InputNumber,
  Select,
  Alert,
  message,
  App,
  Popconfirm,
  Radio,
  Row as AntRow,
  Col as AntCol,
  Empty,
  Checkbox,
  DatePicker
} from 'antd';
import { 
  BankOutlined, 
  FileTextOutlined, 
  DollarOutlined, 
  MessageOutlined,
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  HomeOutlined,
  UserOutlined,
  SettingOutlined,
  TableOutlined,
  AppstoreOutlined,
  DownloadOutlined
} from '@ant-design/icons';
import { buildingStore } from '../stores/Buildings/building.store';
import { apartmentStore } from '../stores/Apartments/apartment.store';
import { ownerStore } from '../stores/Owners/owner.store';
import { receiptStore } from '../stores/Receipts/receipt.store';
import { expenseStore } from '../stores/Expenses/expense.store';
import { messageStore } from '../stores/Messages/message.store';
import { userStore } from '../stores/Users/user.store';
import { uiStore } from '../stores/UI/ui.store';
import { Layout } from '../components/Layout';
import { CreateReceiptModal } from '../components/CreateReceiptModal';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import axios from 'axios';

const { Title } = Typography;

const PageContainer = styled(Card)`
  background: ${props => props.theme.colors.surface};
  border-radius: 15px;
`;

const MessageCard = styled(Card)`
  margin-bottom: 15px;
`;

export const CommitteeManagement = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { message: antdMessage } = App.useApp();
  const [buildingForm] = Form.useForm();
  const [apartmentForm] = Form.useForm();
  const ownerIdValue = Form.useWatch('ownerId', apartmentForm);
  const [ownerForm] = Form.useForm();
  const ownerApartmentId = Form.useWatch('apartmentId', ownerForm);
  const [buildingModalVisible, setBuildingModalVisible] = useState(false);
  const [apartmentModalVisible, setApartmentModalVisible] = useState(false);
  const [ownerModalVisible, setOwnerModalVisible] = useState(false);
  const [editingBuilding, setEditingBuilding] = useState<any>(null);
  const [editingApartment, setEditingApartment] = useState<any>(null);
  const [editingOwner, setEditingOwner] = useState<any>(null);
  
  // Get activeTab and displayMode from uiStore, with defaults
  const activeTab = uiStore.getActiveTab('committee-management') || 'buildings';
  const displayMode = uiStore.displayMode;
  const [generatedPassword, setGeneratedPassword] = useState<string>('');
  const [expenseModalVisible, setExpenseModalVisible] = useState(false);
  const [editingReceipt, setEditingReceipt] = useState<any>(null);
  const [createReceiptModalVisible, setCreateReceiptModalVisible] = useState(false);
  const [editingExpense, setEditingExpense] = useState<any>(null);
  const [expenseForm] = Form.useForm();
  const [ownerUserType, setOwnerUserType] = useState<'new' | 'existing'>('new');
  const [selectedUserId, setSelectedUserId] = useState<string | undefined>(undefined);
  const [isTenantPropertyOwner, setIsTenantPropertyOwner] = useState<boolean>(true);
  const [propertyOwnerMode, setPropertyOwnerMode] = useState<'list' | 'manual'>('list');

  // Load saved activeTab on mount
  useEffect(() => {
    const savedTab = uiStore.getActiveTab('committee-management');
    if (savedTab && savedTab !== activeTab) {
      // Tab will be loaded from uiStore, no need to set it
    }
  }, []);

  // Check and reload user data if needed
  useEffect(() => {
    const checkUserCommittee = async () => {
      const token = localStorage.getItem('token');
      if (!userStore.currentUser?.committeeId && token) {
        try {
          await userStore.fetchCurrentUser();
        } catch (error) {
          console.error('Failed to fetch user data:', error);
        }
      }
    };
    checkUserCommittee();
  }, []);

  useEffect(() => {
    // Load all data on component mount
    const loadAllData = async () => {
      try {
        const committeeId = userStore.currentUser?.committeeId;
        if (committeeId) {
          const results = await Promise.allSettled([
            buildingStore.loadBuildings(committeeId),
            apartmentStore.loadApartments(),
            ownerStore.loadOwners()
          ]);
          results.forEach((result, index) => {
            if (result.status === 'rejected') {
              console.error(`Failed to load data ${index}:`, result.reason);
            }
          });
        }
      } catch (error) {
        console.error('Failed to load initial data:', error);
      }
    };

    loadAllData();
  }, [userStore.currentUser?.committeeId]);

  const hasCommittee = !!userStore.currentUser?.committeeId;

  useEffect(() => {
    const committeeId = userStore.currentUser?.committeeId;
    if (!committeeId) return;

    if (activeTab === 'buildings') {
      buildingStore.loadBuildings(committeeId);
    } else if (activeTab === 'apartments') {
      apartmentStore.loadApartments();
    } else if (activeTab === 'owners') {
      ownerStore.loadOwners();
    } else if (activeTab === 'receipts') {
      receiptStore.loadReceipts();
    } else if (activeTab === 'expenses') {
      expenseStore.loadExpenses(committeeId);
    } else if (activeTab === 'messages') {
      messageStore.loadMessages(committeeId);
    }
  }, [activeTab, userStore.currentUser?.committeeId]);

  // Building handlers
  const handleAddBuilding = () => {
    setEditingBuilding(null);
    buildingForm.resetFields();
    setBuildingModalVisible(true);
  };

  const handleEditBuilding = (building: any) => {
    setEditingBuilding(building);
    buildingForm.setFieldsValue(building);
    setBuildingModalVisible(true);
  };

  const handleDeleteBuilding = async (id: string) => {
    try {
      await buildingStore.deleteBuilding(id);
      antdMessage.success(t('common.deleted', 'נמחק בהצלחה'));
    } catch (error: any) {
      antdMessage.error(error.message || t('common.error', 'שגיאה'));
    }
  };

  const handleBuildingSubmit = async (values: any) => {
    try {
      if (editingBuilding) {
        await buildingStore.updateBuilding(editingBuilding.id, values);
        antdMessage.success(t('common.updated', 'עודכן בהצלחה'));
      } else {
        await buildingStore.createBuilding(values);
        antdMessage.success(t('common.created', 'נוצר בהצלחה'));
      }
      setBuildingModalVisible(false);
      buildingForm.resetFields();
    } catch (error: any) {
      antdMessage.error(error.message || t('common.error', 'שגיאה'));
    }
  };

  // Apartment handlers
  const handleAddApartment = () => {
    setEditingApartment(null);
    apartmentForm.resetFields();
    setPropertyOwnerMode('list');
    setApartmentModalVisible(true);
  };

  const handleEditApartment = (apartment: any) => {
    setEditingApartment(apartment);
    // Determine property owner mode: if owner exists in list, use list mode, otherwise use manual mode
    const ownerExistsInList = apartment.ownerId && ownerStore.owners.some(o => o.id === apartment.ownerId);
    setPropertyOwnerMode(ownerExistsInList ? 'list' : 'manual');
    
    // Set form values
    const formValues: any = {
      ...apartment,
      tenantId: apartment.tenantId || apartment.ownerId, // Fallback to ownerId if tenantId is not set
    };
    
    if (ownerExistsInList) {
      formValues.ownerId = apartment.ownerId;
    } else if (apartment.ownerId && apartment.owner) {
      // Owner exists but not in list - populate manual fields
      const ownerName = apartment.owner.name || '';
      const nameParts = ownerName.split(' ');
      formValues.ownerId = '__manual__'; // Set to manual mode
      formValues.propertyOwnerFirstName = nameParts[0] || '';
      formValues.propertyOwnerLastName = nameParts.slice(1).join(' ') || '';
      formValues.propertyOwnerPhone = apartment.owner.phone || '';
      formValues.propertyOwnerEmail = apartment.owner.email || '';
    } else {
      formValues.ownerId = apartment.ownerId || apartment.tenantId; // Fallback to tenantId if ownerId is not set
    }
    
    apartmentForm.setFieldsValue(formValues);
    setApartmentModalVisible(true);
  };

  const handleDeleteApartment = async (id: string) => {
    try {
      await apartmentStore.deleteApartment(id);
      antdMessage.success(t('common.deleted', 'נמחק בהצלחה'));
    } catch (error: any) {
      antdMessage.error(error.message || t('common.error', 'שגיאה'));
    }
  };

  const handleApartmentSubmit = async (values: any) => {
    try {
      let finalOwnerId: string | undefined = undefined;
      
      // Handle property owner
      if (values.ownerId === '__manual__') {
        // Manual entry - create property owner if data provided
        if (values.propertyOwnerFirstName || values.propertyOwnerLastName || values.propertyOwnerPhone || values.propertyOwnerEmail) {
          const propertyOwnerName = [values.propertyOwnerFirstName, values.propertyOwnerLastName].filter(Boolean).join(' ') || 'בעל נכס';
          try {
            // Create property owner (without user account) via API
            const propertyOwnerResponse = await axios.post('/api/committee/create-property-owner', {
              name: propertyOwnerName,
              email: values.propertyOwnerEmail || null,
              phone: values.propertyOwnerPhone || null,
            });
            finalOwnerId = propertyOwnerResponse.data.id;
          } catch (error: any) {
            antdMessage.error(error.response?.data?.error || error.message || t('common.error', 'שגיאה ביצירת בעל נכס'));
            return;
          }
        } else if (values.tenantId) {
          // No property owner data, set tenant as owner
          finalOwnerId = values.tenantId;
        }
      } else if (values.ownerId) {
        // Selected from list
        finalOwnerId = values.ownerId;
      } else if (values.tenantId) {
        // No owner selected, set tenant as owner
        finalOwnerId = values.tenantId;
      }
      
      // Prepare apartment data
      const apartmentData: any = {
        buildingId: values.buildingId,
        number: values.number,
        floor: values.floor,
        monthlyFee: values.monthlyFee,
        tenantId: values.tenantId,
        ownerId: finalOwnerId,
      };
      
      if (editingApartment) {
        await apartmentStore.updateApartment(editingApartment.id, apartmentData);
        antdMessage.success(t('common.updated', 'עודכן בהצלחה'));
      } else {
        await apartmentStore.createApartment(apartmentData);
        antdMessage.success(t('common.created', 'נוצר בהצלחה'));
      }
      setApartmentModalVisible(false);
      apartmentForm.resetFields();
      setPropertyOwnerMode('list');
    } catch (error: any) {
      antdMessage.error(error.response?.data?.error || error.message || t('common.error', 'שגיאה'));
    }
  };

  // Owner handlers
  const handleAddOwner = () => {
    setEditingOwner(null);
    ownerForm.resetFields();
    setGeneratedPassword('');
    setOwnerUserType('new');
    setSelectedUserId(undefined);
    setIsTenantPropertyOwner(true);
    setOwnerModalVisible(true);
  };

  // Load committee users when owner modal opens
  useEffect(() => {
    if (ownerModalVisible && !editingOwner) {
      userStore.loadCommitteeUsers().catch((error) => {
        console.error('Failed to load committee users:', error);
      });
    }
  }, [ownerModalVisible, editingOwner]);

  const handleEditOwner = (owner: any) => {
    setEditingOwner(owner);
    ownerForm.setFieldsValue(owner);
    setOwnerModalVisible(true);
  };

  const handleDeleteOwner = async (id: string) => {
    try {
      await ownerStore.deleteOwner(id);
      antdMessage.success(t('common.deleted', 'נמחק בהצלחה'));
    } catch (error: any) {
      antdMessage.error(error.message || t('common.error', 'שגיאה'));
    }
  };

  // Generate random password function
  const generateRandomPassword = (length: number = 12): string => {
    const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const lowercase = 'abcdefghijklmnopqrstuvwxyz';
    const numbers = '0123456789';
    const symbols = '!@#$%^&*';
    const allChars = uppercase + lowercase + numbers + symbols;
    
    let password = '';
    
    // Ensure at least one character from each category
    password += uppercase[Math.floor(Math.random() * uppercase.length)];
    password += lowercase[Math.floor(Math.random() * lowercase.length)];
    password += numbers[Math.floor(Math.random() * numbers.length)];
    password += symbols[Math.floor(Math.random() * symbols.length)];
    
    // Fill the rest randomly
    for (let i = password.length; i < length; i++) {
      password += allChars[Math.floor(Math.random() * allChars.length)];
    }
    
    // Shuffle the password
    return password.split('').sort(() => Math.random() - 0.5).join('');
  };

  // Receipt handlers
  const handleAddReceipt = () => {
    setCreateReceiptModalVisible(true);
  };

  const handleReceiptSuccess = async () => {
    setCreateReceiptModalVisible(false);
    await receiptStore.loadReceipts(); // Reload receipts list
  };


  // Expense handlers
  const handleAddExpense = () => {
    setEditingExpense(null);
    expenseForm.resetFields();
    setExpenseModalVisible(true);
  };

  const handleExpenseSubmit = async (values: any) => {
    try {
      const expenseData = {
        committeeId: userStore.currentUser?.committeeId,
        amount: values.amount,
        date: values.date ? values.date.toDate() : new Date(),
        description: values.description,
        category: values.category,
        contractorId: values.contractorId,
        documentPath: values.documentPath // TODO: Handle file upload
      };

      await expenseStore.createExpense(expenseData);
      antdMessage.success(t('common.created', 'נוצר בהצלחה'));
      setExpenseModalVisible(false);
      expenseForm.resetFields();
      await expenseStore.loadExpenses(userStore.currentUser?.committeeId);
    } catch (error: any) {
      antdMessage.error(error.message || t('common.error', 'שגיאה'));
    }
  };

  const handleOwnerSubmit = async (values: any) => {
    try {
      if (editingOwner) {
        await ownerStore.updateOwner(editingOwner.id, values);
        antdMessage.success(t('common.updated', 'עודכן בהצלחה'));
      } else {
        const ownerData: any = {
          name: values.name,
          phone: values.phone,
          idNumber: values.idNumber,
          apartmentId: values.apartmentId,
        };

        // If existing user is selected, link to that user
        if (ownerUserType === 'existing' && values.userId) {
          ownerData.userId = values.userId;
          // Email will be taken from the existing user
        } else {
          // Create new user
          ownerData.email = values.email;
          ownerData.password = values.password || undefined; // If empty, server will generate
          ownerData.sendCredentials = values.sendCredentials !== false; // Default to true
        }
        
        // Use custom endpoint
        const response = await axios.post('/api/committee/owners', ownerData);
        console.log('Owner created response:', response.data);
        
        // Reload both owners and apartments to see the new owner and apartment linkage
        await Promise.all([
          ownerStore.loadOwners(),
          apartmentStore.loadApartments(),
          userStore.loadCommitteeUsers() // Reload committee users to update the list
        ]);
        
        // Force a small delay to ensure state updates
        await new Promise(resolve => setTimeout(resolve, 100));
        
        if (ownerUserType === 'existing') {
          antdMessage.success(t('owner.createdWithExistingUser', 'דייר נוצר בהצלחה וקושר למשתמש קיים'));
        } else if (ownerData.sendCredentials) {
          antdMessage.success(t('owner.createdWithEmail', 'דייר נוצר בהצלחה ופרטי התחברות נשלחו במייל'));
        } else {
          antdMessage.success(t('common.created', 'נוצר בהצלחה'));
        }
      }
      setOwnerModalVisible(false);
      ownerForm.resetFields();
      setOwnerUserType('new');
      setSelectedUserId(undefined);
      setIsTenantPropertyOwner(true);
    } catch (error: any) {
      antdMessage.error(error.response?.data?.error || error.message || t('common.error', 'שגיאה'));
    }
  };

  const buildingColumns = [
    {
      title: t('committee.name', 'שם'),
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: t('committee.address', 'כתובת'),
      dataIndex: 'address',
      key: 'address',
    },
    {
      title: t('committee.floors', 'קומות'),
      dataIndex: 'floors',
      key: 'floors',
      render: (floors: number) => floors || '-',
    },
    {
      title: t('wizard.apartmentsCount', 'מספר דירות'),
      dataIndex: 'apartmentsCount',
      key: 'apartmentsCount',
      render: (count: number) => count || '-',
    },
    {
      title: t('common.actions', 'פעולות'),
      key: 'actions',
      render: (_: any, record: any) => (
        <Space>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEditBuilding(record)}
          >
            {t('common.edit', 'ערוך')}
          </Button>
          <Popconfirm
            title={t('common.confirmDelete', 'האם אתה בטוח?')}
            onConfirm={() => handleDeleteBuilding(record.id)}
          >
            <Button type="link" danger icon={<DeleteOutlined />}>
              {t('common.delete', 'מחק')}
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const apartmentColumns = [
    {
      title: t('committee.building', 'בניין'),
      dataIndex: ['building', 'name'],
      key: 'building',
      render: (_: any, record: any) => record.building?.name || '-',
      sorter: (a: any, b: any) => {
        const aName = a.building?.name || '';
        const bName = b.building?.name || '';
        return aName.localeCompare(bName, 'he');
      },
    },
    {
      title: t('wizard.apartmentNumber', 'מספר דירה'),
      dataIndex: 'number',
      key: 'number',
      sorter: (a: any, b: any) => {
        // Sort by building first, then by apartment number
        const aBuilding = a.building?.name || '';
        const bBuilding = b.building?.name || '';
        if (aBuilding !== bBuilding) {
          return aBuilding.localeCompare(bBuilding, 'he');
        }
        return a.number.localeCompare(b.number, 'he', { numeric: true });
      },
      defaultSortOrder: 'ascend' as const,
    },
    {
      title: t('wizard.floor', 'קומה'),
      dataIndex: 'floor',
      key: 'floor',
      render: (floor: number) => floor || '-',
      sorter: (a: any, b: any) => (a.floor || 0) - (b.floor || 0),
    },
    {
      title: t('wizard.monthlyFee', 'תשלום חודשי'),
      dataIndex: 'monthlyFee',
      key: 'monthlyFee',
      render: (fee: number) => `${fee} ש"ח`,
      sorter: (a: any, b: any) => a.monthlyFee - b.monthlyFee,
    },
    {
      title: t('owner.name', 'דייר'),
      dataIndex: ['owner', 'name'],
      key: 'owner',
      render: (name: string) => name || '-',
    },
    {
      title: t('common.actions', 'פעולות'),
      key: 'actions',
      render: (_: any, record: any) => (
        <Space>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEditApartment(record)}
          >
            {t('common.edit', 'ערוך')}
          </Button>
          <Popconfirm
            title={t('common.confirmDelete', 'האם אתה בטוח?')}
            onConfirm={() => handleDeleteApartment(record.id)}
          >
            <Button type="link" danger icon={<DeleteOutlined />}>
              {t('common.delete', 'מחק')}
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const ownerColumns = [
    {
      title: t('owner.name', 'שם'),
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: t('owner.email', 'אימייל'),
      dataIndex: 'email',
      key: 'email',
      render: (email: string) => email || '-',
    },
    {
      title: t('owner.phone', 'טלפון'),
      dataIndex: 'phone',
      key: 'phone',
      render: (phone: string) => phone || '-',
    },
    {
      title: t('owner.idNumber', 'תעודת זהות'),
      dataIndex: 'idNumber',
      key: 'idNumber',
      render: (id: string) => id || '-',
    },
    {
      title: t('common.actions', 'פעולות'),
      key: 'actions',
      render: (_: any, record: any) => (
        <Space>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEditOwner(record)}
          >
            {t('common.edit', 'ערוך')}
          </Button>
          <Popconfirm
            title={t('common.confirmDelete', 'האם אתה בטוח?')}
            onConfirm={() => handleDeleteOwner(record.id)}
          >
            <Button type="link" danger icon={<DeleteOutlined />}>
              {t('common.delete', 'מחק')}
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const receiptColumns = [
    {
      title: t('receipts.number', 'מספר קבלה'),
      dataIndex: 'number',
      key: 'number',
      sorter: (a: any, b: any) => a.number - b.number,
      width: 100,
    },
    {
      title: t('wizard.apartments', 'דירה'),
      key: 'apartment',
      render: (_: any, record: any) => {
        // Always show apartment info if available
        if (record.apartment?.building?.name && record.apartment?.number) {
          return `${record.apartment.building.name} - ${record.apartment.number}`;
        }
        if (record.apartment?.number) {
          return record.apartment.number;
        }
        return '-';
      },
      width: 150,
    },
    {
      title: t('owner.name', 'דייר'),
      key: 'owner',
      render: (_: any, record: any) => {
        // Priority: apartment.owner > payerName
        if (record.apartment?.owner?.name) {
          return record.apartment.owner.name;
        }
        if (record.payerName) {
          return record.payerName;
        }
        return '-';
      },
      width: 150,
    },
    {
      title: t('receipts.paymentMonths', 'חודשי תשלום'),
      key: 'paymentMonths',
      render: (_: any, record: any) => {
        // Use paymentMonths from API (new format) or paymentPeriods (old format)
        const months = record.paymentMonths || record.paymentPeriods || [];
        if (months.length === 0) {
          return '-';
        }
        return months.map((p: any) => {
          if (p && p.month && p.year) {
            const monthName = new Date(2000, p.month - 1).toLocaleDateString('he-IL', { month: 'short' });
            return `${monthName} ${p.year}`;
          }
          return '';
        }).filter(Boolean).join(', ');
      },
      width: 200,
    },
    {
      title: t('receipts.amount', 'סכום'),
      dataIndex: 'amount',
      key: 'amount',
      render: (amount: number) => `${amount.toFixed(2)} ש"ח`,
      sorter: (a: any, b: any) => a.amount - b.amount,
      width: 120,
    },
    {
      title: t('receipts.date', 'תאריך'),
      dataIndex: 'date',
      key: 'date',
      render: (date: Date | string) => {
        const dateObj = typeof date === 'string' ? new Date(date) : date;
        return dateObj.toLocaleDateString('he-IL');
      },
      sorter: (a: any, b: any) => {
        const dateA = typeof a.date === 'string' ? new Date(a.date) : a.date;
        const dateB = typeof b.date === 'string' ? new Date(b.date) : b.date;
        return dateA.getTime() - dateB.getTime();
      },
      width: 120,
    },
    {
      title: t('common.actions', 'פעולות'),
      key: 'actions',
      render: (_: any, record: any) => (
        <Space>
          {record.pdfPath && (
            <Button
              type="link"
              icon={<DownloadOutlined />}
              onClick={async () => {
                try {
                  const response = await axios.get(`/api/receipts/pdf/${record.id}`, {
                    responseType: 'blob'
                  });
                  
                  const blob = new Blob([response.data], { type: 'application/pdf' });
                  const url = window.URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `receipt_${record.number}.pdf`;
                  document.body.appendChild(a);
                  a.click();
                  window.URL.revokeObjectURL(url);
                  document.body.removeChild(a);
                } catch (error: any) {
                  antdMessage.error(error.response?.data?.error || error.message || t('common.error', 'שגיאה'));
                }
              }}
            >
              {t('receipts.download', 'הורד PDF')}
            </Button>
          )}
        </Space>
      ),
    },
  ];

  const expenseColumns = [
    {
      title: t('payments.amount', 'סכום'),
      dataIndex: 'amount',
      key: 'amount',
      render: (amount: number) => `${amount} ש"ח`,
    },
    {
      title: t('payments.date', 'תאריך'),
      dataIndex: 'date',
      key: 'date',
      render: (date: Date) => new Date(date).toLocaleDateString('he-IL'),
    },
    {
      title: t('committee.description', 'תיאור'),
      dataIndex: 'description',
      key: 'description',
      render: (desc: string) => desc || '-',
    },
    {
      title: t('committee.category', 'קטגוריה'),
      dataIndex: 'category',
      key: 'category',
      render: (cat: string) => cat || '-',
    },
  ];

  const tabItems = [
    {
      key: 'buildings',
      label: (
        <span>
          <BankOutlined />
          {t('committee.buildings', 'בניינים')}
        </span>
      ),
      children: (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16, alignItems: 'center' }}>
            <Title level={3} style={{ margin: 0 }}>{t('committee.buildings', 'בניינים')}</Title>
            <Space>
              <Radio.Group 
                value={displayMode} 
                onChange={(e) => uiStore.setDisplayMode(e.target.value)}
                size="small"
              >
                <Radio.Button value="table"><TableOutlined /></Radio.Button>
                <Radio.Button value="cards"><AppstoreOutlined /></Radio.Button>
              </Radio.Group>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={handleAddBuilding}
              >
                {t('common.add', 'הוסף')}
              </Button>
            </Space>
          </div>
          {buildingStore.isLoading ? (
            <Spin />
          ) : displayMode === 'table' ? (
            <Table
              columns={buildingColumns}
              dataSource={buildingStore.buildings}
              rowKey="id"
              pagination={{ pageSize: 10 }}
            />
          ) : (
            <AntRow gutter={[16, 16]}>
              {buildingStore.buildings.map((building) => (
                <AntCol xs={24} sm={12} lg={8} key={building.id}>
                  <Card
                    title={building.name}
                    extra={
                      <Space>
                        <Button
                          type="link"
                          icon={<EditOutlined />}
                          onClick={() => handleEditBuilding(building)}
                          size="small"
                        />
                        <Popconfirm
                          title={t('common.confirmDelete', 'האם אתה בטוח?')}
                          onConfirm={() => handleDeleteBuilding(building.id)}
                        >
                          <Button type="link" danger icon={<DeleteOutlined />} size="small" />
                        </Popconfirm>
                      </Space>
                    }
                  >
                    <p><strong>{t('committee.address', 'כתובת')}:</strong> {building.address || '-'}</p>
                    <p><strong>{t('committee.floors', 'קומות')}:</strong> {building.floors || '-'}</p>
                    <p><strong>{t('wizard.apartmentsCount', 'מספר דירות')}:</strong> {building.apartmentsCount || '-'}</p>
                  </Card>
                </AntCol>
              ))}
            </AntRow>
          )}
        </div>
      ),
    },
    {
      key: 'apartments',
      label: (
        <span>
          <HomeOutlined />
          {t('wizard.apartments', 'דירות')}
        </span>
      ),
      children: (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16, alignItems: 'center' }}>
            <Title level={3} style={{ margin: 0 }}>{t('wizard.apartments', 'דירות')}</Title>
            <Space>
              <Radio.Group 
                value={displayMode} 
                onChange={(e) => uiStore.setDisplayMode(e.target.value)}
                size="small"
              >
                <Radio.Button value="table"><TableOutlined /></Radio.Button>
                <Radio.Button value="cards"><AppstoreOutlined /></Radio.Button>
              </Radio.Group>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={handleAddApartment}
              >
                {t('common.add', 'הוסף')}
              </Button>
            </Space>
          </div>
          {apartmentStore.isLoading ? (
            <Spin />
          ) : displayMode === 'table' ? (
            <Table
              columns={apartmentColumns}
              dataSource={[...apartmentStore.apartments].sort((a, b) => {
                // Sort by building name first, then by apartment number
                const aBuilding = a.building?.name || '';
                const bBuilding = b.building?.name || '';
                if (aBuilding !== bBuilding) {
                  return aBuilding.localeCompare(bBuilding, 'he');
                }
                return a.number.localeCompare(b.number, 'he', { numeric: true });
              })}
              rowKey="id"
              pagination={{ pageSize: 10 }}
            />
          ) : (
            <AntRow gutter={[16, 16]}>
              {[...apartmentStore.apartments]
                .sort((a, b) => {
                  // Sort by building name first, then by apartment number
                  const aBuilding = a.building?.name || '';
                  const bBuilding = b.building?.name || '';
                  if (aBuilding !== bBuilding) {
                    return aBuilding.localeCompare(bBuilding, 'he');
                  }
                  return a.number.localeCompare(b.number, 'he', { numeric: true });
                })
                .map((apartment) => (
                <AntCol xs={24} sm={12} lg={8} key={apartment.id}>
                  <Card
                    title={`${t('wizard.apartmentNumber', 'דירה')} ${apartment.number}`}
                    extra={
                      <Space>
                        <Button
                          type="link"
                          icon={<EditOutlined />}
                          onClick={() => handleEditApartment(apartment)}
                          size="small"
                        />
                        <Popconfirm
                          title={t('common.confirmDelete', 'האם אתה בטוח?')}
                          onConfirm={() => handleDeleteApartment(apartment.id)}
                        >
                          <Button type="link" danger icon={<DeleteOutlined />} size="small" />
                        </Popconfirm>
                      </Space>
                    }
                  >
                    <p><strong>{t('committee.buildings', 'בניין')}:</strong> {apartment.building?.name || '-'}</p>
                    <p><strong>{t('wizard.floor', 'קומה')}:</strong> {apartment.floor || '-'}</p>
                    <p><strong>{t('wizard.monthlyFee', 'תשלום חודשי')}:</strong> {apartment.monthlyFee ? `${apartment.monthlyFee} ש"ח` : '-'}</p>
                    <p><strong>{t('owner.name', 'דייר')}:</strong> {apartment.owner?.name || '-'}</p>
                  </Card>
                </AntCol>
              ))}
            </AntRow>
          )}
        </div>
      ),
    },
    {
      key: 'owners',
      label: (
        <span>
          <UserOutlined />
          {t('wizard.owners', 'דיירים')}
        </span>
      ),
      children: (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16, alignItems: 'center' }}>
            <Title level={3} style={{ margin: 0 }}>{t('wizard.owners', 'דיירים')}</Title>
            <Space>
              <Radio.Group 
                value={displayMode} 
                onChange={(e) => uiStore.setDisplayMode(e.target.value)}
                size="small"
              >
                <Radio.Button value="table"><TableOutlined /></Radio.Button>
                <Radio.Button value="cards"><AppstoreOutlined /></Radio.Button>
              </Radio.Group>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={handleAddOwner}
              >
                {t('common.add', 'הוסף')}
              </Button>
            </Space>
          </div>
          {ownerStore.isLoading ? (
            <Spin />
          ) : displayMode === 'table' ? (
            <Table
              columns={ownerColumns}
              dataSource={ownerStore.owners}
              rowKey="id"
              pagination={{ pageSize: 10 }}
            />
          ) : (
            <AntRow gutter={[16, 16]}>
              {ownerStore.owners.map((owner) => (
                <AntCol xs={24} sm={12} lg={8} key={owner.id}>
                  <Card
                    title={owner.name}
                    extra={
                      <Space>
                        <Button
                          type="link"
                          icon={<EditOutlined />}
                          onClick={() => handleEditOwner(owner)}
                          size="small"
                        />
                        <Popconfirm
                          title={t('common.confirmDelete', 'האם אתה בטוח?')}
                          onConfirm={() => handleDeleteOwner(owner.id)}
                        >
                          <Button type="link" danger icon={<DeleteOutlined />} size="small" />
                        </Popconfirm>
                      </Space>
                    }
                  >
                    <p><strong>{t('owner.email', 'אימייל')}:</strong> {owner.email || '-'}</p>
                    <p><strong>{t('owner.phone', 'טלפון')}:</strong> {owner.phone || '-'}</p>
                    <p><strong>{t('owner.idNumber', 'תעודת זהות')}:</strong> {owner.idNumber || '-'}</p>
                  </Card>
                </AntCol>
              ))}
            </AntRow>
          )}
        </div>
      ),
    },
    {
      key: 'receipts',
      label: (
        <span>
          <FileTextOutlined />
          {t('committee.receipts', 'קבלות')}
        </span>
      ),
      children: (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16, alignItems: 'center' }}>
            <Title level={3} style={{ margin: 0 }}>{t('committee.receipts', 'קבלות')}</Title>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={handleAddReceipt}
            >
              {t('common.add', 'הוסף קבלה')}
            </Button>
          </div>
          {receiptStore.isLoading ? (
            <Spin />
          ) : (
            <Table
              columns={receiptColumns}
              dataSource={receiptStore.receipts}
              rowKey="id"
              pagination={{ pageSize: 10 }}
            />
          )}
        </div>
      ),
    },
    {
      key: 'expenses',
      label: (
        <span>
          <DollarOutlined />
          {t('committee.expenses', 'הוצאות')}
        </span>
      ),
      children: (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <Title level={3} style={{ margin: 0 }}>{t('committee.expenses', 'הוצאות')}</Title>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => {
                setEditingExpense(null);
                expenseForm.resetFields();
                setExpenseModalVisible(true);
              }}
            >
              {t('common.add', 'הוסף הוצאה')}
            </Button>
          </div>
          {expenseStore.isLoading ? (
            <Spin />
          ) : (
            <Table
              columns={expenseColumns}
              dataSource={expenseStore.expenses}
              rowKey="id"
              pagination={{ pageSize: 10 }}
            />
          )}
        </div>
      ),
    },
    {
      key: 'messages',
      label: (
        <span>
          <MessageOutlined />
          {t('committee.messages', 'הודעות')}
        </span>
      ),
      children: (
        <div>
          <Title level={3}>{t('committee.messages', 'הודעות')}</Title>
          {messageStore.isLoading ? (
            <Spin />
          ) : (
            <Space direction="vertical" style={{ width: '100%' }}>
              {messageStore.messages.map((msg) => (
                <MessageCard key={msg.id}>
                  <Title level={4}>{msg.title}</Title>
                  <p>{msg.content}</p>
                  <small>{new Date(msg.date).toLocaleDateString('he-IL')}</small>
                </MessageCard>
              ))}
            </Space>
          )}
        </div>
      ),
    },
  ];

  if (!hasCommittee) {
    return (
      <Layout>
        <PageContainer>
          <Title level={2} style={{ marginBottom: 20 }}>{t('committee.title', 'ניהול ועד בית')}</Title>
          <Empty
            description={
              <div>
                <Alert
                  message={t('committee.noCommittee', 'אין לך ועד בית מקושר')}
                  description={
                    <div>
                      <p>{t('committee.noCommitteeDesc', 'על מנת לנהל את ועד הבית, עליך ליצור ועד חדש או להצטרף לועד קיים.')}</p>
                      <p style={{ marginTop: 10, fontSize: '12px', color: '#999' }}>
                        Debug: userId={userStore.currentUser?.id}, committeeId={userStore.currentUser?.committeeId || 'null'}
                      </p>
                      <Space style={{ marginTop: 16 }}>
                        <Button 
                          type="primary" 
                          icon={<PlusOutlined />}
                          onClick={() => navigate('/committee/setup')}
                        >
                          {t('dashboard.createCommittee', 'צור ועד חדש')}
                        </Button>
                        <Button onClick={() => navigate('/register')}>
                          {t('dashboard.joinCommittee', 'הצטרף לועד קיים')}
                        </Button>
                        <Button onClick={async () => {
                          await userStore.fetchCurrentUser();
                          console.log('Manual refresh - User data:', userStore.currentUser);
                        }}>
                          {t('common.refresh', 'רענן')}
                        </Button>
                      </Space>
                    </div>
                  }
                  type="warning"
                  showIcon
                  style={{ marginTop: 20 }}
                />
              </div>
            }
          />
        </PageContainer>
      </Layout>
    );
  }

  // Check if user has permission to access committee management
  const isCommitteeMember = userStore.currentUser?.role === 'CommitteeMember' || 
                           userStore.currentUser?.role === 'Treasurer' ||
                           userStore.currentUser?.role === 'SuperAdmin';

  if (!isCommitteeMember) {
    return (
      <Layout>
        <PageContainer>
          <Alert
            message={t('committee.noPermission', 'אין לך הרשאה לגשת לניהול ועד בית')}
            description={t('committee.noPermissionDesc', 'רק חברי ועד, גזברים ומנהלי מערכת יכולים לגשת לעמוד זה.')}
            type="warning"
            showIcon
          />
        </PageContainer>
      </Layout>
    );
  }

  return (
    <Layout>
      <PageContainer>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <Title level={2} style={{ margin: 0 }}>{t('committee.title', 'ניהול ועד בית')}</Title>
          <Button 
            type="default" 
            icon={<SettingOutlined />}
            onClick={() => navigate('/committee/settings')}
          >
            {t('committee.settings', 'הגדרות')}
          </Button>
        </div>
        <Tabs
          activeKey={activeTab}
          onChange={(tab) => uiStore.setActiveTab(tab, 'committee-management')}
          items={tabItems}
        />

        {/* Building Modal */}
        <Modal
          title={editingBuilding ? t('common.edit', 'ערוך בניין') : t('common.add', 'הוסף בניין')}
          open={buildingModalVisible}
          onCancel={() => {
            setBuildingModalVisible(false);
            buildingForm.resetFields();
          }}
          footer={null}
        >
          <Form
            form={buildingForm}
            layout="vertical"
            onFinish={handleBuildingSubmit}
          >
            <Form.Item
              name="name"
              label={t('committee.name', 'שם')}
              rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
            >
              <Input />
            </Form.Item>
            <Form.Item
              name="address"
              label={t('committee.address', 'כתובת')}
              rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
            >
              <Input.TextArea rows={2} />
            </Form.Item>
            <Form.Item
              name="floors"
              label={t('committee.floors', 'קומות')}
            >
              <InputNumber min={1} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item
              name="apartmentsCount"
              label={t('wizard.apartmentsCount', 'מספר דירות')}
            >
              <InputNumber min={1} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item>
              <Space>
                <Button type="primary" htmlType="submit">
                  {t('common.save', 'שמור')}
                </Button>
                <Button onClick={() => setBuildingModalVisible(false)}>
                  {t('common.cancel', 'בטל')}
                </Button>
              </Space>
            </Form.Item>
          </Form>
        </Modal>

        {/* Apartment Modal */}
        <Modal
          title={editingApartment ? t('common.edit', 'ערוך דירה') : t('common.add', 'הוסף דירה')}
          open={apartmentModalVisible}
          onCancel={() => {
            setApartmentModalVisible(false);
            apartmentForm.resetFields();
            setPropertyOwnerMode('list');
          }}
          footer={null}
        >
          <Form
            form={apartmentForm}
            layout="vertical"
            onFinish={handleApartmentSubmit}
          >
            <Form.Item
              name="buildingId"
              label={t('committee.buildings', 'בניין')}
              rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
            >
              {buildingStore.buildings.length === 0 ? (
                <Alert
                  message={t('committee.noBuildings', 'אין מבנים זמינים')}
                  description={t('committee.createBuildingFirst', 'נא ליצור מבנה קודם')}
                  type="warning"
                  showIcon
                />
              ) : (
                <Select
                  placeholder={t('committee.selectBuilding', 'בחר מבנה')}
                  showSearch
                  optionFilterProp="children"
                  filterOption={(input, option) =>
                    (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                  }
                >
                  {buildingStore.buildings.map((building) => (
                    <Select.Option key={building.id} value={building.id} label={building.name}>
                      {building.name} - {building.address}
                    </Select.Option>
                  ))}
                </Select>
              )}
            </Form.Item>
            <Form.Item
              name="number"
              label={t('wizard.apartmentNumber', 'מספר דירה')}
              rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
            >
              <Input />
            </Form.Item>
            <Form.Item
              name="floor"
              label={t('wizard.floor', 'קומה')}
            >
              <InputNumber min={0} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item
              name="monthlyFee"
              label={t('wizard.monthlyFee', 'תשלום חודשי')}
            >
              <InputNumber min={0} style={{ width: '100%' }} addonAfter={`ש"ח`} />
            </Form.Item>
            <Form.Item
              name="ownerId"
              label={t('committee.propertyOwner', 'בעל הנכס')}
              tooltip={t('committee.propertyOwnerTooltip', 'בעל הנכס הוא הבעלים של הדירה. אם לא נבחר, בעל הנכס יהיה זהה לדייר.')}
            >
              <Select
                placeholder={t('committee.selectPropertyOwner', 'בחר בעל נכס (אופציונלי)')}
                allowClear
                showSearch
                optionFilterProp="children"
                onChange={(value) => {
                  if (value === '__manual__') {
                    setPropertyOwnerMode('manual');
                    // Keep __manual__ in the form so handleApartmentSubmit knows to use manual mode
                  } else {
                    setPropertyOwnerMode('list');
                    // Reset manual fields when selecting from list
                    apartmentForm.setFieldsValue({
                      propertyOwnerFirstName: undefined,
                      propertyOwnerLastName: undefined,
                      propertyOwnerPhone: undefined,
                      propertyOwnerEmail: undefined,
                    });
                  }
                }}
                filterOption={(input, option) =>
                  (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                }
              >
                {/* כל ה-owners (בעלי נכסים ודיירים) - ללא סינון */}
                {ownerStore.owners.map((owner) => (
                  <Select.Option key={owner.id} value={owner.id} label={owner.name}>
                    {owner.name} {owner.email ? `(${owner.email})` : ''}
                  </Select.Option>
                ))}
                
                {/* אופציה להזנה ידנית */}
                <Select.Option value="__manual__" label={t('committee.otherManual', 'אחר (הזן ידנית)')}>
                  <span style={{ fontStyle: 'italic', color: '#999' }}>
                    {t('committee.otherManual', 'אחר (הזן ידנית)')}
                  </span>
                </Select.Option>
              </Select>
            </Form.Item>

            {ownerIdValue === '__manual__' && (
              <>
                <Form.Item
                  name="propertyOwnerFirstName"
                  label={t('committee.propertyOwnerFirstName', 'שם פרטי של בעל הנכס')}
                >
                  <Input placeholder={t('committee.propertyOwnerFirstNamePlaceholder', 'שם פרטי')} />
                </Form.Item>
                <Form.Item
                  name="propertyOwnerLastName"
                  label={t('committee.propertyOwnerLastName', 'שם משפחה של בעל הנכס')}
                >
                  <Input placeholder={t('committee.propertyOwnerLastNamePlaceholder', 'שם משפחה')} />
                </Form.Item>
                <Form.Item
                  name="propertyOwnerPhone"
                  label={t('committee.propertyOwnerPhone', 'טלפון של בעל הנכס')}
                >
                  <Input placeholder={t('committee.propertyOwnerPhonePlaceholder', 'טלפון')} />
                </Form.Item>
                <Form.Item
                  name="propertyOwnerEmail"
                  label={t('committee.propertyOwnerEmail', 'מייל של בעל הנכס')}
                  rules={[
                    { type: 'email', message: t('auth.emailInvalid', 'אימייל לא תקין') }
                  ]}
                >
                  <Input placeholder={t('committee.propertyOwnerEmailPlaceholder', 'מייל')} />
                </Form.Item>
              </>
            )}
            <Form.Item
              name="tenantId"
              label={t('committee.tenant', 'דייר')}
              rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
              tooltip={t('committee.tenantTooltip', 'הדייר הוא מי שגר בדירה ומקבל פניות ותשלומים.')}
            >
              <Select
                placeholder={t('committee.selectTenant', 'בחר דייר')}
                showSearch
                optionFilterProp="children"
                filterOption={(input, option) =>
                  (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                }
              >
                {ownerStore.owners.map((owner) => (
                  <Select.Option key={owner.id} value={owner.id} label={owner.name}>
                    {owner.name} {owner.email ? `(${owner.email})` : ''}
                  </Select.Option>
                ))}
              </Select>
            </Form.Item>
            <Form.Item>
              <Space>
                <Button type="primary" htmlType="submit">
                  {t('common.save', 'שמור')}
                </Button>
                <Button onClick={() => setApartmentModalVisible(false)}>
                  {t('common.cancel', 'בטל')}
                </Button>
              </Space>
            </Form.Item>
          </Form>
        </Modal>

        {/* Owner Modal */}
        <Modal
          title={editingOwner ? t('common.edit', 'ערוך דייר') : t('common.add', 'הוסף דייר')}
          open={ownerModalVisible}
          onCancel={() => {
            setOwnerModalVisible(false);
            ownerForm.resetFields();
            setGeneratedPassword('');
            setOwnerUserType('new');
            setSelectedUserId(undefined);
          }}
          footer={null}
        >
          <Form
            form={ownerForm}
            layout="vertical"
            onFinish={handleOwnerSubmit}
          >
            {!editingOwner && (
              <Form.Item
                label={t('owner.userType', 'סוג משתמש')}
                rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
              >
                <Radio.Group
                  value={ownerUserType}
                  onChange={(e) => {
                    setOwnerUserType(e.target.value);
                    setSelectedUserId(undefined);
                    ownerForm.setFieldsValue({ userId: undefined, email: '' });
                  }}
                >
                  <Radio value="new">{t('owner.newUser', 'משתמש חדש')}</Radio>
                  <Radio value="existing">{t('owner.existingUser', 'משתמש קיים')}</Radio>
                </Radio.Group>
              </Form.Item>
            )}
            {!editingOwner && ownerUserType === 'existing' && (
              <Form.Item
                name="userId"
                label={t('owner.selectUser', 'בחר משתמש')}
                rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
              >
                <Select
                  placeholder={t('owner.selectUserPlaceholder', 'בחר משתמש מהוועד')}
                  showSearch
                  optionFilterProp="children"
                  loading={userStore.isLoadingCommitteeUsers}
                  onChange={(value) => {
                    setSelectedUserId(value);
                    const selectedUser = userStore.committeeUsers.find(u => u.id === value);
                    if (selectedUser) {
                      ownerForm.setFieldsValue({ email: selectedUser.email });
                    }
                  }}
                  filterOption={(input, option) =>
                    (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                  }
                >
                  {userStore.committeeUsers
                    .filter(user => !user.ownerId) // Only show users not already linked to an owner
                    .map((user) => (
                      <Select.Option
                        key={user.id}
                        value={user.id}
                        label={`${user.name || ''} ${user.email}`.trim()}
                      >
                        {user.name ? `${user.name} (${user.email})` : user.email} - {user.role}
                      </Select.Option>
                    ))}
                </Select>
              </Form.Item>
            )}
            <Form.Item
              name="name"
              label={t('owner.name', 'שם')}
              rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
            >
              <Input />
            </Form.Item>
            <Form.Item
              name="email"
              label={t('owner.email', 'אימייל')}
              rules={[
                { required: ownerUserType === 'new' || !selectedUserId, message: t('common.required', 'שדה חובה') },
                { type: 'email', message: t('auth.emailInvalid', 'אימייל לא תקין') }
              ]}
            >
              <Input disabled={ownerUserType === 'existing' && !!selectedUserId} />
            </Form.Item>
            {!editingOwner && ownerUserType === 'new' && (
              <Form.Item
                name="password"
                label={t('auth.password', 'סיסמה')}
                rules={[{ required: false }]}
                help={t('owner.passwordHelp', 'אם לא תזין סיסמה, תיווצר סיסמה אקראית שתישלח במייל')}
              >
                <Input.Group compact>
                  <Input.Password 
                    placeholder={t('auth.passwordPlaceholder', 'סיסמה זמנית (אופציונלי)')} 
                    style={{ width: 'calc(100% - 120px)' }}
                    value={generatedPassword}
                    onChange={(e) => {
                      const value = e.target.value;
                      setGeneratedPassword(value);
                      ownerForm.setFieldsValue({ password: value });
                    }}
                  />
                  <Button 
                    type="button"
                    onClick={() => {
                      const randomPassword = generateRandomPassword(12);
                      setGeneratedPassword(randomPassword);
                      ownerForm.setFieldsValue({ password: randomPassword });
                    }}
                    style={{ width: '120px' }}
                  >
                    {t('owner.generatePassword', 'צור סיסמה')}
                  </Button>
                </Input.Group>
              </Form.Item>
            )}
            {!editingOwner && ownerUserType === 'new' && (
              <Form.Item
                name="sendCredentials"
                valuePropName="checked"
                initialValue={true}
              >
                <Checkbox>
                  {t('owner.sendCredentials', 'שלח פרטי התחברות במייל')}
                </Checkbox>
              </Form.Item>
            )}

            <Form.Item
              name="phone"
              label={t('owner.phone', 'טלפון')}
            >
              <Input />
            </Form.Item>
            <Form.Item
              name="idNumber"
              label={t('owner.idNumber', 'תעודת זהות')}
            >
              <Input />
            </Form.Item>
            <Form.Item
              name="apartmentId"
              label={t('wizard.apartments', 'דירה')}
            >
              {apartmentStore.apartments.length === 0 ? (
                <Alert
                  message={t('committee.noApartments', 'אין דירות זמינות')}
                  description={t('committee.createApartmentFirst', 'נא ליצור דירה קודם')}
                  type="warning"
                  showIcon
                />
              ) : (
                <Select
                  placeholder={t('committee.selectApartment', 'בחר דירה')}
                  showSearch
                  optionFilterProp="children"
                  allowClear
                  filterOption={(input, option) =>
                    (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                  }
                >
                  {[...apartmentStore.apartments]
                    .sort((a, b) => {
                      // Sort by building name first, then by apartment number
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
              )}
            </Form.Item>
            {!editingOwner && ownerApartmentId && (
              <>
                <Form.Item
                  label={t('committee.isTenantPropertyOwner', 'האם הדייר הוא בעל הנכס?')}
                >
                  <Radio.Group
                    value={isTenantPropertyOwner}
                    onChange={(e) => {
                      setIsTenantPropertyOwner(e.target.value);
                      if (e.target.value) {
                        // Reset property owner fields if tenant is the owner
                        ownerForm.setFieldsValue({
                          propertyOwnerFirstName: undefined,
                          propertyOwnerLastName: undefined,
                          propertyOwnerPhone: undefined,
                          propertyOwnerEmail: undefined,
                        });
                      }
                    }}
                  >
                    <Radio value={true}>{t('common.yes', 'כן')}</Radio>
                    <Radio value={false}>{t('common.no', 'לא')}</Radio>
                  </Radio.Group>
                </Form.Item>
                {!isTenantPropertyOwner && (
                  <>
                    <Form.Item
                      name="propertyOwnerFirstName"
                      label={t('committee.propertyOwnerFirstName', 'שם פרטי של בעל הנכס')}
                    >
                      <Input placeholder={t('committee.propertyOwnerFirstNamePlaceholder', 'שם פרטי')} />
                    </Form.Item>
                    <Form.Item
                      name="propertyOwnerLastName"
                      label={t('committee.propertyOwnerLastName', 'שם משפחה של בעל הנכס')}
                    >
                      <Input placeholder={t('committee.propertyOwnerLastNamePlaceholder', 'שם משפחה')} />
                    </Form.Item>
                    <Form.Item
                      name="propertyOwnerPhone"
                      label={t('committee.propertyOwnerPhone', 'טלפון של בעל הנכס')}
                    >
                      <Input placeholder={t('committee.propertyOwnerPhonePlaceholder', 'טלפון')} />
                    </Form.Item>
                    <Form.Item
                      name="propertyOwnerEmail"
                      label={t('committee.propertyOwnerEmail', 'מייל של בעל הנכס')}
                      rules={[
                        { type: 'email', message: t('auth.emailInvalid', 'אימייל לא תקין') }
                      ]}
                    >
                      <Input placeholder={t('committee.propertyOwnerEmailPlaceholder', 'מייל')} />
                    </Form.Item>
                  </>
                )}
              </>
            )}
            <Form.Item>
              <Space>
                <Button type="primary" htmlType="submit">
                  {t('common.save', 'שמור')}
                </Button>
                <Button onClick={() => setOwnerModalVisible(false)}>
                  {t('common.cancel', 'בטל')}
                </Button>
              </Space>
            </Form.Item>
          </Form>
        </Modal>

        {/* Receipt Modal - Using CreateReceiptModal component */}
        <CreateReceiptModal
          visible={createReceiptModalVisible}
          onCancel={() => setCreateReceiptModalVisible(false)}
          onSuccess={handleReceiptSuccess}
        />

        {/* Expense Modal */}
        <Modal
          title={editingExpense ? t('common.edit', 'ערוך הוצאה') : t('common.add', 'הוסף הוצאה')}
          open={expenseModalVisible}
          onCancel={() => {
            setExpenseModalVisible(false);
            expenseForm.resetFields();
          }}
          footer={null}
        >
          <Form
            form={expenseForm}
            layout="vertical"
            onFinish={handleExpenseSubmit}
          >
            <Form.Item
              name="amount"
              label={t('expenses.amount', 'סכום')}
              rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
            >
              <InputNumber min={0} style={{ width: '100%' }} addonAfter={`ש"ח`} />
            </Form.Item>

            <Form.Item
              name="date"
              label={t('expenses.date', 'תאריך')}
              rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
            >
              <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
            </Form.Item>

            <Form.Item
              name="description"
              label={t('expenses.description', 'תיאור')}
              rules={[{ required: true, message: t('common.required', 'שדה חובה') }]}
            >
              <Input.TextArea rows={3} />
            </Form.Item>

            <Form.Item
              name="category"
              label={t('expenses.category', 'קטגוריה')}
            >
              <Select placeholder={t('expenses.selectCategory', 'בחר קטגוריה')}>
                <Select.Option value="maintenance">{t('expenses.maintenance', 'תחזוקה')}</Select.Option>
                <Select.Option value="utilities">{t('expenses.utilities', 'שירותים')}</Select.Option>
                <Select.Option value="insurance">{t('expenses.insurance', 'ביטוח')}</Select.Option>
                <Select.Option value="cleaning">{t('expenses.cleaning', 'ניקיון')}</Select.Option>
                <Select.Option value="security">{t('expenses.security', 'אבטחה')}</Select.Option>
                <Select.Option value="other">{t('expenses.other', 'אחר')}</Select.Option>
              </Select>
            </Form.Item>

            <Form.Item
              name="contractorId"
              label={t('expenses.contractor', 'ספק/קבלן')}
            >
              <Select 
                placeholder={t('expenses.selectContractor', 'בחר ספק/קבלן')}
                allowClear
              >
                {/* TODO: Add contractor options when contractor store is available */}
              </Select>
            </Form.Item>

            <Form.Item
              name="document"
              label={t('expenses.document', 'מסמך')}
            >
              <Input 
                type="file" 
                accept=".pdf,.jpg,.jpeg,.png"
                placeholder={t('expenses.uploadDocument', 'העלה מסמך')}
              />
            </Form.Item>

            <Form.Item>
              <Space>
                <Button type="primary" htmlType="submit">
                  {t('common.save', 'שמור')}
                </Button>
                <Button onClick={() => setExpenseModalVisible(false)}>
                  {t('common.cancel', 'בטל')}
                </Button>
              </Space>
            </Form.Item>
          </Form>
        </Modal>
      </PageContainer>
    </Layout>
  );
});
