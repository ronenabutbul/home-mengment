import { ReactElement } from 'react';
import {
  DashboardOutlined,
  UserOutlined,
  QuestionCircleOutlined,
  BankOutlined,
  SettingOutlined,
  HomeOutlined,
  FolderOutlined,
  WalletOutlined,
  NotificationOutlined,
  FormOutlined,
  PieChartOutlined,
  FileTextOutlined,
  ShoppingCartOutlined,
  FileOutlined,
  NumberOutlined,
  BarcodeOutlined,
  BarChartOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import type { TFunction } from 'i18next';
import { inquiryMessageStore } from '../../stores/InquiryMessages/inquiry-message.store';
import { broadcastMessageStore } from '../../stores/BroadcastMessages/broadcast-message.store';
import { committeeInquiryStore } from '../../stores/CommitteeInquiries/committee-inquiry.store';
import { surveyStore } from '../../stores/Surveys/survey.store';

export interface MenuItem {
  key: string;
  icon: ReactElement;
  label: string;
  to: string;
  permissions?: string[];
  badge?: number;
}

export interface MenuGroup {
  key: string;
  groupLabel: string;
  type: 'group';
  children: MenuItem[];
}

export interface MenuDivider {
  type: 'divider';
}

export type MenuItemType = MenuItem | MenuGroup | MenuDivider;

export function getOwnerMenuItems(t: TFunction): MenuItemType[] {
  return [
    {
      key: 'main',
      icon: <HomeOutlined />,
      label: t('common.main', 'ראשי'),
      to: '/owner-portal',
    },
    {
      type: 'divider',
    },
    {
      key: 'myAccount',
      groupLabel: t('menu.myAccount', 'החשבון שלי'),
      type: 'group',
      children: [
        {
          key: 'owner-profile',
          icon: <UserOutlined />,
          label: t('ownerPortal.personalDetails', 'פרטים אישיים'),
          to: '/owner/profile',
        },
        {
          key: 'receipt-history',
          icon: <FolderOutlined />,
          label: t('ownerPortal.receiptHistory', 'היסטוריית קבלות'),
          to: '/receipt-history',
        },
      ],
    },
    {
      key: 'communication',
      groupLabel: t('menu.communication', 'תקשורת'),
      type: 'group',
      children: [
        {
          key: 'messages',
          icon: <NotificationOutlined />,
          label: t('ownerPortal.committeeMessages', 'הודעות ועד הבית'),
          to: '/messages',
        },
        {
          key: 'my-inquiries',
          icon: <FormOutlined />,
          label: t('inquiries.myInquiries', 'הפניות שלי'),
          to: '/my-inquiries',
          badge: inquiryMessageStore.unreadCount + inquiryMessageStore.statusChangesCount,
        },
        {
          key: 'create-inquiry',
          icon: <FormOutlined />,
          label: t('inquiries.create', 'פנייה לועד'),
          to: '/create-inquiry',
        },
        {
          key: 'owner/broadcast-messages',
          icon: <NotificationOutlined />,
          label: t('broadcast.messages', 'הודעות שידור'),
          to: '/owner/broadcast-messages',
          badge: broadcastMessageStore.unreadCount,
        },
        {
          key: 'owner/committee-inquiries',
          icon: <FormOutlined />,
          label: t('committee.inquiries', 'פניות מהועד'),
          to: '/owner/committee-inquiries',
          badge: committeeInquiryStore.unreadCount,
        },
      ],
    },
    {
      key: 'surveys',
      groupLabel: t('menu.surveys', 'סקרים'),
      type: 'group',
      children: [
        {
          key: 'my-surveys',
          icon: <QuestionCircleOutlined />,
          label: t('survey.mySurveys', 'הסקרים שלי'),
          to: '/my-surveys',
          badge: surveyStore.unreadCount,
        },
      ],
    },
  ];
}

export function getBusinessMenuItems(t: TFunction): MenuItemType[] {
  return [
    {
      key: 'business-dashboard',
      icon: <DashboardOutlined />,
      label: t('common.dashboard'),
      to: '/business-dashboard',
    },
    {
      type: 'divider',
    },
    {
      key: 'businessDocuments',
      groupLabel: t('menu.documents', 'מסמכים'),
      type: 'group',
      children: [
        {
          key: 'business/documents/create',
          icon: <PlusOutlined />,
          label: t('documents.createDocument', 'יצירת מסמך'),
          to: '/business/documents/create',
        },
        {
          key: 'business/invoices',
          icon: <FileTextOutlined />,
          label: t('invoices.title', 'חשבוניות מס'),
          to: '/business/invoices',
        },
        {
          key: 'business/invoice-receipts',
          icon: <FileOutlined />,
          label: t('invoiceReceipts.title', 'חשבוניות מס קבלה'),
          to: '/business/invoice-receipts',
        },
        {
          key: 'business/receipts',
          icon: <FolderOutlined />,
          label: t('businessReceipts.title', 'קבלות עסק'),
          to: '/business/receipts',
        },
      ],
    },
    {
      type: 'divider',
    },
    {
      key: 'businessFinancialManagement',
      groupLabel: t('menu.financialManagement', 'ניהול כספי'),
      type: 'group',
      children: [
        {
          key: 'vat-returns',
          icon: <PieChartOutlined />,
          label: t('vat.title', 'דיווחי מע"מ'),
          to: '/vat-returns',
        },
        {
          key: 'business/allocation-numbers',
          icon: <NumberOutlined />,
          label: t('allocationNumbers.title', 'מספרי הקצאה'),
          to: '/business/allocation-numbers',
        },
        {
          key: 'business/document-series',
          icon: <BarcodeOutlined />,
          label: t('documentSeries.title', 'סדרות מסמכים'),
          to: '/business/document-series',
        },
        {
          key: 'customers',
          icon: <UserOutlined />,
          label: t('customers.title', 'לקוחות'),
          to: '/customers',
        },
        {
          key: 'products-services',
          icon: <ShoppingCartOutlined />,
          label: t('productsServices.title', 'מוצרים ושירותים'),
          to: '/products-services',
        },
        {
          key: 'business/reports',
          icon: <BarChartOutlined />,
          label: t('businessReports.title', 'דוחות עסקיים'),
          to: '/business/reports',
        },
      ],
    },
  ];
}

export function getCommitteeMenuItems(t: TFunction, hasCommittee: boolean): MenuItemType[] {
  return [
    {
      key: 'dashboard',
      icon: <DashboardOutlined />,
      label: t('common.dashboard'),
      to: hasCommittee ? '/committee-dashboard' : '/dashboard',
    },
    {
      type: 'divider',
    },
    {
      key: 'financialManagement',
      groupLabel: t('menu.financialManagement', 'ניהול כספי'),
      type: 'group',
      children: [
        {
          key: 'receipts',
          icon: <FolderOutlined />,
          label: t('receipts.title', 'ניהול קבלות'),
          to: '/receipts',
        },
        {
          key: 'payments',
          icon: <WalletOutlined />,
          label: t('payments.title'),
          to: '/payments',
        },
        {
          key: 'reports',
          icon: <PieChartOutlined />,
          label: t('reports.title', 'דוחות'),
          to: '/reports',
        },
      ],
    },
    {
      key: 'committeeManagement',
      groupLabel: t('menu.committeeManagement', 'ניהול ועד'),
      type: 'group',
      children: [
        {
          key: 'committee',
          icon: <BankOutlined />,
          label: t('committee.title'),
          to: '/committee',
        },
        {
          key: 'committee/settings',
          icon: <SettingOutlined />,
          label: t('committee.settings', 'הגדרות ועד בית'),
          to: '/committee/settings',
        },
      ],
    },
    ...(hasCommittee ? [
      {
        key: 'communication',
        groupLabel: t('menu.communication', 'תקשורת'),
        type: 'group' as const,
        children: [
          {
            key: 'committee/owner-inquiries',
            icon: <FormOutlined />,
            label: t('inquiries.ownerInquiries', 'פניות דיירים'),
            to: '/committee/owner-inquiries',
            badge: inquiryMessageStore.unreadCount + inquiryMessageStore.newInquiriesCount,
          },
          {
            key: 'committee/inquiries',
            icon: <FormOutlined />,
            label: t('committee.inquiries', 'פניות לדיירים'),
            to: '/committee/inquiries',
          },
          {
            key: 'committee/broadcast-messages',
            icon: <NotificationOutlined />,
            label: t('broadcast.messages', 'הודעות שידור'),
            to: '/committee/broadcast-messages',
          },
        ],
      },
      {
        key: 'surveys',
        groupLabel: t('menu.surveys', 'סקרים'),
        type: 'group' as const,
        children: [
          {
            key: 'committee/surveys',
            icon: <QuestionCircleOutlined />,
            label: t('survey.surveys', 'סקרים והצבעות'),
            to: '/committee/surveys',
          },
        ],
      },
    ] : []),
    {
      type: 'divider' as const,
    },
    {
      key: 'owner-portal',
      icon: <UserOutlined />,
      label: t('ownerPortal.title'),
      to: '/owner-portal',
    },
  ];
}

