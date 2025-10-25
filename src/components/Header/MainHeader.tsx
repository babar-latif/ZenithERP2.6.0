import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Company, Page, Task, Project, Client, StaffMember } from '../../types';
import { styles } from '../../styles/componentStyles';
import { SettingsIcon, QrCodeIcon } from '../../assets/icons';
import { SettingsMenu } from './SettingsMenu';
import { useAuth } from '../../context/AuthContext';
import { APP_NAME } from '../../data/config';

interface MainHeaderProps {
    currentCompany?: Company;
    companies: Company[];
    onSwitchCompany: (id: string) => void;
    onNavigate: (page: Page) => void;
    onScanQr: () => void;
    currentPage: Page;
    tasks: Task[];
    projects: Project[];
    clients: Client[];
    staff: StaffMember[];
}

const StatItem = React.memo(({ value, label, color }: { value: number; label: string; color: string }) => (
    <div style={styles.dashboardStat}>
        <div style={{ ...styles.statCircle, background: color }}>
            {value}
        </div>
        <span style={styles.statLabel}>{label}</span>
    </div>
));

const QuickDashboard = React.memo(({ currentPage, tasks, projects, clients, staff }: Omit<MainHeaderProps, 'currentCompany' | 'companies' | 'onSwitchCompany' | 'onNavigate' | 'onScanQr'>) => {
    const stats = useMemo(() => {
        switch (currentPage) {
            case 'tasks':
                const openTasks = tasks.filter(t => t.status !== 'Done').length;
                const inProgressTasks = tasks.filter(t => t.status === 'In Progress').length;
                const now = new Date();
                const nextWeek = new Date();
                nextWeek.setDate(now.getDate() + 7);
                const dueSoonTasks = tasks.filter(t => 
                    t.status !== 'Done' && 
                    t.dueDate && 
                    new Date(t.dueDate) >= now && 
                    new Date(t.dueDate) <= nextWeek
                ).length;
                return [
                    { value: openTasks, label: 'Open Tasks', color: '#007bff' },
                    { value: inProgressTasks, label: 'In Progress', color: '#ffc107' },
                    { value: dueSoonTasks, label: 'Due This Week', color: '#dc3545' },
                ];
            case 'projects':
                const inProgressProjects = projects.filter(p => p.status === 'In Progress').length;
                const planningProjects = projects.filter(p => p.status === 'Planning').length;
                const onHoldProjects = projects.filter(p => p.status === 'On Hold').length;
                 return [
                    { value: inProgressProjects, label: 'In Progress', color: '#007bff' },
                    { value: planningProjects, label: 'Planning', color: '#ffc107' },
                    { value: onHoldProjects, label: 'On Hold', color: '#6c757d' },
                ];
            case 'clients':
                 const activeClients = clients.filter(c => c.status === 'Active').length;
                 const prospectClients = clients.filter(c => c.status === 'Prospect').length;
                 return [
                    { value: activeClients, label: 'Active Clients', color: '#28a745' },
                    { value: prospectClients, label: 'Prospects', color: '#17a2b8' },
                ];
            case 'hr':
                const activeStaff = staff.filter(s => s.status === 'Active').length;
                const onLeaveStaff = staff.filter(s => s.status === 'On Leave').length;
                const hubMembers = staff.filter(s => s.isHubMember).length;
                 return [
                    { value: activeStaff, label: 'Active Staff', color: '#28a745' },
                    { value: onLeaveStaff, label: 'On Leave', color: '#ffc107' },
                    { value: hubMembers, label: 'Hub Members', color: '#911eb4' },
                ];
            default:
                return [];
        }
    }, [currentPage, tasks, projects, clients, staff]);

    if (stats.length === 0) return null;

    return (
        <div style={styles.quickDashboard}>
            {stats.map(stat => <StatItem key={stat.label} {...stat} />)}
        </div>
    );
});


export const MainHeader = ({
    currentCompany,
    companies,
    onSwitchCompany,
    onNavigate,
    onScanQr,
    currentPage,
    tasks,
    projects,
    clients,
    staff,
}: MainHeaderProps) => {
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const settingsRef = useRef<HTMLDivElement>(null);
    const { user, logout } = useAuth();
    
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (settingsRef.current && !settingsRef.current.contains(event.target as Node)) {
                setIsSettingsOpen(false);
            }
        };

        if (isSettingsOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isSettingsOpen]);

    return (
        <header style={styles.mainHeader}>
            <div style={styles.headerLeft}>
                <span>{APP_NAME} | </span>
                <span style={{ color: 'var(--primary-color)' }}>{currentCompany?.name}</span>
            </div>
            <div style={styles.headerCenter}>
                <QuickDashboard 
                    currentPage={currentPage}
                    tasks={tasks}
                    projects={projects}
                    clients={clients}
                    staff={staff}
                />
            </div>
            <div style={styles.headerRight}>
                <button
                    onClick={onScanQr}
                    style={{...styles.controlButton, ...styles.controlButtonPrimary, padding: '0.6rem 1rem'}}
                    title="Scan QR Code"
                >
                    <QrCodeIcon />
                    <span>Scan QR</span>
                </button>
                <div ref={settingsRef} style={styles.settingsContainer}>
                     <button
                        onClick={() => setIsSettingsOpen(p => !p)}
                        style={{...styles.settingsButton, backgroundColor: isSettingsOpen ? 'var(--light-grey)' : 'transparent'}}
                        aria-haspopup="true"
                        aria-expanded={isSettingsOpen}
                        title="Settings"
                    >
                         <SettingsIcon />
                     </button>
                     {isSettingsOpen && user && (
                        <SettingsMenu
                            user={user}
                            companies={companies}
                            currentCompanyId={currentCompany?.id || ''}
                            onSwitchCompany={(id) => {
                                onSwitchCompany(id);
                                setIsSettingsOpen(false); // Close menu on selection
                            }}
                            onLogout={logout}
                            onNavigate={onNavigate}
                        />
                     )}
                </div>
            </div>
        </header>
    );
};