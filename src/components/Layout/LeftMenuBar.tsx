import React, { useState } from 'react';
import { menuItems } from '../../data/config';
import { styles } from '../../styles/componentStyles';
import { Page } from '../../types';

interface LeftMenuBarProps {
    menuState: 'expanded' | 'collapsed';
    onNavigate: (page: Page) => void;
    isHubMember: boolean;
}

export const LeftMenuBar = ({ menuState, onNavigate, isHubMember }: LeftMenuBarProps) => {
    const [activeItem, setActiveItem] = useState(isHubMember ? 'HR' : 'Dashboard');
    const isExpanded = menuState === 'expanded';

    // Filter menu items for hub members
    const visibleMenuItems = isHubMember
        ? menuItems.filter(item => item.name === 'HR')
        : menuItems;

    const handleItemClick = (itemName: string) => {
        setActiveItem(itemName);
        switch (itemName) {
            case 'Dashboard':
                onNavigate('dashboard');
                break;
            case 'Clients':
                onNavigate('clients');
                break;
            case 'Projects':
                onNavigate('projects');
                break;
            case 'HR':
                onNavigate('hr');
                break;
            case 'Tasks':
                onNavigate('tasks');
                break;
            case 'Vouchers':
                onNavigate('vouchers');
                break;
            case 'Reporting':
                onNavigate('reporting');
                break;
            // Handle other navigations here if they exist
        }
    };

    return (
        <nav style={{ ...styles.leftMenuBar, width: isExpanded ? '180px' : '60px' }}>
            <ul style={styles.menuItemList}>
                {visibleMenuItems.map(item => (
                    <li key={item.name} title={isExpanded ? '' : item.name}>
                        <div
                            style={{ ...styles.menuItem, ...(activeItem === item.name ? styles.menuItemActive : {}) }}
                            onClick={() => handleItemClick(item.name)}
                        >
                            <span style={styles.menuItemIcon}>{item.icon}</span>
                            {isExpanded && <span>{item.name}</span>}
                        </div>
                    </li>
                ))}
            </ul>
        </nav>
    );
};