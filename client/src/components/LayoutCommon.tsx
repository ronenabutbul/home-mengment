import { Link } from 'react-router-dom';
import { Button, Dropdown, Space, Avatar, Badge, Layout as AntLayout, Menu } from 'antd';
import { 
  LogoutOutlined,
  MoonOutlined,
  SunOutlined,
  GlobalOutlined,
  UserOutlined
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
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  padding: 0 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  position: sticky;
  top: 0;
  z-index: 1000;
`;

export const Logo = styled(Link)`
  font-size: 1.3rem;
  font-weight: 700;
  color: ${props => props.theme.colors.primary};
  text-decoration: none;
  transition: color 0.3s ease;
  
  &:hover {
    color: ${props => props.theme.colors.secondary};
  }
`;

export const NavMenu = styled(Menu)`
  border-bottom: none;
  background: transparent;
`;

export const UserActions = styled(Space)`
  border-right: 1px solid ${props => props.theme.colors.border};
  padding-right: 15px;
  margin-right: 15px;
`;

export const StyledContent = styled(Content)`
  padding: 30px 20px;
  max-width: 1400px;
  margin: 0 auto;
  width: 100%;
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
      key: 'language',
      icon: <GlobalOutlined />,
      label: i18n.language === 'he' ? 'English' : 'עברית',
      onClick: () => changeLanguage(i18n.language === 'he' ? 'en' : 'he'),
    },
    {
      key: 'theme',
      icon: mode === 'dark' ? <SunOutlined /> : <MoonOutlined />,
      label: mode === 'dark' ? t('common.lightMode', 'Light Mode') : t('common.darkMode', 'Dark Mode'),
      onClick: toggleMode,
    },
    {
      type: 'divider',
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: t('common.logout'),
      danger: true,
      onClick: handleLogout,
    },
  ];

  return { userMenuItems, changeLanguage, toggleMode, mode, i18n };
};

export const UserMenuSection = observer(() => {
  const { userMenuItems } = useUserMenu();

  return (
    <UserActions>
      <Badge dot color="green" style={{ marginRight: 8 }}>
        <Avatar size="small" icon={<UserOutlined />} style={{ backgroundColor: '#667eea' }} />
      </Badge>
      <span style={{ color: 'inherit', fontWeight: 500 }}>{userStore.currentUser?.email}</span>
      <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
        <Button type="text" icon={<UserOutlined />} />
      </Dropdown>
    </UserActions>
  );
});

export const GuestMenuSection = () => {
  const { changeLanguage, toggleMode, mode, i18n } = useUserMenu();

  return (
    <Space>
      <Button type="text" icon={<GlobalOutlined />} onClick={() => changeLanguage(i18n.language === 'he' ? 'en' : 'he')}>
        {i18n.language === 'he' ? 'EN' : 'עב'}
      </Button>
      <Button type="text" icon={mode === 'dark' ? <SunOutlined /> : <MoonOutlined />} onClick={toggleMode} />
    </Space>
  );
};

