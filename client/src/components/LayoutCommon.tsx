import { Link } from 'react-router-dom';
import { Button, Dropdown, Space, Avatar, Layout as AntLayout, Menu } from 'antd';
import { 
  LogoutOutlined,
  MoonOutlined,
  SunOutlined,
  GlobalOutlined,
  UserOutlined,
  SettingOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import { userStore } from '../stores/Users/user.store';
import { useTheme } from '../theme/ThemeProvider';
import { i18nStore } from '../stores/I18n/i18n.store';
import { useTranslation } from 'react-i18next';
import type { MenuProps } from 'antd';
import styled from 'styled-components';

const { Header, Content } = AntLayout;

export const StyledHeader = styled(Header)`
  background: ${props => props.theme.colors.surface};
  border-bottom: 1px solid ${props => props.theme.colors.borderSubtle};
  padding: 0 var(--space-6);
  height: 64px;
  line-height: 64px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  position: sticky;
  top: 0;
  z-index: 100;
  
  @media (max-width: 768px) {
    padding: 0 var(--space-4);
  }
`;

export const Logo = styled(Link)`
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  color: ${props => props.theme.colors.primary};
  text-decoration: none;
  transition: opacity var(--transition-fast);
  display: flex;
  align-items: center;
  gap: var(--space-2);
  
  &:hover {
    opacity: 0.8;
    color: ${props => props.theme.colors.primary};
  }
`;

export const NavMenu = styled(Menu)`
  border-bottom: none;
  background: transparent;
`;

export const UserActions = styled(Space)`
  display: flex;
  align-items: center;
  gap: var(--space-3);
`;

export const StyledContent = styled(Content)`
  padding: var(--space-6);
  max-width: 1400px;
  margin: 0 auto;
  width: 100%;
  
  @media (max-width: 768px) {
    padding: var(--space-4);
  }
`;

export const useUserMenu = () => {
  const navigate = useNavigate();
  const { mode, toggleMode } = useTheme();
  const { t, i18n } = useTranslation();
  const { changeLanguage } = i18nStore;

  const handleLogout = () => {
    userStore.logout();
    navigate('/');
  };

  const userMenuItems: MenuProps['items'] = [
    {
      key: 'account',
      icon: <UserOutlined />,
      label: t('menu.myAccount', 'החשבון שלי'),
      onClick: () => navigate('/account-home'),
    },
    {
      type: 'divider',
    },
    {
      key: 'language',
      icon: <GlobalOutlined />,
      label: i18n.language === 'he' ? 'English' : 'עברית',
      onClick: () => changeLanguage(i18n.language === 'he' ? 'en' : 'he'),
    },
    {
      key: 'theme',
      icon: mode === 'dark' ? <SunOutlined /> : <MoonOutlined />,
      label: mode === 'dark' ? t('common.lightMode', 'מצב בהיר') : t('common.darkMode', 'מצב כהה'),
      onClick: toggleMode,
    },
    {
      type: 'divider',
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: t('common.logout', 'התנתק'),
      danger: true,
      onClick: handleLogout,
    },
  ];

  return { userMenuItems, changeLanguage, toggleMode, mode, i18n };
};

export const UserMenuSection = observer(() => {
  const { userMenuItems, mode } = useUserMenu();
  const { t } = useTranslation();

  // Get initials from email
  const getInitials = (email: string | undefined) => {
    if (!email) return 'U';
    const name = email.split('@')[0];
    return name.charAt(0).toUpperCase();
  };

  return (
    <UserActionsWrapper>
      <Dropdown 
        menu={{ items: userMenuItems }} 
        placement="bottomLeft"
        trigger={['click']}
      >
        <UserButton>
          <UserAvatar $mode={mode}>
            {getInitials(userStore.currentUser?.email)}
          </UserAvatar>
          <UserInfo>
            <UserName>{userStore.currentUser?.email?.split('@')[0]}</UserName>
            <UserEmail>{userStore.currentUser?.email}</UserEmail>
          </UserInfo>
        </UserButton>
      </Dropdown>
    </UserActionsWrapper>
  );
});

export const GuestMenuSection = () => {
  const { changeLanguage, toggleMode, mode, i18n } = useUserMenu();
  const { t } = useTranslation();

  return (
    <GuestActions>
      <IconButton 
        type="text" 
        icon={<GlobalOutlined />} 
        onClick={() => changeLanguage(i18n.language === 'he' ? 'en' : 'he')}
        title={i18n.language === 'he' ? 'English' : 'עברית'}
      />
      <IconButton 
        type="text" 
        icon={mode === 'dark' ? <SunOutlined /> : <MoonOutlined />} 
        onClick={toggleMode}
        title={mode === 'dark' ? 'Light Mode' : 'Dark Mode'}
      />
    </GuestActions>
  );
};

// Additional Styled Components

const UserActionsWrapper = styled.div`
  display: flex;
  align-items: center;
`;

const UserButton = styled.button`
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-3);
  background: var(--surface-interactive);
  border: none;
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all var(--transition-fast);
  
  &:hover {
    background: var(--surface-interactive-hover);
  }
  
  @media (max-width: 576px) {
    padding: var(--space-2);
  }
`;

const UserAvatar = styled.div<{ $mode: string }>`
  width: 32px;
  height: 32px;
  border-radius: var(--radius-full);
  background: ${props => props.$mode === 'dark' 
    ? 'linear-gradient(135deg, #8ab4f8 0%, #aecbfa 100%)'
    : 'linear-gradient(135deg, #1a73e8 0%, #4285f4 100%)'
  };
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  flex-shrink: 0;
`;

const UserInfo = styled.div`
  text-align: start;
  
  @media (max-width: 576px) {
    display: none;
  }
`;

const UserName = styled.div`
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--text-primary);
  line-height: 1.2;
`;

const UserEmail = styled.div`
  font-size: var(--font-size-xs);
  color: var(--text-tertiary);
  line-height: 1.2;
`;

const GuestActions = styled.div`
  display: flex;
  align-items: center;
  gap: var(--space-1);
`;

const IconButton = styled(Button)`
  width: 40px;
  height: 40px;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-full);
  color: var(--icon-default);
  
  &:hover {
    background: var(--surface-interactive-hover);
    color: var(--text-primary);
  }
  
  .anticon {
    font-size: 18px;
  }
`;
