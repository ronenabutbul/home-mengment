import { useState, useEffect, useMemo } from 'react';
import { observer } from 'mobx-react-lite';
import { Layout, Drawer, Button } from 'antd';
import { LeftOutlined } from '@ant-design/icons';
import { uiStore } from '../../stores/UI/ui.store';
import { userStore } from '../../stores/Users/user.store';
import { committeeStore } from '../../stores/Committees/committee.store';
import { businessStore } from '../../stores/Businesses/business.store';
import { useTranslation } from 'react-i18next';
import { i18nStore } from '../../stores/I18n/i18n.store';
import { useTheme } from '../../theme/ThemeProvider';
import styled from 'styled-components';
import { getOwnerMenuItems, getBusinessMenuItems, getCommitteeMenuItems, MenuItemType } from './menuItems.tsx';
import { MenuRenderer } from './components/MenuRenderer';

const { Sider } = Layout;

interface SideNavProps {
  isOwner?: boolean;
  drawerVisible?: boolean;
  setDrawerVisible?: (visible: boolean) => void;
}

interface ThemeType {
  mode?: string;
  colors?: {
    surface?: string;
    text?: string;
    textSecondary?: string;
    border?: string;
    primary?: string;
  };
}

export const SideNav = observer(function SideNav({ 
  isOwner = false, 
  drawerVisible: externalDrawerVisible, 
  setDrawerVisible: externalSetDrawerVisible 
}: SideNavProps) {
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

  const menuItems: MenuItemType[] = useMemo(() => {
    if (isOwner) {
      return getOwnerMenuItems(t);
    }
    if (hasBusiness) {
      return getBusinessMenuItems(t);
    }
    return getCommitteeMenuItems(t, hasCommittee);
  }, [isOwner, hasBusiness, hasCommittee, t]);

  const handleItemClick = () => {
    if (isMobile) {
      setDrawerVisible(false);
    }
  };

  const menuContent = (
    <MenuRenderer
      items={menuItems}
      collapsed={collapsed}
      isRTL={isRTL}
      onItemClick={handleItemClick}
    />
  );

  if (isMobile) {
    return (
      <Container>
        <Drawer
          className="mobile-drawer"
          title={t('home.title')}
          placement={isRTL ? "right" : "left"}
          onClose={() => setDrawerVisible(false)}
          open={drawerVisible}
          width={280}
          bodyStyle={{ padding: 0 }}
        >
          {menuContent}
        </Drawer>
      </Container>
    );
  }

  const surfaceColor = mode === 'dark' ? '#1f1f1f' : '#ffffff';

  return (
    <Container>
      <div className="nav-wrapper">
        <StyledSider
          $isRTL={isRTL}
          $surfaceColor={surfaceColor}
          collapsible={false}
          collapsed={collapsed}
          width={256}
          collapsedWidth={64}
          theme="light"
        >
          <div className="sider-content">
            {menuContent}
          </div>
        </StyledSider>
        <div className={`toggle-button-wrapper ${isRTL ? 'rtl' : ''}`}>
          <ToggleButton
            $isRTL={isRTL}
            type="text"
            size="small"
            icon={<LeftOutlined className={`toggle-icon ${collapsed ? 'collapsed' : ''} ${isRTL ? 'rtl' : ''}`} />}
            onClick={() => uiStore.toggleSidebar()}
            aria-label={collapsed ? t('common.expand', 'הרחב תפריט') : t('common.collapse', 'כווץ תפריט')}
          />
        </div>
      </div>
    </Container>
  );
});

const StyledSider = styled(Sider)<{ $isRTL: boolean; $surfaceColor?: string }>`
  overflow: hidden;
  height: calc(100vh - 64px);
  box-shadow: ${props => {
    const theme = props.theme as ThemeType;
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
    const theme = props.theme as ThemeType;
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
      const theme = props.theme as ThemeType;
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

const ToggleButton = styled(Button)<{ $isRTL: boolean }>`
  background: ${props => {
    const theme = props.theme as ThemeType;
    return theme?.mode === 'dark' ? '#434343' : '#e0e0e0';
  }};
  color: ${props => {
    const theme = props.theme as ThemeType;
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
      const theme = props.theme as ThemeType;
      return theme?.mode === 'dark' ? '#ffffff' : (theme?.colors?.primary || '#667eea');
    }} !important;
  }
  
  svg {
    color: ${props => {
      const theme = props.theme as ThemeType;
      return theme?.mode === 'dark' ? '#ffffff' : (theme?.colors?.primary || '#667eea');
    }} !important;
    fill: ${props => {
      const theme = props.theme as ThemeType;
      return theme?.mode === 'dark' ? '#ffffff' : (theme?.colors?.primary || '#667eea');
    }} !important;
  }
  
  &:hover {
    background: ${props => {
      const theme = props.theme as ThemeType;
      return theme?.mode === 'dark' 
        ? 'rgba(255, 255, 255, 0.12)' 
        : 'rgba(102, 126, 234, 0.1)';
    }};
  }
`;

const Container = styled.div`
  .nav-wrapper {
    position: relative;
    height: 100%;
  }

  .sider-content {
    flex: 1;
    overflow-y: auto;
    overflow-x: hidden;
    padding: 8px 0;
  }

  .toggle-button-wrapper {
    position: absolute;
    right: -10px;
    top: 8px;
    z-index: 10;

    &.rtl {
      right: auto;
      left: -10px;
    }
  }

  .toggle-icon {
    transform: ${props => {
      const isCollapsed = props.className?.includes('collapsed');
      const isRTL = props.className?.includes('rtl');
      if (isCollapsed) {
        return isRTL ? 'rotate(180deg)' : 'rotate(0deg)';
      }
      return isRTL ? 'rotate(0deg)' : 'rotate(180deg)';
    }};
    transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .mobile-drawer {
    .ant-drawer-body {
      padding: 0;
    }
  }
`;

