import React, { useState } from 'react';
import { Company, User, Page } from '../../types';
import { styles } from '../../styles/componentStyles';

interface SettingsMenuProps {
    user: User;
    companies: Company[];
    currentCompanyId: string;
    onSwitchCompany: (id: string) => void;
    onLogout: () => void;
    onNavigate: (page: Page) => void;
}

export const SettingsMenu = ({
    user,
    companies,
    currentCompanyId,
    onSwitchCompany,
    onLogout,
    onNavigate
}: SettingsMenuProps) => {
    const [hoveredItem, setHoveredItem] = useState<string | null>(null);

    const getButtonProps = (label: string) => ({
        style: {
            ...styles.settingsMenuItem,
            backgroundColor: hoveredItem === label ? '#f8f9fa' : 'transparent'
        },
        onMouseEnter: () => setHoveredItem(label),
        onMouseLeave: () => setHoveredItem(null)
    });

    return (
        <ul style={styles.settingsDropdown}>
            <li><button {...getButtonProps('User')}><span>User ({user.email})</span></button></li>
            {user.role === 'Admin' && (
                <li><button {...getButtonProps('Company Setting')} onClick={() => onNavigate('settings')}><span>Company Setting</span></button></li>
            )}
            <li><button {...getButtonProps('Style Setting')} onClick={() => onNavigate('styleSettings')}><span>Style Setting</span></button></li>
            
            <li><div style={styles.settingsMenuSeparator}></div></li>
            <li style={styles.settingsMenuSubtitle}>Switch Company</li>
            {companies.map(company => (
                <li key={company.id}>
                    <button {...getButtonProps(company.id)} onClick={() => onSwitchCompany(company.id)}>
                        <span>{company.name}</span>
                        <span style={styles.companyIndicatorIcons}>
                             {currentCompanyId === company.id && <span style={{color: 'var(--primary-color)'}}>✓</span>}
                             {company.isDefault && <span>★</span>}
                        </span>
                    </button>
                </li>
            ))}

            <li><div style={styles.settingsMenuSeparator}></div></li>
            <li><button {...getButtonProps('Log out')} onClick={onLogout}><span>Log out</span></button></li>
        </ul>
    );
};