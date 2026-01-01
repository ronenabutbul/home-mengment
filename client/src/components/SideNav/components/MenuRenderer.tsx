import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Tooltip, Badge } from 'antd';
import { MenuItem, MenuGroup, MenuItemType } from '../menuItems.tsx';
import styled from 'styled-components';

interface MenuRendererProps {
  items: MenuItemType[];
  collapsed: boolean;
  isRTL: boolean;
  onItemClick?: () => void;
}

export function MenuRenderer({ items, collapsed, isRTL, onItemClick }: MenuRendererProps) {
  const location = useLocation();

  const isActive = (to: string): boolean => {
    return location.pathname === to || location.pathname.startsWith(to + '/');
  };

  const renderMenuItem = (item: MenuItem): React.ReactNode => {
    const active = isActive(item.to);
    const labelText = item.label;
    
    const linkContent = collapsed ? (
      <Link to={item.to} onClick={onItemClick}>
        <span className="menu-icon">{item.icon}</span>
      </Link>
    ) : (
      <Link to={item.to} onClick={onItemClick}>
        <span className="menu-icon">{item.icon}</span>
        <span className="menu-label">{labelText}</span>
        {item.badge !== undefined && item.badge > 0 && (
          <Badge count={item.badge} offset={[10, 0]} />
        )}
      </Link>
    );
    
    const menuItemContent = (
      <MenuItemContainer 
        key={item.key} 
        $isActive={active} 
        $collapsed={collapsed}
        $isRTL={isRTL}
      >
        {linkContent}
      </MenuItemContainer>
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

  const renderMenuGroup = (group: MenuGroup): React.ReactNode => {
    return (
      <div key={group.key} className="menu-group">
        <div className={`menu-group-title ${collapsed ? 'collapsed' : ''}`}>
          {group.groupLabel}
        </div>
        <ul className="menu-list">
          {group.children.map(item => renderMenuItem(item))}
        </ul>
      </div>
    );
  };

  return (
    <Container $isRTL={isRTL} $collapsed={collapsed}>
      {items.map((item, index) => {
        if ('type' in item && item.type === 'divider') {
          return <div key={`divider-${index}`} className="menu-divider" />;
        }
        if ('type' in item && item.type === 'group') {
          return renderMenuGroup(item);
        }
        if ('to' in item) {
          return renderMenuItem(item);
        }
        return null;
      })}
    </Container>
  );
}

const Container = styled.div<{ $isRTL: boolean; $collapsed: boolean }>`
  display: flex;
  flex-direction: column;
  height: 100%;
  color: ${props => {
    const theme = props.theme as { colors?: { text?: string }; mode?: string };
    return theme?.colors?.text || (theme?.mode === 'dark' ? '#ffffff' : '#333333');
  }};

  .menu-group {
    margin-bottom: 8px;
  }

  .menu-group-title {
    padding: ${props => props.$collapsed ? '8px 0' : '16px 16px 8px 16px'};
    font-size: 12px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: ${props => {
      const theme = props.theme as { colors?: { textSecondary?: string }; mode?: string };
      return theme?.colors?.textSecondary || (theme?.mode === 'dark' ? '#bfbfbf' : '#666666');
    }};
    display: ${props => props.$collapsed ? 'none' : 'block'};
    margin-bottom: 8px;
  }

  .menu-list {
    list-style: none;
    padding: 0;
    margin: 0;
  }

`;

const MenuItemContainer = styled.li<{ $isActive: boolean; $collapsed: boolean; $isRTL: boolean }>`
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
    const theme = props.theme as { colors?: { primary?: string } };
    return props.$isActive 
      ? (theme?.colors?.primary || '#667eea')
      : 'transparent';
  }};
  color: ${props => {
    const theme = props.theme as { colors?: { text?: string }; mode?: string };
    return props.$isActive 
      ? '#ffffff'
      : (theme?.colors?.text || (theme?.mode === 'dark' ? '#ffffff' : '#333333'));
  }};
  
  ${props => {
    const theme = props.theme as { mode?: string };
    return props.$isActive ? `
      box-shadow: ${theme?.mode === 'dark' 
        ? '0 2px 8px rgba(102, 126, 234, 0.4)' 
        : '0 2px 4px rgba(102, 126, 234, 0.2)'};
      font-weight: 500;
    ` : '';
  }}
  
  &:hover {
    background: ${props => {
      const theme = props.theme as { colors?: { primary?: string }; mode?: string };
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
          const theme = props.theme as { mode?: string };
          return props.$isActive 
            ? '#ffffff' 
            : (theme?.mode === 'dark' ? '#ffffff' : '#333333');
        }} !important;
        stroke: ${props => {
          const theme = props.theme as { mode?: string };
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

  .menu-divider {
    height: 1px;
    background: ${props => {
      const theme = props.theme as { colors?: { border?: string }; mode?: string };
      return theme?.colors?.border || (theme?.mode === 'dark' ? '#434343' : '#e0e0e0');
    }};
    margin: 8px 16px;
  }
`;

