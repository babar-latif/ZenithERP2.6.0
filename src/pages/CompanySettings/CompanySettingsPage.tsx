import React, { useState } from 'react';
import { Company, GroupSettings, User, CompanyMember } from '../../types';
import { styles } from '../../styles/componentStyles';
import { AiCopilotIcon, PersonIcon, DeleteIcon } from '../../assets/icons';
import { ConfirmationModal } from '../../components/ConfirmationModal';

interface CompanySettingsPageProps {
    user: User;
    groupSettings: GroupSettings;
    setGroupSettings: React.Dispatch<React.SetStateAction<GroupSettings>>;
    companies: Company[];
    setCompanies: React.Dispatch<React.SetStateAction<Company[]>>;
    onToggleCopilot: () => void;
    // New props for member management
    users: User[];
    companyMembers: CompanyMember[];
    onInviteMember: (email: string, role: 'Admin' | 'Member', companyId: string) => void;
    onUpdateMemberRole: (userId: string, companyId: string, role: 'Admin' | 'Member') => void;
    onRemoveMember: (userId: string, companyId: string) => void;
}

type SettingsTab = 'Group' | 'Company' | 'Members';


export const CompanySettingsPage = ({
    user,
    groupSettings,
    setGroupSettings,
    companies,
    setCompanies,
    onToggleCopilot,
    users,
    companyMembers,
    onInviteMember,
    onUpdateMemberRole,
    onRemoveMember,
}: CompanySettingsPageProps) => {
    const [activeTab, setActiveTab] = useState<SettingsTab>('Company');
    const [activeCompanyId, setActiveCompanyId] = useState(companies[0]?.id || '');
    const [showSuccess, setShowSuccess] = useState(false);
    const [removingMemberInfo, setRemovingMemberInfo] = useState<{ userId: string; companyId: string; userEmail: string } | null>(null);
    const [inviteEmail, setInviteEmail] = useState('');
    const [inviteRole, setInviteRole] = useState<'Admin' | 'Member'>('Member');

    const activeCompany = companies.find(c => c.id === activeCompanyId);

    const handleGroupSettingChange = (field: keyof GroupSettings, value: any) => {
        setGroupSettings(prev => ({ ...prev, [field]: value }));
    };

    const handleCompanySettingChange = (id: string, field: keyof Company, value: any) => {
        setCompanies(prev => prev.map(c => c.id === id ? { ...c, [field]: value } : c));
    };

    const handleFileChange = (id: string, field: 'logoUrl' | 'letterheadUrl', file: File | null) => {
        if (file) {
            handleCompanySettingChange(id, field, file.name);
        }
    };
    
    const handleSaveChanges = () => {
        console.log("Saving data:", { groupSettings, companies });
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 3000);
    };

    const handleAddNewCompany = () => {
        const newId = `C${companies.length + 1}`;
        const newCompany: Company = {
            id: newId,
            name: `New Company ${companies.length + 1}`,
            isDefault: false,
            themeColor: '#6c757d',
        };
        setCompanies(prev => [...prev, newCompany]);
        setActiveCompanyId(newId);
    };

    const handleDeleteCompany = (id: string) => {
        if (companies.length <= 1) {
            alert("You cannot delete the last company.");
            return;
        }
        setCompanies(prev => prev.filter(c => c.id !== id));
        setActiveCompanyId(companies[0]?.id || '');
    };

    const handleConfirmRemoveMember = () => {
        if (removingMemberInfo) {
            onRemoveMember(removingMemberInfo.userId, removingMemberInfo.companyId);
            setRemovingMemberInfo(null);
        }
    };


    const renderFileInput = (label: string, value: string | undefined, onChange: (file: File | null) => void) => (
        <div style={styles.settingsFormGroup}>
            <label style={styles.settingsLabel}>{label}</label>
            <div style={styles.fileInputContainer}>
                {value === 'loading' && label.includes('Logo') ? (
                    <div style={styles.settingsLogoSpinner} />
                ) : value && value.startsWith('data:image/') && label.includes('Logo') ? (
                    <img src={value} alt="Company Logo" style={styles.settingsLogoPreview} />
                ) : null}
                <input
                    type="file"
                    id={`${label}-${activeCompanyId}`}
                    style={{ display: 'none' }}
                    onChange={(e) => onChange(e.target.files ? e.target.files[0] : null)}
                    disabled={value === 'loading'}
                />
                <label htmlFor={`${label}-${activeCompanyId}`} style={{...styles.fileInputLabel, ...(value === 'loading' ? { cursor: 'not-allowed', backgroundColor: '#e9ecef' } : {})}}>
                    {value && value !== 'loading' ? 'Change File' : 'Choose File'}
                </label>
                {value && !value.startsWith('data:image/') && value !== 'loading' && (
                     <span style={styles.fileNameDisplay}>{value}</span>
                )}
            </div>
        </div>
    );
    
    const renderMembersTab = () => {
        const companyId = activeCompany?.id;
        if (!companyId) return <p>Please select a company.</p>;
    
        const membersOfCompany = companyMembers
            .filter(m => m.companyId === companyId)
            .map(member => ({
                ...member,
                user: users.find(u => u.id === member.userId)
            }))
            .filter(m => m.user); // Ensure user exists
    
        const handleInviteSubmit = (e: React.FormEvent) => {
            e.preventDefault();
            if (inviteEmail) {
                onInviteMember(inviteEmail, inviteRole, companyId);
                setInviteEmail('');
                setInviteRole('Member');
            }
        };
    
        return (
            <div style={styles.settingsCard}>
                <h2 style={styles.settingsCardTitle}>Invite New Member</h2>
                <form onSubmit={handleInviteSubmit} style={{ ...styles.settingsFormGrid, gridTemplateColumns: '2fr 1fr auto', gap: '1rem', alignItems: 'flex-end', marginBottom: '2rem' }}>
                    <div style={styles.settingsFormGroup}>
                        <label style={styles.settingsLabel}>Email Address</label>
                        <input type="email" style={styles.settingsInput} value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} placeholder="new.member@example.com" required />
                    </div>
                    <div style={styles.settingsFormGroup}>
                        <label style={styles.settingsLabel}>Role</label>
                        <select style={styles.settingsInput} value={inviteRole} onChange={e => setInviteRole(e.target.value as 'Admin' | 'Member')}>
                            <option value="Member">Member</option>
                            <option value="Admin">Admin</option>
                        </select>
                    </div>
                    <button type="submit" style={{ ...styles.settingsPageButton, ...styles.settingsButtonPrimary }}>Invite</button>
                </form>
    
                <h2 style={styles.settingsCardTitle}>Current Members</h2>
                <div style={styles.logTableContainer}>
                    <table style={styles.table}>
                        <thead>
                            <tr style={styles.tableHeaderRow}>
                                <th style={styles.tableHeader}>User</th>
                                <th style={styles.tableHeader}>Role</th>
                                <th style={styles.tableHeader}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {membersOfCompany.map(member => (
                                <tr key={member.userId} style={styles.tableRow}>
                                    <td style={{ ...styles.tableCell, display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                        <div style={{ ...styles.staffKanbanAvatar, ...styles.defaultAvatar }}><PersonIcon size={20} /></div>
                                        <span>{member.user!.email}</span>
                                    </td>
                                    <td style={styles.tableCell}>
                                        <select
                                            style={{ ...styles.settingsInput, width: '150px' }}
                                            value={member.role}
                                            onChange={(e) => onUpdateMemberRole(member.userId, companyId, e.target.value as 'Admin' | 'Member')}
                                            disabled={member.userId === user.id} // Admin can't demote themselves
                                        >
                                            <option value="Member">Member</option>
                                            <option value="Admin">Admin</option>
                                        </select>
                                    </td>
                                    <td style={styles.tableCell}>
                                        <button
                                            style={styles.tableActionButton}
                                            onClick={() => setRemovingMemberInfo({ userId: member.userId, companyId, userEmail: member.user!.email })}
                                            disabled={member.userId === user.id} // Admin can't remove themselves
                                            title="Remove Member"
                                        >
                                            <DeleteIcon />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        );
    };


    const renderContent = () => {
        switch (activeTab) {
            case 'Group':
                return (
                    <div style={styles.settingsCard}>
                        <h2 style={styles.settingsCardTitle}>Group Settings</h2>
                        <div style={styles.settingsFormGrid}>
                            <div style={styles.settingsFormGroup}>
                                <label style={styles.settingsLabel}>Group Warehouse Name</label>
                                <input type="text" style={styles.settingsInput} value={groupSettings.groupWarehouseName} onChange={e => handleGroupSettingChange('groupWarehouseName', e.target.value)} />
                            </div>
                            <div style={styles.settingsFormGroup}>
                                <label style={styles.settingsLabel}>Location (Map)</label>
                                <input type="text" style={styles.settingsInput} value={groupSettings.location} onChange={e => handleGroupSettingChange('location', e.target.value)} />
                            </div>
                            <div style={{...styles.settingsFormGroup, ...styles.settingsCheckboxGroup}}>
                                <input type="checkbox" id="publicLibrary" checked={groupSettings.participateInPublicLibrary} onChange={e => handleGroupSettingChange('participateInPublicLibrary', e.target.checked)} />
                                <label htmlFor="publicLibrary">Participate in Public/Universal Library</label>
                            </div>
                        </div>
                    </div>
                );
            case 'Company':
                 return (
                    <div style={styles.settingsCard}>
                        <div style={styles.settingsCardHeader}>
                            <h2 style={styles.settingsCardTitle}>Company Details</h2>
                            {user.subscription === 'Enterprise' && (
                                <button onClick={handleAddNewCompany} style={{...styles.settingsPageButton, ...styles.settingsButtonPrimary}}>Add New Company</button>
                            )}
                        </div>
    
                        {companies.length > 1 && (
                            <div style={styles.settingsTabs}>
                                {companies.map(c => (
                                    <button
                                        key={c.id}
                                        style={{...styles.settingsTab, ...(c.id === activeCompanyId ? styles.settingsTabActive : {})}}
                                        onClick={() => setActiveCompanyId(c.id)}
                                    >{c.name}</button>
                                ))}
                            </div>
                        )}
    
                        {activeCompany && (
                            <div style={styles.settingsFormGrid}>
                                <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Company Name</label><input type="text" style={styles.settingsInput} value={activeCompany.name} onChange={e => handleCompanySettingChange(activeCompany.id, 'name', e.target.value)} /></div>
                                <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Formation Date</label><input type="date" style={styles.settingsInput} value={activeCompany.formationDate || ''} onChange={e => handleCompanySettingChange(activeCompany.id, 'formationDate', e.target.value)} /></div>
                                <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Financial Year End Date</label><input type="date" style={styles.settingsInput} value={activeCompany.financialYearEndDate || ''} onChange={e => handleCompanySettingChange(activeCompany.id, 'financialYearEndDate', e.target.value)} /></div>
                                <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Contact Person</label><input type="text" style={styles.settingsInput} value={activeCompany.contactPerson || ''} onChange={e => handleCompanySettingChange(activeCompany.id, 'contactPerson', e.target.value)} /></div>
                                <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Contact Email</label><input type="email" style={styles.settingsInput} value={activeCompany.contactEmail || ''} onChange={e => handleCompanySettingChange(activeCompany.id, 'contactEmail', e.target.value)} /></div>
                                <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Contact Number</label><input type="tel" style={styles.settingsInput} value={activeCompany.contactNumber || ''} onChange={e => handleCompanySettingChange(activeCompany.id, 'contactNumber', e.target.value)} /></div>
                                <div style={{...styles.settingsFormGroup, gridColumn: 'span 2'}}><label style={styles.settingsLabel}>Address</label><input type="text" style={styles.settingsInput} value={activeCompany.address || ''} onChange={e => handleCompanySettingChange(activeCompany.id, 'address', e.target.value)} /></div>
                                <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Warehouse</label><input type="text" style={styles.settingsInput} value={activeCompany.warehouse || ''} onChange={e => handleCompanySettingChange(activeCompany.id, 'warehouse', e.target.value)} /></div>
                                <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Theme/Style Color</label><input type="color" style={{...styles.settingsInput, ...styles.settingsColorInput}} value={activeCompany.themeColor || '#000000'} onChange={e => handleCompanySettingChange(activeCompany.id, 'themeColor', e.target.value)} /></div>
                                
                                {renderFileInput('Logo Upload', activeCompany.logoUrl, file => handleFileChange(activeCompany.id, 'logoUrl', file))}
                                {renderFileInput('Letter Head Upload', activeCompany.letterheadUrl, file => handleFileChange(activeCompany.id, 'letterheadUrl', file))}
                            </div>
                        )}
                         <div style={styles.settingsCardFooter}>
                             <button style={{...styles.settingsPageButton, ...styles.settingsButtonOutline}}>Export Data</button>
                             {user.subscription === 'Enterprise' && (
                                 <button onClick={() => handleDeleteCompany(activeCompanyId)} style={{...styles.settingsPageButton, ...styles.settingsButtonDanger}}>Delete Company</button>
                             )}
                         </div>
                    </div>
                );
            case 'Members':
                return renderMembersTab();
            default:
                return null;
        }
    };


    const availableTabs: SettingsTab[] = user.role === 'Admin' ? ['Group', 'Company', 'Members'] : ['Group', 'Company'];
    
    return (
        <div style={styles.settingsPage}>
            <header style={styles.settingsHeader}>
                <div>
                    <h1 style={styles.settingsTitle}>Company Settings</h1>
                    <p style={styles.settingsSubtitle}>Manage group, company, and API service configurations.</p>
                </div>
                <div style={styles.pageHeaderActions}>
                    <button style={styles.copilotHeaderButton} onClick={onToggleCopilot}>
                        <AiCopilotIcon />
                        <span>AI Copilot</span>
                    </button>
                </div>
            </header>

            <div style={{ ...styles.settingsTabs, padding: '0 1.5rem', flexShrink: 0 }}>
                {availableTabs.map(tab => (
                     <button
                        key={tab}
                        style={{...styles.settingsTab, ...(tab === activeTab ? styles.settingsTabActive : {})}}
                        onClick={() => setActiveTab(tab)}
                    >{tab}</button>
                ))}
            </div>

            <div style={styles.settingsContent}>
                {renderContent()}
                <div style={styles.settingsActions}>
                    <button onClick={handleSaveChanges} style={{...styles.settingsPageButton, ...styles.settingsButtonPrimary, padding: '0.75rem 2rem'}}>Save All Changes</button>
                    {showSuccess && <div style={styles.settingsSuccessMessage}>✓ Settings saved successfully!</div>}
                </div>
            </div>

            <ConfirmationModal
                isOpen={!!removingMemberInfo}
                title="Remove Member"
                message={`Are you sure you want to remove ${removingMemberInfo?.userEmail} from this company?`}
                onConfirm={handleConfirmRemoveMember}
                onCancel={() => setRemovingMemberInfo(null)}
            />
        </div>
    );
};