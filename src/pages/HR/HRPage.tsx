import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { StaffMember, ViewType, ColumnConfig, Project, TimesheetEntry, Advance, Payslip, PayrollReport, HRTab, ActivityLog, QrCodeData, Task } from '../../types';
import { styles } from '../../styles/componentStyles';
import { AddStaffForm } from '../../components/Forms/AddStaffForm';
import { useAuth } from '../../context/AuthContext';
import { ConfirmationModal } from '../../components/ConfirmationModal';
import { ActionButtons } from '../../components/ActionButtons';
import { PageControls } from '../../components/PageControls';
import { EditIcon, DeleteIcon, PersonIcon, LocationPinIcon, DollarSignIcon, AiCopilotIcon, CalendarIcon, SearchIcon, FilterIcon, QrCodeIcon, ListIcon, GridIcon } from '../../assets/icons';
import { calculatePayroll } from '../../utils/payrollCalculations';

// Declare jsQR which is loaded from a script tag in index.html
declare const jsQR: any;

interface HRPageProps {
    staff: StaffMember[];
    projects: Project[];
    timesheets: TimesheetEntry[];
    advances: Advance[];
    payslips: Payslip[];
    historicalReports: PayrollReport[];
    tasks: Task[];
    onSave: (staff: StaffMember | Omit<StaffMember, 'id'>, profilePictureFile?: File, cnicPictureFile?: File) => void;
    onDelete: (staffId: string) => void;
    onCheckIn: (staffId: string, projectId: string, method: 'Manual' | 'QR Scan') => void;
    onCheckOut: (staffId: string, projectId: string, method: 'Manual' | 'QR Scan') => void;
    onAddAdvance: (advance: Omit<Advance, 'id'>) => void;
    onSaveTimesheetEntry: (updatedEntry: Partial<TimesheetEntry> & { id: string }, reason: string) => void;
    onFinalizePayroll: (reportData: any[], projectId: string, periodStartDate: string, periodEndDate: string) => void;
    onToggleCopilot: () => void;
    onGenerateQrCode: (data: QrCodeData) => void;
    onScanQr: () => void;
    isHubMember: boolean;
    onKanbanCheckIn: (staffId: string, projectId: string, taskId: string) => void;
}

// A small component to display a live-updating timer
const LiveTimer = ({ startTime }: { startTime: string }) => {
    const calculateDuration = useCallback(() => {
        const start = new Date(startTime).getTime();
        const now = Date.now();
        const diff = Math.max(0, now - start);
        const hours = String(Math.floor(diff / 3600000)).padStart(2, '0');
        const minutes = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
        return `${hours}:${minutes}`;
    }, [startTime]);

    // FIX: Use lazy initialization for useState to ensure the calculation only runs once on mount.
    const [duration, setDuration] = useState(() => calculateDuration());
    const intervalRef = useRef<number | undefined>();

    useEffect(() => {
        const tick = () => {
            setDuration(calculateDuration());
        };

        const stopTimer = () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
                intervalRef.current = undefined;
            }
        };

        const startTimer = () => {
            stopTimer(); // Ensure no multiple timers are running
            intervalRef.current = window.setInterval(tick, 60000);
        };

        const handleVisibilityChange = () => {
            if (document.hidden) {
                stopTimer();
            } else {
                tick(); // Update immediately on return
                startTimer();
            }
        };

        // Initial setup
        if (!document.hidden) {
            startTimer();
        }

        document.addEventListener('visibilitychange', handleVisibilityChange);

        // Cleanup
        return () => {
            stopTimer();
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
    }, [calculateDuration]);

    return <span>{duration}</span>;
};


const initialColumns: ColumnConfig[] = [
    { id: 'avatar', label: 'Avatar', isVisible: true, width: 80 },
    { id: 'name', label: 'Name', isVisible: true, width: 200 },
    { id: 'staffId', label: 'Staff ID', isVisible: true, width: 120 },
    { id: 'email', label: 'Email', isVisible: true, width: 250 },
    { id: 'phone', label: 'Phone', isVisible: true, width: 150 },
    { id: 'role', label: 'Role', isVisible: true, width: 180 },
    { id: 'department', label: 'Department', isVisible: false, width: 150 },
    { id: 'status', label: 'Status', isVisible: true, width: 120 },
    { id: 'joinDate', label: 'Join Date', isVisible: false, width: 150 },
    { id: 'actions', label: 'Actions', isVisible: true, width: 100 },
];

const initialTimesheetColumns: ColumnConfig[] = [
    { id: 'avatar', label: 'Avatar', isVisible: true, width: 80 },
    { id: 'name', label: 'Name', isVisible: true, width: 200 },
    { id: 'role', label: 'Role', isVisible: true, width: 180 },
    { id: 'status', label: 'Status', isVisible: true, width: 150 },
    { id: 'checkInTime', label: 'Check-In', isVisible: true, width: 120 },
    { id: 'checkOutTime', label: 'Check-Out', isVisible: true, width: 120 },
    { id: 'duration', label: 'Duration', isVisible: true, width: 120 },
    { id: 'actions', label: 'Actions', isVisible: true, width: 200 },
];

const initialPayrollColumns: ColumnConfig[] = [
    { id: 'name', label: 'Name', isVisible: true, width: 200 },
    { id: 'totalHours', label: 'Total Hours', isVisible: true, width: 120 },
    { id: 'overtimeHours', label: 'Overtime', isVisible: true, width: 120 },
    { id: 'grossPay', label: 'Gross Pay', isVisible: true, width: 120 },
    { id: 'deductions', label: 'Deductions', isVisible: true, width: 120 },
    { id: 'netPay', label: 'Net Pay', isVisible: true, width: 120 },
];

interface TabSettings {
    viewType: ViewType;
    columns: ColumnConfig[];
    sortOption: string;
    searchTerm: string;
    filters: Record<string, string>;
}

const defaultTabSettings: TabSettings = {
    viewType: 'grid',
    columns: [],
    sortOption: 'Name (A-Z)',
    searchTerm: '',
    filters: {}
};


export const HRPage = React.memo(({ 
    staff, 
    projects,
    timesheets,
    advances,
    payslips,
    historicalReports,
    tasks,
    onSave, 
    onDelete,
    onCheckIn,
    onCheckOut,
    onAddAdvance,
    onSaveTimesheetEntry,
    onFinalizePayroll,
    onToggleCopilot,
    onGenerateQrCode,
    onScanQr,
    isHubMember,
    onKanbanCheckIn,
}: HRPageProps) => {
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState<HRTab>(isHubMember ? 'My Hub' : 'Daily Timesheet');
    const [hubTab, setHubTab] = useState<'Today' | 'Ledger'>('Today');
    
    // State for Staff Directory
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingStaff, setEditingStaff] = useState<StaffMember | undefined>(undefined);
    const [deletingStaffId, setDeletingStaffId] = useState<string | null>(null);
    const [selectedStaffIds, setSelectedStaffIds] = useState<Set<string>>(new Set());
    
    // Unified state for Add Advance Modal, QR Code, etc.
    const [advancingStaff, setAdvancingStaff] = useState<StaffMember | null>(null);
    const [advanceAmount, setAdvanceAmount] = useState('');
    const [advanceReason, setAdvanceReason] = useState('');
    const [editingEntry, setEditingEntry] = useState<TimesheetEntry | null>(null);

    // Kanban state
    const [draggedItem, setDraggedItem] = useState<{ type: 'staff' | 'checkedInEntry', id: string, projectId: string } | null>(null);
    const [dragOverTarget, setDragOverTarget] = useState<{ type: 'task' | 'staffColumn' | 'staffOutColumn', id?: string } | null>(null);


    // Payroll Reports state
    const [reportData, setReportData] = useState<any[]>([]);
    const [openPayrollDropdown, setOpenPayrollDropdown] = useState<'sort' | 'columns' | 'export' | 'date' | 'project' | null>(null);
    const [finalizedPeriods, setFinalizedPeriods] = useState<Set<string>>(new Set());

    const storageKey = `zenith_erp_hr_page_settings_${user!.id}`;

    const [settings, setSettings] = useState<Record<string, TabSettings>>(() => {
        try {
            const stored = localStorage.getItem(storageKey);
            if(stored) return JSON.parse(stored);
        } catch (e) { console.error("Could not load HR page settings", e); }
        return {
            'Staff Directory': { viewType: 'grid', columns: initialColumns, sortOption: 'Name (A-Z)', searchTerm: '', filters: { department: 'All' } },
            'Daily Timesheet': { viewType: 'grid', columns: initialTimesheetColumns, sortOption: 'Name (A-Z)', searchTerm: '', filters: { project: 'All', status: 'All' } },
            'Payroll Reports': { viewType: 'grid', columns: initialPayrollColumns, sortOption: 'Name (A-Z)', searchTerm: '', filters: { project: projects[0]?.id || 'All', startDate: new Date(new Date().setDate(1)).toISOString().split('T')[0], endDate: new Date().toISOString().split('T')[0] } },
            'Staff Ledger': { 
                viewType: 'grid', 
                columns: [], 
                sortOption: 'Date (Newest)', 
                searchTerm: '', 
                filters: { 
                    staffId: staff[0]?.id || 'All', 
                    startDate: new Date(new Date().setFullYear(new Date().getFullYear() - 1)).toISOString().split('T')[0], 
                    endDate: new Date().toISOString().split('T')[0] 
                } 
            },
        };
    });

    useEffect(() => {
        // Ensure the active tab is correct if the user's role changes after initial render.
        if (isHubMember) {
            setActiveTab('My Hub');
        }
    }, [isHubMember]);

    useEffect(() => {
        try {
            localStorage.setItem(storageKey, JSON.stringify(settings));
        } catch (e) { console.error("Could not save HR page settings", e); }
    }, [settings, storageKey]);

    const updateSetting = <K extends keyof TabSettings>(key: K, value: TabSettings[K]) => {
        setSettings(prev => ({
            ...prev,
            [activeTab]: { ...(prev[activeTab] || defaultTabSettings), [key]: value }
        }));
    };
    
    useEffect(() => {
        const finalized = new Set(
            payslips.map(p => `${p.projectId}_${p.periodStartDate}_${p.periodEndDate}`)
        );
        setFinalizedPeriods(finalized);
    }, [payslips]);

    useEffect(() => {
        setSelectedStaffIds(new Set());
    }, [activeTab]);

    const handleAddNew = () => { setEditingStaff(undefined); setIsFormOpen(true); };
    const handleEdit = (member: StaffMember) => { setEditingStaff(member); setIsFormOpen(true); };
    const handleDeleteRequest = (id: string) => { setDeletingStaffId(id); };
    const handleConfirmDelete = () => { if (deletingStaffId) { onDelete(deletingStaffId); setDeletingStaffId(null); } };
    const handleCloseForm = () => { setIsFormOpen(false); setEditingStaff(undefined); };
    
    const handleAddAdvanceSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (advancingStaff && advanceAmount) {
            onAddAdvance({
                staffId: advancingStaff.id,
                amount: parseFloat(advanceAmount),
                date: new Date().toISOString().split('T')[0],
                reason: advanceReason,
            });
            setAdvancingStaff(null);
            setAdvanceAmount('');
            setAdvanceReason('');
        }
    };

    const handleSaveOverride = (entry: TimesheetEntry, newCheckIn: string, newCheckOut: string | undefined, reason: string) => {
        const updatedData: Partial<TimesheetEntry> & { id: string } = { id: entry.id };
        const localCheckIn = new Date(newCheckIn).toISOString();
        const localCheckOut = newCheckOut ? new Date(newCheckOut).toISOString() : undefined;

        if (entry.checkInTime !== localCheckIn) {
            updatedData.checkInTime = localCheckIn;
        }
        if (entry.checkOutTime !== localCheckOut) {
            updatedData.checkOutTime = localCheckOut;
        }
        onSaveTimesheetEntry(updatedData, reason);
        setEditingEntry(null);
    };

    const getStaffStatus = useCallback((staffId: string) => {
        const todayStr = new Date().toISOString().split('T')[0];
        const entry = timesheets.find(t => t.staffId === staffId && t.date === todayStr);
        if (!entry) return { text: 'Checked Out', style: styles.statusCheckedOut, checkedIn: false };
        if (entry.checkOutTime) return { text: 'Checked Out', style: styles.statusCheckedOut, checkedIn: false };
        return { text: 'Checked In', style: styles.statusCheckedIn, checkedIn: true, checkInTime: entry.checkInTime };
    }, [timesheets]);

    // Derived states based on current tab's settings
    const currentSettings = settings[activeTab] || defaultTabSettings;
    const { viewType, columns, searchTerm, sortOption, filters } = currentSettings;
    
    const displayedStaff = useMemo(() => {
        let filtered = [...staff];
        if (filters.department && filters.department !== 'All') {
             filtered = filtered.filter(s => s.department === filters.department || s.status === filters.department);
        }

        if (searchTerm) {
            const lowercasedTerm = searchTerm.toLowerCase();
            filtered = filtered.filter(s => JSON.stringify(s).toLowerCase().includes(lowercasedTerm));
        }

        switch(sortOption) {
            case 'Name (A-Z)': filtered.sort((a, b) => a.name.localeCompare(b.name)); break;
            case 'Name (Z-A)': filtered.sort((a, b) => b.name.localeCompare(a.name)); break;
            case 'Join Date (Newest)': filtered.sort((a, b) => new Date(b.joinDate || 0).getTime() - new Date(a.joinDate || 0).getTime()); break;
            case 'Join Date (Oldest)': filtered.sort((a, b) => new Date(a.joinDate || 0).getTime() - new Date(b.joinDate || 0).getTime()); break;
            case 'Role (A-Z)': filtered.sort((a, b) => a.role.localeCompare(b.role)); break;
            case 'Role (Z-A)': filtered.sort((a, b) => b.role.localeCompare(a.role)); break;
            case 'Department (A-Z)': filtered.sort((a, b) => (a.department || '').localeCompare(b.department || '')); break;
            case 'Department (Z-A)': filtered.sort((a, b) => (b.department || '').localeCompare(a.department || '')); break;
            case 'Status (A-Z)': filtered.sort((a, b) => a.status.localeCompare(b.status)); break;
            case 'Status (Z-A)': filtered.sort((a, b) => b.status.localeCompare(a.status)); break;
        }
        return filtered;
    }, [staff, searchTerm, sortOption, filters]);

    const displayedTimesheetStaff = useMemo(() => {
        let filteredStaff = [...staff];
        if (filters.project && filters.project !== 'All') {
            const project = projects.find(p => p.id === filters.project);
            if (project) filteredStaff = filteredStaff.filter(s => project.team.includes(s.id));
        }
        if (filters.status && filters.status !== 'All') {
            filteredStaff = filteredStaff.filter(s => getStaffStatus(s.id).text === filters.status);
        }
        if (searchTerm) {
            const lowercasedTerm = searchTerm.toLowerCase();
            filteredStaff = filteredStaff.filter(s => s.name.toLowerCase().includes(lowercasedTerm) || s.role.toLowerCase().includes(lowercasedTerm));
        }
        filteredStaff.sort((a, b) => {
            switch (sortOption) {
                case 'Name (Z-A)': return b.name.localeCompare(a.name);
                case 'Status (Checked In First)':
                    const statusA = getStaffStatus(a.id).checkedIn; const statusB = getStaffStatus(b.id).checkedIn;
                    if (statusA === statusB) return a.name.localeCompare(b.name);
                    return statusA ? -1 : 1;
                case 'Name (A-Z)': default: return a.name.localeCompare(b.name);
            }
        });
        return filteredStaff;
    }, [staff, projects, filters, searchTerm, sortOption, getStaffStatus]);

    const displayedReportData = useMemo(() => {
        let filtered = [...reportData];
        if (searchTerm) {
            filtered = filtered.filter(row => row.name.toLowerCase().includes(searchTerm.toLowerCase()));
        }
        switch (sortOption) {
            case 'Name (Z-A)': filtered.sort((a, b) => b.name.localeCompare(a.name)); break;
            case 'Net Pay (High-Low)': filtered.sort((a, b) => b.netPay - a.netPay); break;
            case 'Net Pay (Low-High)': filtered.sort((a, b) => a.netPay - b.netPay); break;
            case 'Name (A-Z)': default: filtered.sort((a, b) => a.name.localeCompare(a.name)); break;
        }
        return filtered;
    }, [reportData, searchTerm, sortOption]);
    
    const unifiedLedgerData = useMemo(() => {
        const ledgerSettings = settings['Staff Ledger'] || defaultTabSettings;
        const { filters: ledgerFilters, searchTerm: ledgerSearchTerm, sortOption: ledgerSortOption } = ledgerSettings;
        const selectedStaffId = isHubMember ? (staff.find(s => s.email === user?.email)?.id || 'All') : (ledgerFilters.staffId || 'All');
    
        if (selectedStaffId === 'All' || !selectedStaffId) {
            return [];
        }
    
        const startDate = new Date(ledgerFilters.startDate);
        const endDate = new Date(ledgerFilters.endDate);
        endDate.setHours(23, 59, 59, 999);
    
        const filteredTimesheets = timesheets.filter(t =>
            t.staffId === selectedStaffId &&
            new Date(t.date) >= startDate &&
            new Date(t.date) <= endDate &&
            (ledgerSearchTerm === '' || (projects.find(p => p.id === t.projectId)?.name || '').toLowerCase().includes(ledgerSearchTerm.toLowerCase()))
        );
    
        const filteredAdvances = advances.filter(a =>
            a.staffId === selectedStaffId &&
            new Date(a.date) >= startDate &&
            new Date(a.date) <= endDate &&
            (ledgerSearchTerm === '' || a.reason.toLowerCase().includes(ledgerSearchTerm.toLowerCase()))
        );
    
        const filteredPayslips = payslips.filter(p =>
            p.staffId === selectedStaffId &&
            new Date(p.periodEndDate) >= startDate &&
            new Date(p.periodStartDate) <= endDate &&
            (ledgerSearchTerm === '' || (projects.find(proj => proj.id === p.projectId)?.name || '').toLowerCase().includes(ledgerSearchTerm.toLowerCase()))
        );
        
        // Map and combine
        const mappedTimesheets = filteredTimesheets.map(t => ({
            ...t,
            type: 'Timesheet' as const,
            sortDate: t.date
        }));
    
        const mappedAdvances = filteredAdvances.map(a => ({
            ...a,
            type: 'Advance' as const,
            sortDate: a.date
        }));
        
        const mappedPayslips = filteredPayslips.map(p => ({
            ...p,
            type: 'Payslip' as const,
            sortDate: p.periodEndDate
        }));
    
        const combined = [...mappedTimesheets, ...mappedAdvances, ...mappedPayslips];
        
        // Sort
        combined.sort((a, b) => {
            const dateA = new Date(a.sortDate).getTime();
            const dateB = new Date(b.sortDate).getTime();
            return ledgerSortOption === 'Date (Oldest)' ? dateA - dateB : dateB - dateA;
        });
    
        return combined;
    }, [settings['Staff Ledger'], timesheets, advances, payslips, projects, isHubMember, user?.email, staff]);


    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
        const displayed = activeTab === 'Daily Timesheet' ? displayedTimesheetStaff : displayedStaff;
        if (e.target.checked) setSelectedStaffIds(new Set(displayed.map(s => s.id)));
        else setSelectedStaffIds(new Set());
    };

    const handleSelectOne = (id: string) => {
        setSelectedStaffIds(prev => {
            const newSet = new Set(prev);
            if (newSet.has(id)) newSet.delete(id);
            else newSet.add(id);
            return newSet;
        });
    };
    
    const handleBulkCheckIn = () => {
        const projectId = filters.project === 'All' ? projects[0]?.id : filters.project;
        if (!projectId) { alert("Please select a project to check-in staff."); return; }
        Array.from(selectedStaffIds).forEach(staffId => onCheckIn(staffId, projectId, 'Manual'));
        setSelectedStaffIds(new Set());
    };
    
    const handleBulkCheckOut = () => {
        const projectId = filters.project === 'All' ? projects[0]?.id : filters.project;
        if (!projectId) { alert("Please select a project to check-out staff."); return; }
        Array.from(selectedStaffIds).forEach(staffId => onCheckOut(staffId, projectId, 'Manual'));
        setSelectedStaffIds(new Set());
    };

    const handlePrintICards = () => {
        console.log("Printing I-Cards for selected staff:", Array.from(selectedStaffIds));
        alert(`Simulating I-Card print for ${selectedStaffIds.size} staff member(s).`);
    };

    const handleExport = (format: string, tab: HRTab) => {
        alert(`Simulating export of ${tab} as ${format.toUpperCase()}`);
    };

    const handleGenerateReport = () => {
        const project = projects.find(p => p.id === filters.project);
        if (!project) { alert("Please select a valid project to generate a report."); return; }
        
        const calculatedData = staff
            .filter(s => project.team.includes(s.id))
            .map(member => ({
                staffId: member.id,
                name: member.name,
                ...calculatePayroll(member, project, timesheets, advances, filters.startDate, filters.endDate)
            }));
        setReportData(calculatedData);
        setOpenPayrollDropdown(null);
    };
    
    const handlePayrollDropdownToggle = (dropdown: 'sort' | 'columns' | 'export' | 'date' | 'project') => {
        setOpenPayrollDropdown(prev => (prev === dropdown ? null : dropdown));
    };

    const handleFinalize = () => {
        onFinalizePayroll(reportData, filters.project, filters.startDate, filters.endDate);
        setFinalizedPeriods(prev => new Set(prev).add(`${filters.project}_${filters.startDate}_${filters.endDate}`));
    };
    
    const handleQrCodeForStaff = (staffMember: StaffMember) => {
        onGenerateQrCode({
            type: 'Staff',
            id: staffMember.id,
            name: staffMember.name
        });
    };

    const renderStaffDirectoryContent = () => {
        const renderTableCell = (member: StaffMember, columnId: string) => {
            switch (columnId) {
                case 'avatar':
                    return member.profilePictureUrl ? (
                        <img src={member.profilePictureUrl} alt={member.name} style={styles.staffListAvatar} />
                    ) : (
                        <div style={{...styles.staffListAvatar, ...styles.defaultAvatar}}><PersonIcon /></div>
                    );
                case 'name':
                    return <span style={{fontWeight: 500}}>{member.name}</span>;
                case 'status':
                    return <span style={{...styles.statusTag, ...styles[`statusTag${member.status.replace(' ', '')}`]}}>{member.status}</span>;
                case 'actions':
                    return (
                        <div style={{display: 'flex', gap: '0.5rem'}}>
                             <button style={styles.tableActionButton} onClick={() => handleQrCodeForStaff(member)}><QrCodeIcon /></button>
                            <button style={styles.tableActionButton} onClick={() => handleEdit(member)}><EditIcon size={12} /></button>
                            <button style={styles.tableActionButton} onClick={() => handleDeleteRequest(member.id)}><DeleteIcon size={12} /></button>
                        </div>
                    );
                default:
                    return member[columnId as keyof StaffMember] as React.ReactNode;
            }
        };

        const renderView = () => {
            if (displayedStaff.length === 0) {
                return <p>No staff members found matching your criteria.</p>;
            }
            const visibleCardColumns = columns.filter(c => c.isVisible && !['avatar', 'name', 'actions'].includes(c.id));
            switch (viewType) {
                case 'grid':
                    return (
                        <div style={styles.staffGrid}>
                            {displayedStaff.map(member => (
                                <div key={member.id} style={styles.staffGridItem} onDoubleClick={() => user?.role === 'Admin' && handleEdit(member)}>
                                    <ActionButtons onEdit={() => handleEdit(member)} onDelete={() => handleDeleteRequest(member.id)} onQrCode={() => handleQrCodeForStaff(member)}/>
                                    {member.profilePictureUrl ? (
                                        <img src={member.profilePictureUrl} alt={member.name} style={styles.staffGridAvatar} />
                                    ) : (
                                        <div style={{...styles.staffGridAvatar, ...styles.defaultAvatar}}><PersonIcon size={40} /></div>
                                    )}
                                    <h3 style={styles.staffGridName}>{member.name}</h3>
                                    {visibleCardColumns.map(col => (
                                        <p key={col.id} style={col.id === 'role' ? styles.staffGridRole : styles.staffGridContact}>
                                            {member[col.id as keyof StaffMember] as string}
                                        </p>
                                    ))}
                                </div>
                            ))}
                        </div>
                    );
                case 'kanban':
                    const groupedByDept = displayedStaff.reduce((acc, member) => {
                        const dept = member.department || 'Uncategorized';
                        if (!acc[dept]) acc[dept] = [];
                        acc[dept].push(member);
                        return acc;
                    }, {} as Record<string, StaffMember[]>);
                    const firstVisibleField = columns.find(c => c.isVisible && !['name', 'avatar', 'actions'].includes(c.id));
                    return (
                        <div style={styles.kanbanBoard}>
                            {Object.entries(groupedByDept).map(([dept, members]) => (
                                <div key={dept} style={styles.kanbanColumn}>
                                    <div style={styles.kanbanColumnHeader}><h3 style={styles.kanbanColumnTitle}>{dept} ({members.length})</h3></div>
                                    <div style={styles.kanbanColumnContent}>
                                        {members.map(member => (
                                            <div key={member.id} style={styles.kanbanCard} onDoubleClick={() => user?.role === 'Admin' && handleEdit(member)}>
                                                <ActionButtons onEdit={() => handleEdit(member)} onDelete={() => handleDeleteRequest(member.id)} onQrCode={() => handleQrCodeForStaff(member)} />
                                                <div style={{display: 'flex', alignItems: 'center', gap: '0.75rem'}}>
                                                    {member.profilePictureUrl ? (
                                                        <img src={member.profilePictureUrl} alt={member.name} style={styles.staffKanbanAvatar} />
                                                    ) : (
                                                        <div style={{...styles.staffKanbanAvatar, ...styles.defaultAvatar}}><PersonIcon size={20} /></div>
                                                    )}
                                                    <div>
                                                        <div style={styles.kanbanCardTitle}>{member.name}</div>
                                                        {firstVisibleField && <div style={styles.kanbanCardSubtitle}>{member[firstVisibleField.id as keyof StaffMember] as string}</div>}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    );
                case 'list':
                default:
                     return (
                        <table style={styles.table}>
                            <thead>
                                <tr style={styles.tableHeaderRow}>
                                    <th style={styles.tableCheckboxCell}><input type="checkbox" onChange={handleSelectAll} checked={selectedStaffIds.size === displayedStaff.length && displayedStaff.length > 0} aria-label="Select all staff" /></th>
                                    {columns.map(col => col.isVisible && <th key={col.id} style={styles.tableHeader}>{col.label}</th>)}
                                </tr>
                            </thead>
                            <tbody>
                                {displayedStaff.map(member => (
                                    <tr key={member.id} style={styles.tableRow}>
                                        <td style={styles.tableCheckboxCell}><input type="checkbox" onChange={() => handleSelectOne(member.id)} checked={selectedStaffIds.has(member.id)} aria-label={`Select ${member.name}`} /></td>
                                        {columns.map(col => col.isVisible && <td key={col.id} style={styles.tableCell}>{renderTableCell(member, col.id)}</td>)}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    );
            }
        };

        return (
            <>
                {selectedStaffIds.size > 0 && (
                    <div style={styles.bulkActionBar}>
                        <p>{selectedStaffIds.size} selected</p>
                        <button style={styles.bulkActionButton} onClick={handlePrintICards}>Print I-Card(s)</button>
                        <button style={{...styles.bulkActionButton, marginLeft: 'auto'}} onClick={() => setSelectedStaffIds(new Set())}>Clear</button>
                    </div>
                )}
                {renderView()}
            </>
        );
    };
    
    const renderDailyTimesheetContent = () => {
        const actionProjectId = filters.project === 'All' ? (projects[0]?.id || '') : filters.project;

        const calculateTotalHours = (checkIn?: string, checkOut?: string) => {
            if (!checkIn || !checkOut) return 'N/A';
            const start = new Date(checkIn).getTime();
            const end = new Date(checkOut).getTime();
            const diff = Math.max(0, end - start);
            const hours = String(Math.floor(diff / 3600000)).padStart(2, '0');
            const minutes = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
            return `${hours}:${minutes}`;
        };

        const renderTimesheetCell = (member: StaffMember, columnId: string) => {
            const status = getStaffStatus(member.id);
            const todayStr = new Date().toISOString().split('T')[0];
            const entry = timesheets.find(t => t.staffId === member.id && t.date === todayStr);
        
            const formatTime = (isoString?: string) => {
                if (!isoString) return '—';
                return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            };
        
            switch (columnId) {
                case 'avatar':
                     return member.profilePictureUrl ? (
                        <img src={member.profilePictureUrl} alt={member.name} style={styles.staffListAvatar} />
                    ) : (
                        <div style={{...styles.staffListAvatar, ...styles.defaultAvatar}}><PersonIcon /></div>
                    );
                case 'name':
                    return <span style={{fontWeight: 500}}>{member.name}</span>;
                case 'role':
                    return member.role;
                case 'status':
                    return (
                        <span style={{...styles.timesheetStatusBadge, ...status.style}}>
                            {status.checkedIn && <div style={styles.liveIndicator}></div>}
                            {status.text}
                        </span>
                    );
                case 'checkInTime':
                    return <div style={{display: 'flex', alignItems: 'center'}}>{formatTime(entry?.checkInTime)} {entry?.checkInLocation && <span style={styles.locationPinIcon} title={`Lat: ${entry.checkInLocation.latitude}, Lon: ${entry.checkInLocation.longitude}`}><LocationPinIcon size={14}/></span>}</div>;
                case 'checkOutTime':
                    return <div style={{display: 'flex', alignItems: 'center'}}>{formatTime(entry?.checkOutTime)} {entry?.checkOutLocation && <span style={styles.locationPinIcon} title={`Lat: ${entry.checkOutLocation.latitude}, Lon: ${entry.checkOutLocation.longitude}`}><LocationPinIcon size={14}/></span>}</div>;
                case 'duration':
                    return status.checkedIn && status.checkInTime ? <LiveTimer startTime={status.checkInTime} /> : calculateTotalHours(entry?.checkInTime, entry?.checkOutTime);
                case 'actions':
                     return (
                        <div style={{display: 'flex', gap: '0.5rem', alignItems: 'center'}}>
                            <button style={{...styles.controlButton, padding: '0.4rem 0.8rem'}} onClick={() => onCheckIn(member.id, actionProjectId, 'Manual')} disabled={status.checkedIn || !actionProjectId}>In</button>
                            <button style={{...styles.controlButton, padding: '0.4rem 0.8rem'}} onClick={() => onCheckOut(member.id, actionProjectId, 'Manual')} disabled={!status.checkedIn || !actionProjectId}>Out</button>
                            <button style={styles.tableActionButton} onClick={() => setAdvancingStaff(member)} title="Add Advance"><DollarSignIcon/></button>
                             {entry && <button style={styles.tableActionButton} onClick={() => setEditingEntry(entry)} title="Manual Override"><EditIcon size={12}/></button>}
                        </div>
                    );
                default:
                    return null;
            }
        };

        const renderTimesheetView = () => {
            if (displayedTimesheetStaff.length === 0) {
                return <p>No staff members found matching your criteria.</p>;
            }

            switch(viewType) {
                case 'grid':
                    return (
                        <div style={styles.staffGrid}>
                            {displayedTimesheetStaff.map(member => {
                                const status = getStaffStatus(member.id);
                                return (
                                    <div key={member.id} style={{...styles.staffGridItem, textAlign: 'left'}}>
                                        <div style={{display: 'flex', alignItems: 'center', gap: '1rem', width: '100%'}}>
                                            {member.profilePictureUrl ? (
                                                <img src={member.profilePictureUrl} alt={member.name} style={{...styles.staffGridAvatar, width: '60px', height: '60px', marginBottom: 0}} />
                                            ) : (
                                                <div style={{...styles.staffGridAvatar, ...styles.defaultAvatar, width: '60px', height: '60px', marginBottom: 0}}><PersonIcon size={32} /></div>
                                            )}
                                            <div>
                                                <h3 style={{...styles.staffGridName, textAlign: 'left'}}>{member.name}</h3>
                                                <p style={{...styles.staffGridRole, textAlign: 'left', marginBottom: 0}}>{member.role}</p>
                                            </div>
                                        </div>
                                        <div style={{width: '100%', borderTop: '1px solid var(--light-grey)', margin: '1rem 0', padding: '1rem 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                                            <span style={{...styles.timesheetStatusBadge, ...status.style}}>
                                                {status.checkedIn && <div style={styles.liveIndicator}></div>}
                                                {status.text}
                                            </span>
                                            <span style={{fontWeight: 'bold', fontSize: '1.1rem'}}>
                                                {status.checkedIn && status.checkInTime ? <LiveTimer startTime={status.checkInTime} /> : '00:00'}
                                            </span>
                                        </div>
                                         {user?.role === 'Admin' && <div style={{display: 'flex', gap: '0.5rem', marginTop: 'auto', width: '100%'}}>
                                            <button style={{...styles.controlButton, flexGrow: 1}} onClick={() => onCheckIn(member.id, actionProjectId, 'Manual')} disabled={status.checkedIn || !actionProjectId}>Check-In</button>
                                            <button style={{...styles.controlButton, flexGrow: 1}} onClick={() => onCheckOut(member.id, actionProjectId, 'Manual')} disabled={!status.checkedIn || !actionProjectId}>Check-Out</button>
                                            <button style={styles.tableActionButton} onClick={() => setAdvancingStaff(member)} title="Add Advance"><DollarSignIcon/></button>
                                        </div>}
                                    </div>
                                );
                            })}
                        </div>
                    );
                case 'kanban':
                    const selectedProjectId = filters.project;
                    if (selectedProjectId === 'All' || !selectedProjectId) {
                        return <div style={{padding: '2rem', textAlign: 'center', backgroundColor: '#f8f9fa', borderRadius: '8px'}}><p>Please select a single project from the filters to use the Kanban view.</p></div>;
                    }
            
                    const todayStr = new Date().toISOString().split('T')[0];
                    const todaysEntries = new Map(timesheets.filter(t => t.date === todayStr && t.projectId === selectedProjectId).map(e => [e.staffId, e]));

                    const staffAvailableToWork = displayedTimesheetStaff.filter(s => !todaysEntries.has(s.id));
                    
                    const checkedInStaff = displayedTimesheetStaff.filter(s => {
                        const entry = todaysEntries.get(s.id);
                        return entry && !entry.checkOutTime;
                    });
                
                    const staffCheckedOutToday = displayedTimesheetStaff.filter(s => {
                        const entry = todaysEntries.get(s.id);
                        return entry && entry.checkOutTime;
                    });
                    
                    const projectTasks = tasks.filter(t => t.projectId === selectedProjectId && t.status !== 'Done');
            
                    // Drag and Drop handlers
                    const handleDragStart = (type: 'staff' | 'checkedInEntry', id: string, projectId: string) => {
                        setDraggedItem({ type, id, projectId });
                    };
            
                    const handleDragEnd = () => {
                        setDraggedItem(null);
                        setDragOverTarget(null);
                    };
            
                    const handleDropOnStaffOutColumn = (e: React.DragEvent<HTMLDivElement>) => {
                        e.preventDefault();
                        if (draggedItem?.type === 'checkedInEntry') {
                            onCheckOut(draggedItem.id, draggedItem.projectId, 'Manual');
                        }
                        handleDragEnd();
                    };
            
                    const handleDropOnTask = (e: React.DragEvent<HTMLDivElement>, taskId: string) => {
                        e.preventDefault();
                        e.stopPropagation();
                        if (draggedItem?.type === 'staff') {
                            onKanbanCheckIn(draggedItem.id, selectedProjectId, taskId);
                        }
                        handleDragEnd();
                    };
            
                    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
                        e.preventDefault();
                    };
            
                    // Card rendering functions
                    const renderStaffCard = (member: StaffMember, isDraggable: boolean) => (
                        <div 
                            key={member.id} 
                            draggable={isDraggable} 
                            onDragStart={(e) => isDraggable && handleDragStart('staff', member.id, selectedProjectId)}
                            onDragEnd={handleDragEnd}
                            style={{ ...styles.kanbanCard, ...(draggedItem?.id === member.id ? styles.kanbanCardDragging : {}), cursor: isDraggable ? 'grab' : 'default' }}
                        >
                            <div style={{display: 'flex', alignItems: 'center', gap: '0.75rem'}}>
                                {member.profilePictureUrl ? ( <img src={member.profilePictureUrl} alt={member.name} style={styles.staffKanbanAvatar} /> ) : ( <div style={{...styles.staffKanbanAvatar, ...styles.defaultAvatar}}><PersonIcon size={20} /></div> )}
                                <div>
                                    <div style={styles.kanbanCardTitle}>{member.name}</div>
                                    <div style={styles.kanbanCardSubtitle}>{member.role}</div>
                                </div>
                            </div>
                        </div>
                    );
            
                    const renderTaskCard = (task: Task) => (
                        <div 
                            key={task.id} 
                            style={{ ...styles.kanbanCard, ...styles.timesheetKanbanTaskCard, ...(dragOverTarget?.type === 'task' && dragOverTarget.id === task.id && draggedItem?.type === 'staff' ? styles.kanbanCardDropTarget : {}) }}
                            onDragOver={(e) => { handleDragOver(e); setDragOverTarget({ type: 'task', id: task.id }); }}
                            onDragLeave={() => setDragOverTarget(null)}
                            onDrop={(e) => handleDropOnTask(e, task.id)}
                        >
                            <div style={styles.kanbanCardTitle}>{task.name}</div>
                            <div style={styles.kanbanCardSubtitle}>Priority: {task.priority || 'Medium'}</div>
                        </div>
                    );
                    
                    const renderCheckedInCard = (member: StaffMember) => {
                        const entry = timesheets.find(t => t.staffId === member.id && t.date === todayStr && !t.checkOutTime);
                        const workingOnTasks = tasks.filter(task => task.workLogs?.some(log => log.checkInId === entry?.id));
            
                        return (
                            <div 
                                key={member.id} 
                                draggable 
                                onDragStart={(e) => handleDragStart('checkedInEntry', member.id, entry?.projectId || selectedProjectId)}
                                onDragEnd={handleDragEnd}
                                style={{ ...styles.kanbanCard, ...styles.kanbanCardCheckedIn, ...(draggedItem?.id === member.id ? styles.kanbanCardDragging : {}) }}
                                title="Drag to 'Staff Out' column to check out"
                            >
                                {renderStaffCard(member, false)}
                                <div style={{marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid var(--light-grey)', fontSize: '0.9rem'}}>
                                    {entry?.checkInTime && <><strong>On Clock: </strong><LiveTimer startTime={entry.checkInTime} /></>}
                                    {workingOnTasks.length > 0 && (
                                        <div style={{marginTop: '0.5rem'}}>
                                            <strong>Working on:</strong>
                                            <ul style={{margin: '0.25rem 0 0 1rem', padding: 0, listStyleType: 'disc'}}>
                                                {workingOnTasks.map(t => <li key={t.id}>{t.name}</li>)}
                                            </ul>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    };
            
                    return (
                        <div style={styles.kanbanBoard}>
                             <div style={styles.kanbanColumn}>
                                <div style={styles.kanbanColumnHeader}><h3 style={styles.kanbanColumnTitle}>Available Staff ({staffAvailableToWork.length})</h3></div>
                                <div style={styles.kanbanColumnContent}>{staffAvailableToWork.map(member => renderStaffCard(member, true))}</div>
                            </div>
            
                            <div style={styles.kanbanColumn}>
                                <div style={styles.kanbanColumnHeader}><h3 style={styles.kanbanColumnTitle}>Open Tasks ({projectTasks.length})</h3></div>
                                <div style={styles.kanbanColumnContent}>{projectTasks.map(renderTaskCard)}</div>
                            </div>
            
                            <div style={styles.kanbanColumn}>
                                <div style={styles.kanbanColumnHeader}><h3 style={styles.kanbanColumnTitle}>Checked-In Staff ({checkedInStaff.length})</h3></div>
                                <div style={styles.kanbanColumnContent}>{checkedInStaff.map(renderCheckedInCard)}</div>
                            </div>

                            <div 
                                style={{...styles.kanbanColumn, ...(dragOverTarget?.type === 'staffOutColumn' && draggedItem?.type === 'checkedInEntry' ? styles.kanbanColumnDragOver : {})}}
                                onDragOver={(e) => { handleDragOver(e); if (draggedItem?.type === 'checkedInEntry') setDragOverTarget({ type: 'staffOutColumn' }); }}
                                onDragLeave={() => setDragOverTarget(null)}
                                onDrop={handleDropOnStaffOutColumn}
                            >
                                <div style={styles.kanbanColumnHeader}><h3 style={styles.kanbanColumnTitle}>Staff Out ({staffCheckedOutToday.length})</h3></div>
                                <div style={styles.kanbanColumnContent}>{staffCheckedOutToday.map(member => renderStaffCard(member, false))}</div>
                            </div>
                        </div>
                    );
                case 'list':
                default:
                    const timesheetVisibleColumns = user?.role === 'Admin' ? columns : columns.filter(c => c.id !== 'actions');
                    return (
                        <table style={styles.table}>
                            <thead>
                                <tr style={styles.tableHeaderRow}>
                                     {user?.role === 'Admin' && <th style={styles.tableCheckboxCell}><input type="checkbox" onChange={handleSelectAll} checked={selectedStaffIds.size === displayedTimesheetStaff.length && displayedTimesheetStaff.length > 0} aria-label="Select all staff" /></th>}
                                    {timesheetVisibleColumns.map(col => col.isVisible && <th key={col.id} style={styles.tableHeader}>{col.label}</th>)}
                                </tr>
                            </thead>
                            <tbody>
                                {displayedTimesheetStaff.map(member => (
                                    <tr key={member.id} style={styles.tableRow}>
                                        {user?.role === 'Admin' && <td style={styles.tableCheckboxCell}><input type="checkbox" onChange={() => handleSelectOne(member.id)} checked={selectedStaffIds.has(member.id)} aria-label={`Select ${member.name}`} /></td>}
                                        {timesheetVisibleColumns.map(col => col.isVisible && (
                                            <td key={col.id} style={styles.tableCell}>
                                                {renderTimesheetCell(member, col.id)}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    );
            }
        };

        return (
            <>
                {user?.role === 'Admin' && selectedStaffIds.size > 0 && (
                    <div style={styles.bulkActionBar}>
                        <p>{selectedStaffIds.size} selected</p>
                        <button style={styles.bulkActionButton} onClick={handleBulkCheckIn}>Bulk Check-In</button>
                        <button style={styles.bulkActionButton} onClick={handleBulkCheckOut}>Bulk Check-Out</button>
                        <button style={{...styles.bulkActionButton, marginLeft: 'auto'}} onClick={() => setSelectedStaffIds(new Set())}>Clear</button>
                    </div>
                )}
                {renderTimesheetView()}
            </>
        );
    };
    
    const renderPayrollReportsContent = () => {
        const isPeriodFinalized = finalizedPeriods.has(`${filters.project}_${filters.startDate}_${filters.endDate}`);
        
        const renderPayrollDropdownContent = () => {
            switch(openPayrollDropdown) {
                case 'project':
                    return (
                         <div style={styles.dropdownMenu}>
                            {projects.map(p => (
                                <button key={p.id} style={styles.dropdownMenuItem} onClick={() => { updateSetting('filters', {...filters, project: p.id }); setOpenPayrollDropdown(null); }}>
                                    {p.name}
                                </button>
                            ))}
                        </div>
                    );
                case 'date':
                    return (
                        <div style={{...styles.dropdownMenu, ...styles.dropdownMenuForm}}>
                            <div style={styles.settingsFormGroup}>
                                <label style={styles.settingsLabel}>Start Date</label>
                                <input type="date" style={styles.settingsInput} value={filters.startDate} onChange={e => updateSetting('filters', {...filters, startDate: e.target.value})} />
                            </div>
                            <div style={styles.settingsFormGroup}>
                                <label style={styles.settingsLabel}>End Date</label>
                                <input type="date" style={styles.settingsInput} value={filters.endDate} onChange={e => updateSetting('filters', {...filters, endDate: e.target.value})} />
                            </div>
                        </div>
                    )
                default: return null;
            }
        };

        return (
            <div style={{display: 'flex', flexDirection: 'column', height: '100%'}}>
                <div style={{...styles.controlsGroup, padding: '0.75rem', backgroundColor: '#f8f9fa', borderRadius: '8px', border: '1px solid var(--light-grey)', marginBottom: '1rem', flexWrap: 'wrap', justifyContent: 'space-between'}}>
                    <div style={styles.controlsGroup}>
                        <div style={{position: 'relative'}}>
                            <button style={styles.controlButton} onClick={() => handlePayrollDropdownToggle('project')}>
                                Project: {projects.find(p => p.id === filters.project)?.name || 'Select Project'}
                            </button>
                            {openPayrollDropdown === 'project' && renderPayrollDropdownContent()}
                        </div>
                        <div style={{position: 'relative'}}>
                             <button style={styles.controlButton} onClick={() => handlePayrollDropdownToggle('date')}>
                                <CalendarIcon />
                                {new Date(filters.startDate).toLocaleDateString()} - {new Date(filters.endDate).toLocaleDateString()}
                            </button>
                            {openPayrollDropdown === 'date' && renderPayrollDropdownContent()}
                        </div>
                        <button style={{...styles.controlButton, ...styles.controlButtonPrimary}} onClick={handleGenerateReport}>Generate Report</button>
                    </div>
                     {reportData.length > 0 && (
                        <div style={styles.controlsGroup}>
                             {isPeriodFinalized ? (
                                <div style={styles.lockedIndicator}>✓ Finalized</div>
                            ) : (
                                <button style={{...styles.controlButton, backgroundColor: '#28a745', color: 'white'}} onClick={handleFinalize}>Finalize Period</button>
                            )}
                        </div>
                    )}
                </div>
                {reportData.length > 0 ? (
                    <div style={styles.logTableContainer}>
                         <table style={styles.table}>
                            <thead>
                                <tr style={styles.tableHeaderRow}>
                                    {initialPayrollColumns.map(col => <th key={col.id} style={styles.tableHeader}>{col.label}</th>)}
                                </tr>
                            </thead>
                            <tbody>
                                {displayedReportData.map(row => (
                                    <tr key={row.staffId} style={styles.tableRow}>
                                        <td style={styles.tableCell}>{row.name}</td>
                                        <td style={styles.tableCell}>{row.totalHours.toFixed(2)}</td>
                                        <td style={styles.tableCell}>{row.overtimeHours.toFixed(2)}</td>
                                        <td style={styles.tableCell}>${row.grossPay.toFixed(2)}</td>
                                        <td style={styles.tableCell}>${row.deductions.toFixed(2)}</td>
                                        <td style={{...styles.tableCell, fontWeight: 'bold'}}>${row.netPay.toFixed(2)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div style={{textAlign: 'center', padding: '2rem', backgroundColor: '#f8f9fa', borderRadius: '8px'}}>
                        <p>Select a project and date range, then click "Generate Report" to view payroll data.</p>
                    </div>
                )}
            </div>
        );
    };

    const renderStaffLedgerContent = () => {
        const formatCurrency = (val: number) => `$${val.toFixed(2)}`;
        
        return (
            <div style={styles.ledgerGrid}>
                {unifiedLedgerData.map((item, index) => (
                    <div key={`${item.type}-${item.id}-${index}`} style={{...styles.ledgerCard, ...(item.type === 'Payslip' ? styles.ledgerCardPayslip : item.type === 'Advance' ? styles.ledgerCardAdvance : styles.ledgerCardTimesheet)}}>
                        <div style={styles.ledgerCardHeader}>
                            <h3 style={styles.ledgerCardTitle}>{item.type}</h3>
                            <span style={styles.ledgerCardDate}>{new Date(item.sortDate).toLocaleDateString()}</span>
                        </div>
                        <div style={styles.ledgerCardBody}>
                            {item.type === 'Payslip' && <>
                                <div style={styles.ledgerCardRow}><span style={styles.ledgerCardLabel}>Project</span> <span style={styles.ledgerCardValue}>{projects.find(p=>p.id === item.projectId)?.name}</span></div>
                                <div style={styles.ledgerCardRow}><span style={styles.ledgerCardLabel}>Net Pay</span> <span style={styles.ledgerCardValue}>{formatCurrency(item.netPay)}</span></div>
                            </>}
                             {item.type === 'Advance' && <>
                                <div style={styles.ledgerCardRow}><span style={styles.ledgerCardLabel}>Reason</span> <span style={styles.ledgerCardValue}>{item.reason}</span></div>
                                <div style={styles.ledgerCardRow}><span style={styles.ledgerCardLabel}>Amount</span> <span style={styles.ledgerCardValue}>{formatCurrency(item.amount)}</span></div>
                            </>}
                            {item.type === 'Timesheet' && <>
                                <div style={styles.ledgerCardRow}><span style={styles.ledgerCardLabel}>Project</span> <span style={styles.ledgerCardValue}>{projects.find(p=>p.id === item.projectId)?.name}</span></div>
                                <div style={styles.ledgerCardRow}><span style={styles.ledgerCardLabel}>Check In</span> <span style={styles.ledgerCardValue}>{new Date(item.checkInTime).toLocaleTimeString()}</span></div>
                                <div style={styles.ledgerCardRow}><span style={styles.ledgerCardLabel}>Check Out</span> <span style={styles.ledgerCardValue}>{item.checkOutTime ? new Date(item.checkOutTime).toLocaleTimeString() : 'N/A'}</span></div>
                            </>}
                        </div>
                    </div>
                ))}
            </div>
        )
    };
    
    const renderMyHubContent = () => {
        const currentUserStaffProfile = staff.find(s => s.email === user?.email);
        if (!currentUserStaffProfile) return <p>Your staff profile is not linked. Please contact an administrator.</p>;
        
        return (
             <div style={styles.hubContainer}>
                <div style={styles.hubCard}>
                     <h2 style={styles.cardTitle}>Your Payslips</h2>
                     {(historicalReports.filter(r => r.data.some((d: any) => d.staffId === currentUserStaffProfile.id))).map(report => {
                         const myData = report.data.find((d: any) => d.staffId === currentUserStaffProfile.id);
                         return (
                            <div key={report.id} style={styles.payslipItem}>
                                <div>
                                    <p style={{fontWeight: 600, margin: 0}}>{report.projectName}</p>
                                    <p style={{fontSize: '0.9rem', color: '#6c757d', margin: 0}}>{new Date(report.periodStartDate).toLocaleDateString()} - {new Date(report.periodEndDate).toLocaleDateString()}</p>
                                </div>
                                <span style={{fontWeight: 'bold', fontSize: '1.2rem'}}>${myData.netPay.toFixed(2)}</span>
                            </div>
                         )
                     })}
                </div>
                 <div style={styles.hubCard}>
                    <h2 style={styles.cardTitle}>Request Advance</h2>
                    <form onSubmit={handleAddAdvanceSubmit} style={{display: 'flex', flexDirection: 'column', gap: '1rem'}}>
                         <div style={styles.settingsFormGroup}>
                            <label style={styles.settingsLabel}>Amount</label>
                            <input type="number" style={styles.settingsInput} value={advanceAmount} onChange={e => setAdvanceAmount(e.target.value)} required />
                        </div>
                         <div style={styles.settingsFormGroup}>
                            <label style={styles.settingsLabel}>Reason</label>
                            <input type="text" style={styles.settingsInput} value={advanceReason} onChange={e => setAdvanceReason(e.target.value)} required />
                        </div>
                        <button type="submit" style={{...styles.settingsPageButton, ...styles.settingsButtonPrimary, alignSelf: 'flex-end'}}>Submit Request</button>
                    </form>
                </div>
                <div style={{...styles.hubCard, gridColumn: 'span 2'}}>
                    <h2 style={styles.cardTitle}>My Ledger</h2>
                    {renderStaffLedgerContent()}
                </div>
            </div>
        );
    };

    const renderContent = () => {
        switch(activeTab) {
            case 'Staff Directory': return renderStaffDirectoryContent();
            case 'Daily Timesheet': return renderDailyTimesheetContent();
            case 'Payroll Reports': return renderPayrollReportsContent();
            case 'Staff Ledger': return renderStaffLedgerContent();
            case 'My Hub': return renderMyHubContent();
            default: return null;
        }
    };
    
    const staffToDelete = staff.find(s => s.id === deletingStaffId);

    const availableTabs: HRTab[] = isHubMember ? ['My Hub', 'Staff Ledger'] : ['Staff Directory', 'Daily Timesheet', 'Payroll Reports', 'Staff Ledger'];

    return (
        <div style={styles.pageContainer}>
            <header style={styles.pageHeader}>
                <div>
                    <h1 style={styles.pageTitle}>Human Resources</h1>
                    <p style={styles.pageSubtitle}>Manage staff, track time, and process payroll.</p>
                </div>
                 <div style={styles.pageHeaderActions}>
                    <button style={styles.copilotHeaderButton} onClick={() => onToggleCopilot()}>
                        <AiCopilotIcon />
                        <span>AI Copilot</span>
                    </button>
                    {user?.role === 'Admin' && !isHubMember && (
                        <button onClick={handleAddNew} style={{...styles.settingsPageButton, ...styles.settingsButtonPrimary}}>
                            + Add New Staff
                        </button>
                    )}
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

            {activeTab !== 'My Hub' && <PageControls
                searchTerm={searchTerm}
                onSearchChange={term => updateSetting('searchTerm', term)}
                sortOptions={activeTab === 'Staff Directory' ? ['Name (A-Z)', 'Name (Z-A)', 'Join Date (Newest)', 'Join Date (Oldest)', 'Role (A-Z)', 'Role (Z-A)', 'Department (A-Z)', 'Department (Z-A)', 'Status (A-Z)', 'Status (Z-A)'] : (activeTab === 'Daily Timesheet' ? ['Name (A-Z)', 'Name (Z-A)', 'Status (Checked In First)'] : [])}
                onSortChange={option => updateSetting('sortOption', option)}
                filterOptions={[]}
                onFilterChange={() => {}}
                onExport={(format) => handleExport(format, activeTab)}
                viewType={viewType}
                setViewType={type => updateSetting('viewType', type)}
                columnsConfig={columns}
                onColumnsConfigChange={newConfig => updateSetting('columns', newConfig)}
                currentPage={'hr'}
            />}

            <div style={styles.pageContent}>
                {renderContent()}
            </div>
            
            {isFormOpen && <AddStaffForm onClose={handleCloseForm} onSave={onSave} initialData={editingStaff} />}
            <ConfirmationModal isOpen={!!deletingStaffId} title="Delete Staff Member" message={`Are you sure you want to delete "${staffToDelete?.name}"?`} onConfirm={handleConfirmDelete} onCancel={() => setDeletingStaffId(null)} />
            {advancingStaff && (
                <div style={styles.modalBackdrop} onClick={() => setAdvancingStaff(null)}>
                     <form style={{...styles.formModal, width: '400px'}} onClick={e => e.stopPropagation()} onSubmit={handleAddAdvanceSubmit}>
                        <div style={styles.formHeader}><h2 style={styles.formTitle}>Add Advance for {advancingStaff.name}</h2></div>
                        <div style={{...styles.formContent, display: 'flex', flexDirection: 'column', gap: '1rem'}}>
                            <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Amount</label><input type="number" style={styles.settingsInput} value={advanceAmount} onChange={e => setAdvanceAmount(e.target.value)} required autoFocus /></div>
                            <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Reason</label><input type="text" style={styles.settingsInput} value={advanceReason} onChange={e => setAdvanceReason(e.target.value)} required /></div>
                        </div>
                        <div style={styles.formFooter}><button type="submit" style={{...styles.settingsPageButton, ...styles.settingsButtonPrimary}}>Submit</button></div>
                    </form>
                </div>
            )}
             {editingEntry && (
                <div style={styles.modalBackdrop} onClick={() => setEditingEntry(null)}>
                     <div style={{...styles.editTimesheetModal, ...styles.formModal, width: '500px'}} onClick={e => e.stopPropagation()}>
                        <h2 style={styles.formTitle}>Manual Override</h2>
                        {/* Add form controls here for editing timesheet */}
                    </div>
                </div>
            )}
        </div>
    );
});
