import React from 'react';
import { observer } from 'mobx-react-lite';
import { Link, useLocation } from 'react-router-dom';
import { Layout, Tooltip, Badge, Drawer, Button } from 'antd';
import {
  DashboardOutlined,
  UserOutlined,
  QuestionCircleOutlined,
  BankOutlined,
  SettingOutlined,
  HomeOutlined,
  LeftOutlined,
  FolderOutlined,
  WalletOutlined,
  NotificationOutlined,
  FormOutlined,
  PieChartOutlined,
  FileTextOutlined,
  ShoppingCartOutlined,
  ReceiptOutlined,
  NumberOutlined,
  BarcodeOutlined,
  BarChartOutlined,
} from '@ant-design/icons';
import { uiStore } from '../stores/UI/ui.store';
import { userStore } from '../stores/Users/user.store';
import { committeeStore } from '../stores/Committees/committee.store';
import { businessStore } from '../stores/Businesses/business.store';
import { useTranslation } from 'react-i18next';
import { inquiryMessageStore } from '../stores/InquiryMessages/inquiry-message.store';
import { broadcastMessageStore } from '../stores/BroadcastMessages/broadcast-message.store';
import { committeeInquiryStore } from '../stores/CommitteeInquiries/committee-inquiry.store';
import { surveyStore } from '../stores/Surveys/survey.store';
import { i18nStore } from '../stores/I18n/i18n.store';
import { useTheme } from '../theme/ThemeProvider';
import styled from 'styled-components';
import { useMemo, useState, useEffect } from 'react';

const { Sider } = Layout;

interface MenuItem {
  key: string;
  icon: React.ReactNode;
  label: string;
  to: string;
  permissions?: string[]; // Optional permissions array
  badge?: number;
}

interface MenuGroup {
  key: string;
  groupLabel: string;
  type: 'group';
  children: MenuItem[];
}

interface MenuDivider {
  type: 'divider';
}

type MenuItemType = MenuItem | MenuGroup | MenuDivider;

const StyledSider = styled(Sider)<{ $isRTL: boolean; $surfaceColor?: string }>`
  overflow: hidden;
  height: calc(100vh - 64px);
  box-shadow: ${props => {
    const theme = props.theme as any;
    const isDark = theme?.mode === 'dark';
    const shadowColor = isDark ? 'rgba(0, 0, 0, 0.3)' : 'rgba(0, 0, 0, 0.12)';
    return props.$isRTL 
      ? `-1px 0 3px ${shadowColor}, -2px 0 1px ${isDark ? 'rgba(0, 0, 0, 0.2)' : 'rgba(0, 0, 0, 0.08)'}` 
      : `1px 0 3px ${shadowColor}, 2px 0 1px ${isDark ? 'rgba(0, 0, 0, 0.2)' : 'rgba(0, 0, 0, 0.08)'}`;
  }};
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  display: flex;
  flex-direction: column;
  
  background: ${props => {
    if (props.$surfaceColor) {
      return props.$surfaceColor;
    }
    const theme = props.theme as any;
    const surfaceColor = theme?.colors?.surface;
    if (surfaceColor) {
      return surfaceColor;
    }
    return theme?.mode === 'dark' ? '#1f1f1f' : '#ffffff';
  }} !important;
  
  &.ant-layout-sider,
  &.ant-layout-sider-light,
  &.ant-layout-sider-dark {
    background: ${props => {
      if (props.$surfaceColor) {
        return props.$surfaceColor;
      }
      const theme = props.theme as any;
      const surfaceColor = theme?.colors?.surface;
      if (surfaceColor) {
        return surfaceColor;
      }
      return theme?.mode === 'dark' ? '#1f1f1f' : '#ffffff';
    }} !important;
  }

  .ant-layout-sider-trigger {
    display: none;
  }

  @media (max-width: 768px) {
    display: none;
  }
`;

const SiderContent = styled.div`
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 8px 0;
`;

const MenuContainer = styled.div<{ $isRTL: boolean; $collapsed: boolean }>`
  display: flex;
  flex-direction: column;
  height: 100%;
  color: ${props => {
    const theme = props.theme as any;
    return theme?.colors?.text || (theme?.mode === 'dark' ? '#ffffff' : '#333333');
  }};
`;

const MenuGroupTitle = styled.div<{ $collapsed: boolean }>`
  padding: ${props => props.$collapsed ? '8px 0' : '16px 16px 8px 16px'};
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: ${props => {
    const theme = props.theme as any;
    return theme?.colors?.textSecondary || (theme?.mode === 'dark' ? '#bfbfbf' : '#666666');
  }};
  display: ${props => props.$collapsed ? 'none' : 'block'};
  margin-bottom: 8px;
`;

const MenuList = styled.ul`
  list-style: none;
  padding: 0;
  margin: 0;
`;

const MenuListItem = styled.li<{ $isActive: boolean; $collapsed: boolean; $isRTL: boolean }>`
  margin: 2px 8px;
  border-radius: ${props => props.$collapsed ? '50%' : '24px'};
  height: 40px;
  line-height: 40px;
  padding: 0 ${props => props.$collapsed ? '0' : '16px'};
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  width: ${props => props.$collapsed ? '40px' : 'auto'};
  display: flex;
  align-items: center;
  justify-content: ${props => props.$collapsed ? 'center' : 'flex-start'};
  
  background: ${props => {
    const theme = props.theme as any;
    return props.$isActive 
      ? (theme?.colors?.primary || '#667eea')
      : 'transparent';
  }};
  color: ${props => {
    const theme = props.theme as any;
    return props.$isActive 
      ? '#ffffff'
      : (theme?.colors?.text || (theme?.mode === 'dark' ? '#ffffff' : '#333333'));
  }};
  
  ${props => {
    const theme = props.theme as any;
    return props.$isActive ? `
      box-shadow: ${theme?.mode === 'dark' 
        ? '0 2px 8px rgba(102, 126, 234, 0.4)' 
        : '0 2px 4px rgba(102, 126, 234, 0.2)'};
      font-weight: 500;
    ` : '';
  }}
  
  &:hover {
    background: ${props => {
      const theme = props.theme as any;
      return props.$isActive
        ? (theme?.colors?.primary || '#667eea')
        : (theme?.mode === 'dark' 
          ? 'rgba(255, 255, 255, 0.08)' 
          : 'rgba(0, 0, 0, 0.04)');
    }};
  }
  
  a {
    display: flex;
    align-items: center;
    justify-content: ${props => props.$collapsed ? 'center' : 'flex-start'};
    width: 100%;
    height: 100%;
    color: inherit;
    text-decoration: none;
    gap: 12px;
    
    .menu-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 16px;
      color: inherit;
      flex-shrink: 0;
      width: ${props => props.$collapsed ? 'auto' : '20px'};
      
      svg,
      .anticon {
        color: inherit !important;
        fill: ${props => {
          const theme = props.theme as any;
          return props.$isActive 
            ? '#ffffff' 
            : (theme?.mode === 'dark' ? '#ffffff' : '#333333');
        }} !important;
        stroke: ${props => {
          const theme = props.theme as any;
          return props.$isActive 
            ? '#ffffff' 
            : (theme?.mode === 'dark' ? '#ffffff' : '#333333');
        }} !important;
      }
      
      svg path,
      svg circle,
      svg rect,
      svg polygon,
      svg polyline {
        fill: ${props => {
          const theme = props.theme as any;
          return props.$isActive 
            ? '#ffffff' 
            : (theme?.mode === 'dark' ? '#ffffff' : '#333333');
        }} !important;
        stroke: ${props => {
          const theme = props.theme as any;
          return props.$isActive 
            ? '#ffffff' 
            : (theme?.mode === 'dark' ? '#ffffff' : '#333333');
        }} !important;
      }
    }
    
    .menu-label {
      display: ${props => props.$collapsed ? 'none' : 'block'};
      flex: 1;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }
`;

const Divider = styled.div`
  height: 1px;
  background: ${props => {
    const theme = props.theme as any;
    return theme?.colors?.border || (theme?.mode === 'dark' ? '#434343' : '#e0e0e0');
  }};
  margin: 8px 16px;
`;

const ToggleButtonWrapper = styled.div<{ $isRTL: boolean }>`
  position: absolute;
  ${props => props.$isRTL ? 'left: -10px;' : 'right: -10px;'}
  top: 8px;
  z-index: 10;
`;

const ToggleButton = styled(Button)<{ $isRTL: boolean }>`
  background: ${props => {
    const theme = props.theme as any;
    return theme?.mode === 'dark' ? '#434343' : '#e0e0e0';
  }};
  color: ${props => {
    const theme = props.theme as any;
    return theme?.mode === 'dark' ? '#ffffff' : (theme?.colors?.primary || '#667eea');
  }};
  border-radius: 50px !important;
  height: 25px !important;
  width: auto;
  min-width: 25px !important;
  padding: 0 8px;
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  
  .anticon {
    color: ${props => {
      const theme = props.theme as any;
      return theme?.mode === 'dark' ? '#ffffff' : (theme?.colors?.primary || '#667eea');
    }} !important;
  }
  
  svg {
    color: ${props => {
      const theme = props.theme as any;
      return theme?.mode === 'dark' ? '#ffffff' : (theme?.colors?.primary || '#667eea');
    }} !important;
    fill: ${props => {
      const theme = props.theme as any;
      return theme?.mode === 'dark' ? '#ffffff' : (theme?.colors?.primary || '#667eea');
    }} !important;
  }
  
  &:hover {
    background: ${props => {
      const theme = props.theme as any;
      return theme?.mode === 'dark' 
        ? 'rgba(255, 255, 255, 0.12)' 
        : 'rgba(102, 126, 234, 0.1)';
    }};
    color: ${props => {
      const theme = props.theme as any;
      return theme?.mode === 'dark' ? '#ffffff' : (theme?.colors?.primary || '#667eea');
    }};
    
    .anticon {
      color: ${props => {
        const theme = props.theme as any;
        return theme?.mode === 'dark' ? '#ffffff' : (theme?.colors?.primary || '#667eea');
      }} !important;
    }
    
    svg {
      color: ${props => {
        const theme = props.theme as any;
        return theme?.mode === 'dark' ? '#ffffff' : (theme?.colors?.primary || '#667eea');
      }} !important;
      fill: ${props => {
        const theme = props.theme as any;
        return theme?.mode === 'dark' ? '#ffffff' : (theme?.colors?.primary || '#667eea');
      }} !important;
    }
  }
`;

const StyledDrawer = styled(Drawer)<{ $isRTL: boolean }>`
  .ant-drawer-body {
    padding: 0;
  }
`;

interface SideNavProps {
  isOwner?: boolean;
  drawerVisible?: boolean;
  setDrawerVisible?: (visible: boolean) => void;
}

export const SideNav = observer(({ isOwner = false, drawerVisible: externalDrawerVisible, setDrawerVisible: externalSetDrawerVisible }: SideNavProps) => {
  const location = useLocation();
  const { t } = useTranslation();
  const { mode } = useTheme();
  const hasBusiness = !!userStore.currentUser?.currentBusinessId;
  const hasCommittee = !!userStore.currentUser?.currentCommitteeId;
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  const [internalDrawerVisible, setInternalDrawerVisible] = useState(false);
  const isRTL = i18nStore.currentLanguage === 'he';
  
  useEffect(() => {
    if (hasBusiness) {
      businessStore.loadCurrentBusiness();
    }
    if (hasCommittee) {
      committeeStore.loadCurrentCommittee();
    }
  }, [hasBusiness, hasCommittee]);
  
  const isBusiness = hasBusiness;
  
  const drawerVisible = externalDrawerVisible !== undefined ? externalDrawerVisible : internalDrawerVisible;
  const setDrawerVisible = externalSetDrawerVisible || setInternalDrawerVisible;
  const collapsed = uiStore.sidebarCollapsed && !isMobile;

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (isMobile && drawerVisible) {
      setDrawerVisible(false);
    }
  }, [location.pathname, isMobile, drawerVisible, setDrawerVisible]);

  // Owner menu items
  const ownerMenuItems: MenuItemType[] = useMemo(() => [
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
  ], [t, inquiryMessageStore.unreadCount, inquiryMessageStore.statusChangesCount, broadcastMessageStore.unreadCount, committeeInquiryStore.unreadCount, surveyStore.unreadCount]);

  // Committee menu items
  const committeeMenuItems: MenuItemType[] = useMemo(() => [
    {
      key: 'dashboard',
      icon: <DashboardOutlined />,
      label: t('common.dashboard'),
      to: hasBusiness ? '/business-dashboard' : (hasCommittee ? '/committee-dashboard' : '/dashboard'),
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
        ...(hasBusiness ? [
          {
            key: 'business/invoices',
            icon: <FileTextOutlined />,
            label: t('invoices.title', 'חשבוניות מס'),
            to: '/business/invoices',
          },
          {
            key: 'business/invoice-receipts',
            icon: <FileTextOutlined />,
            label: t('invoiceReceipts.title', 'חשבוניות מס קבלה'),
            to: '/business/invoice-receipts',
          },
          {
            key: 'business/receipts',
            icon: <FolderOutlined />,
            label: t('receipts.businessReceipts', 'קבלות עסק'),
            to: '/business/receipts',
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
            key: 'vat-returns',
            icon: <PieChartOutlined />,
            label: t('vat.title', 'דיווחי מע"מ'),
            to: '/vat-returns',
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
            label: t('reports.businessReports', 'דוחות כספיים'),
            to: '/business/reports',
          },
        ] : []),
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
  ], [t, hasCommittee, hasBusiness, inquiryMessageStore.unreadCount, inquiryMessageStore.newInquiriesCount]);

  const menuItems = isOwner ? ownerMenuItems : committeeMenuItems;

  const isActive = (to: string): boolean => {
    return location.pathname === to || location.pathname.startsWith(to + '/');
  };

  const renderMenuItem = (item: MenuItem, collapsed: boolean): React.ReactNode => {
    const active = isActive(item.to);
    const labelText = item.label;
    
    const linkContent = collapsed ? (
      <Link to={item.to} onClick={() => isMobile && setDrawerVisible(false)}>
        <span className="menu-icon">{item.icon}</span>
      </Link>
    ) : (
      <Link to={item.to} onClick={() => isMobile && setDrawerVisible(false)}>
        <span className="menu-icon">{item.icon}</span>
        <span className="menu-label">{labelText}</span>
        {item.badge !== undefined && item.badge > 0 && (
          <Badge count={item.badge} offset={[10, 0]} />
        )}
      </Link>
    );
    
    const menuItemContent = (
      <MenuListItem 
        key={item.key} 
        $isActive={active} 
        $collapsed={collapsed}
        $isRTL={isRTL}
      >
        {linkContent}
      </MenuListItem>
    );

    if (collapsed) {
      return (
        <Tooltip key={item.key} title={labelText} placement="right">
          {menuItemContent}
        </Tooltip>
      );
    }

    return menuItemContent;
  };

  const renderMenuGroup = (group: MenuGroup, collapsed: boolean): React.ReactNode => {
    return (
      <div key={group.key}>
        <MenuGroupTitle $collapsed={collapsed}>{group.groupLabel}</MenuGroupTitle>
        <MenuList>
          {group.children.map(item => renderMenuItem(item, collapsed))}
        </MenuList>
      </div>
    );
  };

  const menuContent = (
    <MenuContainer $isRTL={isRTL} $collapsed={collapsed}>
      {menuItems.map((item, index) => {
        if ('type' in item && item.type === 'divider') {
          return <Divider key={`divider-${index}`} />;
        }
        if ('type' in item && item.type === 'group') {
          return renderMenuGroup(item, collapsed);
        }
        if ('to' in item) {
          return renderMenuItem(item, collapsed);
        }
        return null;
      })}
    </MenuContainer>
  );

  if (isMobile) {
    return (
      <StyledDrawer
        $isRTL={isRTL}
        title={t('home.title')}
        placement={isRTL ? "right" : "left"}
        onClose={() => setDrawerVisible(false)}
        open={drawerVisible}
        width={280}
        bodyStyle={{ padding: 0 }}
      >
        {menuContent}
      </StyledDrawer>
    );
  }

  const surfaceColor = mode === 'dark' ? '#1f1f1f' : '#ffffff';

  return (
    <div id="side-nav-container" style={{ position: 'relative', height: '100%' }}>
      <StyledSider
        id="main-side-nav"
        $isRTL={isRTL}
        $surfaceColor={surfaceColor}
        collapsible={false}
        collapsed={collapsed}
        width={256}
        collapsedWidth={64}
        theme="light"
      >
        <SiderContent>
          {menuContent}
        </SiderContent>
      </StyledSider>
      <ToggleButtonWrapper $isRTL={isRTL}>
        <ToggleButton
          $isRTL={isRTL}
          type="text"
          size="small"
          icon={<LeftOutlined style={{ 
            transform: collapsed ? (isRTL ? 'rotate(180deg)' : 'rotate(0deg)') : (isRTL ? 'rotate(0deg)' : 'rotate(180deg)'),
            transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
          }} />}
          onClick={() => uiStore.toggleSidebar()}
          aria-label={collapsed ? t('common.expand', 'הרחב תפריט') : t('common.collapse', 'כווץ תפריט')}
        />
      </ToggleButtonWrapper>
    </div>
  );
});
