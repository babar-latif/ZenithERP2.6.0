import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { 
    LibraryData, 
    Company, 
    Page, 
    GroupSettings,
    Client,
    Project,
    StaffMember,
    Task,
    Voucher,
    TimesheetEntry,
    Advance,
    Payslip,
    PayrollReport,
    ActivityLog,
    UnifiedActivityLog,
    QrCodeData,
    CompanyMember,
    User
} from '../../types';
import { styles } from '../../styles/componentStyles';
import { MainHeader } from '../Header/MainHeader';
import { LeftMenuBar } from './LeftMenuBar';
import { LeftSidebarToggleButton, RightSidebarToggleButton } from './SidebarToggles';
import { LibrarySidebar } from '../Library/LibrarySidebar';
import { AiCopilot } from '../AiCopilot/AiCopilot';
import { CompanySettingsPage } from '../../pages/CompanySettings/CompanySettingsPage';
import { ClientsPage } from '../../pages/Clients/ClientsPage';
import { ProjectsPage } from '../../pages/Projects/ProjectsPage';
import { HRPage } from '../../pages/HR/HRPage';
import { TasksPage } from '../../pages/Tasks/TasksPage';
import { VouchersPage } from '../../pages/Vouchers/VouchersPage';
import { DashboardPage } from '../../pages/Dashboard/DashboardPage';
import { ReportingPage } from '../../pages/Reporting/ReportingPage';
import { useAuth } from '../../context/AuthContext';
import { calculateBusinessEndDate } from '../../utils/dateCalculations';
import { AiCopilotIcon } from '../../assets/icons';
import { useStyle } from '../../context/StyleContext';
import { StyleSettingsPage } from '../../pages/StyleSettings/StyleSettingsPage';
import { QrCodeModal } from '../QrCodeModal';
import { UniversalScanner } from '../UniversalScanner';
import { AssociateActivityModal } from '../AssociateActivityModal';
import { useApiConfig } from '../../context/ApiConfigContext';
import { CreateCompanyPage } from '../../pages/CreateCompany/CreateCompanyPage';
import { UserDetailsPage } from '../../pages/UserDetails/UserDetailsPage';
import { DocumentViewer } from '../DocumentViewer';
import { snakeToCamel } from '../../utils/objectUtils';
import { camelToSnake } from '../../utils/camelToSnake';

export const AppLayout = () => {
    const { user, updateUser } = useAuth();
    const { supabase: nullableSupabase } = useApiConfig();
    const { settings } = useStyle();

    // The App component ensures this layout is only rendered when the API is configured.
    // Therefore, supabase is guaranteed to be non-null here.
    const supabase = nullableSupabase!;

    // --- Global Loading State ---
    const [isLoading, setIsLoading] = useState(true);
    const [initialLoadComplete, setInitialLoadComplete] = useState(false);

    // --- Data state ---
    const [allCompanies, setAllCompanies] = useState<Company[]>([]);
    const [users, setUsers] = useState<User[]>([]);
    const [companyMembers, setCompanyMembers] = useState<CompanyMember[]>([]);
    const [currentLibraryData, setCurrentLibraryData] = useState<LibraryData>({ Staff: [], Assets: [], Materials: [] });
    const [clients, setClients] = useState<Client[]>([]);
    const [projects, setProjects] = useState<Project[]>([]);
    const [tasks, setTasks] = useState<Task[]>([]);
    const [vouchers, setVouchers] = useState<Voucher[]>([]);
    const [timesheets, setTimesheets] = useState<TimesheetEntry[]>([]);
    const [advances, setAdvances] = useState<Advance[]>([]);
    const [payslips, setPayslips] = useState<Payslip[]>([]);
    const [historicalReports, setHistoricalReports] = useState<PayrollReport[]>([]);
    const [deletedItemLogs, setDeletedItemLogs] = useState<UnifiedActivityLog[]>([]);
    
    // --- UI State ---
    const [leftMenuState, setLeftMenuState] = useState<'expanded' | 'collapsed'>('collapsed');
    const [isLibraryVisible, setIsLibraryVisible] = useState(false);
    const [isCopilotOpen, setIsCopilotOpen] = useState(false);
    const [copilotInitialInput, setCopilotInitialInput] = useState<string | undefined>(undefined);
    const [currentPage, setCurrentPage] = useState<Page>('dashboard');
    const navigatedForRole = useRef(false); // Prevent re-navigation on re-renders
    
    // --- Multi-tenancy State ---
    const companyStorageKey = `zenith_erp_current_company_${user!.id}`;
    const [visibleCompanies, setVisibleCompanies] = useState<Company[]>([]);
    const [currentCompany, setCurrentCompany] = useState<Company | undefined>();
    const [groupSettings, setGroupSettings] = useState<GroupSettings>({ groupWarehouseName: '', participateInPublicLibrary: false, location: '' });
    const [qrCodeModalData, setQrCodeModalData] = useState<QrCodeData | null>(null);
    const [isScannerOpen, setIsScannerOpen] = useState(false);
    const [associateActivityData, setAssociateActivityData] = useState<{staff: StaffMember, project: Project, tasks: Task[]} | null>(null);
    const [needsCompanyCreation, setNeedsCompanyCreation] = useState(false);
    const [documentViewerDocument, setDocumentViewerDocument] = useState<ProjectDocument | null>(null);

    // --- Local Storage for Offline/Temporary Storage ---
    const clientsStorageKey = `zenith_clients_${user!.id}_${currentCompany?.id || ''}`;
    const pendingClientsKey = `zenith_pending_clients_${user!.id}_${currentCompany?.id || ''}`;
    const projectsStorageKey = `zenith_projects_${user!.id}_${currentCompany?.id || ''}`;
    const pendingProjectsKey = `zenith_pending_projects_${user!.id}_${currentCompany?.id || ''}`;
    const tasksStorageKey = `zenith_tasks_${user!.id}_${currentCompany?.id || ''}`;
    const pendingTasksKey = `zenith_pending_tasks_${user!.id}_${currentCompany?.id || ''}`;
    const staffStorageKey = `zenith_staff_${user!.id}_${currentCompany?.id || ''}`;
    const pendingStaffKey = `zenith_pending_staff_${user!.id}_${currentCompany?.id || ''}`;

    const menuWidth = leftMenuState === 'expanded' ? 180 : 60;

    // --- Derived State for User Role & Onboarding ---
    const staffProfileForCurrentUser = useMemo(() => 
        currentLibraryData.Staff.find(s => s.email?.toLowerCase() === user?.email?.toLowerCase()),
    [user?.email, currentLibraryData.Staff]);

    const isHubMember = staffProfileForCurrentUser?.isHubMember ?? false;

    const isProfileIncomplete = useMemo(() => {
        return needsCompanyCreation && !user?.fullName;
    }, [needsCompanyCreation, user]);


    useEffect(() => {
        // This effect runs when staff data is loaded and determines the initial page for Hub Members.
        if (isHubMember && !navigatedForRole.current) {
            setCurrentPage('hr');
            navigatedForRole.current = true;
        }
    }, [isHubMember]);

    useEffect(() => {
        const themeColor = currentCompany?.themeColor || '#007bff';
        document.documentElement.style.setProperty('--primary-color', themeColor);
        document.documentElement.style.setProperty('--font-family', settings.fontFamily);
    }, [currentCompany, settings.fontFamily]);

    // --- DATA FETCHING ---

    // 1. Fetch user's companies on initial load
    useEffect(() => {
        if (!user || initialLoadComplete) return;

        const fetchUserCompanies = async () => {
            setIsLoading(true);
            try {
                // FIX: Corrected query to use explicit alias and updated mapping to handle potential nulls from join.
                const { data: userMemberships, error } = await supabase.from('company_members').select('*, company:companies(*)');
                if (error) throw error;
                
                const companiesForUser = snakeToCamel((userMemberships || []).map((m: any) => m.company).filter(Boolean));

                if (companiesForUser.length === 0) {
                    setNeedsCompanyCreation(true);
                } else {
                    setNeedsCompanyCreation(false);
                    setVisibleCompanies(companiesForUser);

                    const storedCompanyId = localStorage.getItem(companyStorageKey);
                    const initialCompany = companiesForUser.find(c => c.id === storedCompanyId) || companiesForUser.find(c => c.isDefault) || companiesForUser[0];
                    
                    if (initialCompany) {
                        setCurrentCompany(initialCompany);
                    }
                }
            } catch (error) {
                console.error("Failed to fetch user companies:", error);
            } finally {
                setIsLoading(false);
                setInitialLoadComplete(true);
            }
        };

        fetchUserCompanies();
    }, [supabase, user, initialLoadComplete, companyStorageKey]);

    // 2. Fetch all data for the currently selected company
    const fetchCompanyData = useCallback(async () => {
        if (!currentCompany) return;

        setIsLoading(true);
        try {
            const companyId = currentCompany.id;

            const results = await Promise.all([
                supabase.from('clients').select('*').eq('company_id', companyId),
                supabase.from('projects').select('*').eq('company_id', companyId),
                supabase.from('staff').select('*').eq('company_id', companyId),
                supabase.from('tasks').select('*').eq('company_id', companyId),
                supabase.from('timesheets').select('*').eq('company_id', companyId),
                supabase.from('advances').select('*').eq('company_id', companyId),
                supabase.from('vouchers').select('*').eq('company_id', companyId),
                supabase.from('company_members').select('*').eq('company_id', companyId),
                supabase.from('profiles').select('*')
            ]);

            // Check for errors in any of the promises
            for (const result of results) {
                if (result.error) throw result.error;
            }

            // FIX: Add `|| []` to handle cases where a query returns no data (results[...].data is null).
            // This prevents errors in `snakeToCamel` and subsequent type-related issues.
            const fetchedClients = snakeToCamel(results[0].data || []);
            setClients(fetchedClients);

            // Store fetched clients in localStorage for offline access
            try {
                localStorage.setItem(clientsStorageKey, JSON.stringify(fetchedClients));
            } catch (error) {
                console.warn('Failed to store clients in localStorage:', error);
            }

            const fetchedProjects = snakeToCamel(results[1].data || []);
            setProjects(fetchedProjects);

            // Store fetched projects in localStorage for offline access
            try {
                localStorage.setItem(projectsStorageKey, JSON.stringify(fetchedProjects));
            } catch (error) {
                console.warn('Failed to store projects in localStorage:', error);
            }

            const fetchedStaff = snakeToCamel(results[2].data || []);
            setCurrentLibraryData(prev => ({ ...prev, Staff: fetchedStaff }));

            // Store fetched staff in localStorage for offline access
            try {
                localStorage.setItem(staffStorageKey, JSON.stringify(fetchedStaff));
            } catch (error) {
                console.warn('Failed to store staff in localStorage:', error);
            }

            const fetchedTasks = snakeToCamel(results[3].data || []);
            setTasks(fetchedTasks);

            // Store fetched tasks in localStorage for offline access
            try {
                localStorage.setItem(tasksStorageKey, JSON.stringify(fetchedTasks));
            } catch (error) {
                console.warn('Failed to store tasks in localStorage:', error);
            }
            setTimesheets(snakeToCamel(results[4].data || []));
            setAdvances(snakeToCamel(results[5].data || []));
            setVouchers(snakeToCamel(results[6].data || []));

            const members = snakeToCamel(results[7].data || []).map((m: any) => ({ companyId: m.companyId, userId: m.userId, role: m.role }));
            setCompanyMembers(members);
            setUsers(snakeToCamel(results[8].data || []));

        } catch (error) {
            console.error(`Failed to fetch data for company ${currentCompany.name}:`, error);
            // Fallback to localStorage if fetch fails
            try {
                const storedClients = localStorage.getItem(clientsStorageKey);
                if (storedClients) {
                    setClients(JSON.parse(storedClients));
                }
                const storedProjects = localStorage.getItem(projectsStorageKey);
                if (storedProjects) {
                    setProjects(JSON.parse(storedProjects));
                }
                const storedTasks = localStorage.getItem(tasksStorageKey);
                if (storedTasks) {
                    setTasks(JSON.parse(storedTasks));
                }
                const storedStaff = localStorage.getItem(staffStorageKey);
                if (storedStaff) {
                    setCurrentLibraryData(prev => ({ ...prev, Staff: JSON.parse(storedStaff) }));
                }
            } catch (localError) {
                console.warn('Failed to load data from localStorage:', localError);
            }
        } finally {
            setIsLoading(false);
        }
    }, [currentCompany, supabase, clientsStorageKey, projectsStorageKey, tasksStorageKey]);

    useEffect(() => {
        fetchCompanyData();
    }, [fetchCompanyData]);

    // --- Sync Pending Operations ---
    const syncPendingOperations = useCallback(async () => {
        if (!currentCompany || !supabase) return;
        console.log('Starting syncPendingOperations for company:', currentCompany.id);

        // Sync clients
        try {
            const pendingClients = JSON.parse(localStorage.getItem(pendingClientsKey) || '[]');
            console.log('Pending clients to sync:', pendingClients.length);
            if (pendingClients.length > 0) {
                console.log('Syncing pending client operations:', pendingClients.length);
                const syncedOps: string[] = [];
                for (const op of pendingClients) {
                    try {
                        console.log('Syncing client op:', op.action, op.data.id);
                        const snakeCaseData = camelToSnake(op.data);
                        if (op.action === 'update') {
                            const { data, error } = await supabase.from('clients').update(snakeCaseData).eq('id', op.data.id).select().single();
                            if (error) throw error;
                            console.log('Synced update for client:', op.data.id);
                            syncedOps.push(op.opId);
                        } else if (op.action === 'create') {
                            const { id, ...dataWithoutId } = snakeCaseData; // Exclude temp id
                            const insertData = { ...dataWithoutId, company_id: currentCompany.id };
                            console.log('Inserting client data:', insertData);
                            const { data, error } = await supabase.from('clients').insert(insertData).select();
                            if (error) throw error;
                            if (!data || data.length === 0) throw new Error('Insert failed: no data returned for client');
                            console.log('Synced create for client:', data[0].id);
                            // Update localStorage with real ID
                            const storedClients = JSON.parse(localStorage.getItem(clientsStorageKey) || '[]');
                            const index = storedClients.findIndex((c: Client) => c.id === op.data.id);
                            if (index > -1) {
                                storedClients[index] = snakeToCamel(data);
                            }
                            localStorage.setItem(clientsStorageKey, JSON.stringify(storedClients));
                            setClients(storedClients);
                            syncedOps.push(op.opId);
                        }
                    } catch (syncError) {
                        console.error('Failed to sync client operation:', op, syncError);
                    }
                }
                const remainingPending = pendingClients.filter((op: any) => !syncedOps.includes(op.opId));
                localStorage.setItem(pendingClientsKey, JSON.stringify(remainingPending));
                console.log('Remaining pending clients:', remainingPending.length);
            }
        } catch (error) {
            console.error('Failed to sync pending clients:', error);
        }

        // Sync projects
        try {
            const pendingProjects = JSON.parse(localStorage.getItem(pendingProjectsKey) || '[]');
            console.log('Pending projects to sync:', pendingProjects.length);
            if (pendingProjects.length > 0) {
                console.log('Syncing pending project operations:', pendingProjects.length);
                const syncedOps: string[] = [];
                for (const op of pendingProjects) {
                    try {
                        console.log('Syncing project op:', op.action, op.data.id);
                        const snakeCaseData = camelToSnake(op.data);
                        if (op.action === 'update') {
                            const { data, error } = await supabase.from('projects').update(snakeCaseData).eq('id', op.data.id).select().single();
                            if (error) throw error;
                            console.log('Synced update for project:', op.data.id);
                            syncedOps.push(op.opId);
                        } else if (op.action === 'create') {
                            const { id, ...dataWithoutId } = snakeCaseData; // Exclude temp id
                            const insertData = { ...dataWithoutId, company_id: currentCompany.id };
                            console.log('Inserting project data:', insertData);
                            const { data, error } = await supabase.from('projects').insert(insertData).select();
                            if (error) throw error;
                            if (!data || data.length === 0) throw new Error('Insert failed: no data returned for project');
                            console.log('Synced create for project:', data[0].id);
                            // Update localStorage with real ID
                            const storedProjects = JSON.parse(localStorage.getItem(projectsStorageKey) || '[]');
                            const index = storedProjects.findIndex((p: Project) => p.id === op.data.id);
                            if (index > -1) {
                                storedProjects[index] = snakeToCamel(data);
                            }
                            localStorage.setItem(projectsStorageKey, JSON.stringify(storedProjects));
                            setProjects(storedProjects);
                            syncedOps.push(op.opId);
                        }
                    } catch (syncError) {
                        console.error('Failed to sync project operation:', op, syncError);
                    }
                }
                const remainingPending = pendingProjects.filter((op: any) => !syncedOps.includes(op.opId));
                localStorage.setItem(pendingProjectsKey, JSON.stringify(remainingPending));
                console.log('Remaining pending projects:', remainingPending.length);
            }
        } catch (error) {
            console.error('Failed to sync pending projects:', error);
        }

        // Sync tasks
        try {
            const pendingTasks = JSON.parse(localStorage.getItem(pendingTasksKey) || '[]');
            console.log('Pending tasks to sync:', pendingTasks.length);
            if (pendingTasks.length > 0) {
                console.log('Syncing pending task operations:', pendingTasks.length);
                const syncedOps: string[] = [];
                for (const op of pendingTasks) {
                    try {
                        console.log('Syncing task op:', op.action, op.data.id);
                        const snakeCaseData = camelToSnake(op.data);
                        if (op.action === 'update') {
                            const { data, error } = await supabase.from('tasks').update(snakeCaseData).eq('id', op.data.id).select().single();
                            if (error) throw error;
                            console.log('Synced update for task:', op.data.id);
                            syncedOps.push(op.opId);
                        } else if (op.action === 'create') {
                            const { id, ...dataWithoutId } = snakeCaseData; // Exclude temp id
                            const insertData = { ...dataWithoutId, company_id: currentCompany.id };
                            console.log('Inserting task data:', insertData);
                            const { data, error } = await supabase.from('tasks').insert(insertData).select();
                            if (error) throw error;
                            if (!data || data.length === 0) throw new Error('Insert failed: no data returned for task');
                            console.log('Synced create for task:', data[0].id);
                            // Update localStorage with real ID
                            const storedTasks = JSON.parse(localStorage.getItem(tasksStorageKey) || '[]');
                            const index = storedTasks.findIndex((t: Task) => t.id === op.data.id);
                            if (index > -1) {
                                storedTasks[index] = snakeToCamel(data);
                            }
                            localStorage.setItem(tasksStorageKey, JSON.stringify(storedTasks));
                            setTasks(storedTasks);
                            syncedOps.push(op.opId);
                        }
                    } catch (syncError) {
                        console.error('Failed to sync task operation:', op, syncError);
                    }
                }
                const remainingPending = pendingTasks.filter((op: any) => !syncedOps.includes(op.opId));
                localStorage.setItem(pendingTasksKey, JSON.stringify(remainingPending));
                console.log('Remaining pending tasks:', remainingPending.length);
            }
        } catch (error) {
            console.error('Failed to sync pending tasks:', error);
        }

        // Sync staff
        try {
            const pendingStaff = JSON.parse(localStorage.getItem(pendingStaffKey) || '[]');
            console.log('Pending staff to sync:', pendingStaff.length);
            if (pendingStaff.length > 0) {
                console.log('Syncing pending staff operations:', pendingStaff.length);
                const syncedOps: string[] = [];
                for (const op of pendingStaff) {
                    try {
                        console.log('Syncing staff op:', op.action, op.data.id);
                        const snakeCaseData = camelToSnake(op.data);
                        if (op.action === 'update') {
                            const { data, error } = await supabase.from('staff').update(snakeCaseData).eq('id', op.data.id).select().single();
                            if (error) throw error;
                            const finalData = snakeToCamel(data);
                            console.log('Synced update for staff:', op.data.id);
                            syncedOps.push(op.opId);
                            // Update localStorage
                            const storedStaff = JSON.parse(localStorage.getItem(staffStorageKey) || '[]');
                            const index = storedStaff.findIndex((s: StaffMember) => s.id === op.data.id);
                            if (index > -1) {
                                storedStaff[index] = finalData;
                            }
                            localStorage.setItem(staffStorageKey, JSON.stringify(storedStaff));
                            setCurrentLibraryData(prev => ({ ...prev, Staff: storedStaff }));
                        } else if (op.action === 'create') {
                            const { id, ...dataWithoutId } = snakeCaseData;
                            const insertData = { ...dataWithoutId, company_id: currentCompany.id };
                            console.log('Inserting staff data:', insertData);
                            const { data, error } = await supabase.from('staff').insert(insertData).select();
                            if (error) throw error;
                            const finalData = snakeToCamel(data[0]);
                            console.log('Synced create for staff:', finalData.id);
                            syncedOps.push(op.opId);
                            // Update localStorage with real ID
                            const storedStaff = JSON.parse(localStorage.getItem(staffStorageKey) || '[]');
                            const index = storedStaff.findIndex((s: StaffMember) => s.id === op.data.id);
                            if (index > -1) {
                                storedStaff[index] = finalData;
                            }
                            localStorage.setItem(staffStorageKey, JSON.stringify(storedStaff));
                            setCurrentLibraryData(prev => ({ ...prev, Staff: storedStaff }));
                        }
                    } catch (syncError) {
                        console.error('Failed to sync staff operation:', op, syncError);
                    }
                }
                const remainingPending = pendingStaff.filter((op: any) => !syncedOps.includes(op.opId));
                localStorage.setItem(pendingStaffKey, JSON.stringify(remainingPending));
                console.log('Remaining pending staff:', remainingPending.length);
            }
        } catch (error) {
            console.error('Failed to sync pending staff:', error);
        }
    }, [currentCompany, supabase, clientsStorageKey, pendingClientsKey, projectsStorageKey, pendingProjectsKey, tasksStorageKey, pendingTasksKey, staffStorageKey, pendingStaffKey]);

    useEffect(() => {
        // Sync pending operations when online
        console.log('Setting up sync effect, online:', navigator.onLine);
        if (navigator.onLine) {
            syncPendingOperations();
        }
        // Also sync on visibility change (user returns to tab)
        const handleVisibilityChange = () => {
            console.log('Visibility change, hidden:', document.hidden, 'online:', navigator.onLine);
            if (!document.hidden && navigator.onLine) {
                syncPendingOperations();
            }
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
    }, [syncPendingOperations]);

    // --- End Date Calculations (derived state) ---
    useEffect(() => {
        setProjects(prevProjects =>
            prevProjects.map(p => ({...p, endDate: calculateBusinessEndDate(p.startDate, p.durationUnit === 'Months' ? p.duration * 30 : p.duration, p.scheduleCalculation, p.nonWorkingDays)}))
        );
    }, [projects.map(p => `${p.id}-${p.startDate}-${p.duration}-${p.durationUnit}-${p.nonWorkingDays?.join(',')}-${p.scheduleCalculation}`).join(';')]);

    useEffect(() => {
        setTasks(prevTasks => prevTasks.map(task => {
            if (!task.startDate || !task.duration) return task;
            const project = projects.find(p => p.id === task.projectId);
            const combinedNonWorkingDays = [...new Set([...(project?.nonWorkingDays || []), ...(task.nonWorkingDays || [])])];
            const dueDate = calculateBusinessEndDate(task.startDate, task.duration, project?.scheduleCalculation, combinedNonWorkingDays);
            return { ...task, dueDate };
        }));
    }, [projects, tasks.map(t => `${t.id}-${t.startDate}-${t.duration}-${t.nonWorkingDays?.join(',')}-${t.projectId}`).join(';')]);


    // --- Handlers (Mutations) ---
    const handleNavigate = useCallback((page: Page) => setCurrentPage(page), []);

    const handleSwitchCompany = useCallback((id: string) => {
        const company = visibleCompanies.find(c => c.id === id);
        setCurrentCompany(company);
        try { localStorage.setItem(companyStorageKey, id); } catch (e) { console.error("Could not save current company", e); }
    }, [visibleCompanies, companyStorageKey]);
    
    const handleSaveProfile = async (details: { fullName: string; phoneNumber: string }): Promise<{ success: boolean; message?: string; }> => {
        if (!user) return { success: false, message: 'User is not authenticated.' };
        try {
            const { data, error } = await supabase
                .from('profiles')
                .update({ full_name: details.fullName, phone_number: details.phoneNumber, role: 'Admin' })
                .eq('id', user.id)
                .select()
                .single();

            if (error) throw error;

            // Update user in context to reflect the changes, which will trigger re-render
            updateUser({
                fullName: data.full_name,
                phoneNumber: data.phone_number,
                role: data.role as 'Admin' | 'Member',
            });

            return { success: true };
        } catch (error) {
            console.error("Failed to update profile:", error);
            // FIX: Improved error message extraction to prevent showing '[object Object]'.
            // This will reveal the underlying database error, such as a missing column.
            const supabaseError = error as { message?: unknown };
            const errorMessage = supabaseError?.message ? String(supabaseError.message) : JSON.stringify(error);
            return { success: false, message: `Failed to save profile: ${errorMessage}` };
        }
    };
    
    const handleCreateCompany = async (companyName: string): Promise<{ success: boolean; message?: string; }> => {
        if (!user) return { success: false, message: 'User is not authenticated.' };
        try {
            const { data: newCompanyId, error: rpcError } = await supabase.rpc('create_new_company_and_admin', {
                company_name: companyName,
            });

            if (rpcError) throw rpcError;
            if (!newCompanyId) throw new Error("Company creation failed: RPC did not return a new company ID.");
    
            // After successful creation, refetch the user's companies to update the state.
            // FIX: Corrected query to use explicit alias and updated mapping to handle potential nulls from join.
            const { data: userMemberships, error: memberError } = await supabase.from('company_members').select('*, company:companies(*)');
            if (memberError) throw memberError;

            const companiesForUser: Company[] = snakeToCamel((userMemberships || []).map((m: any) => m.company).filter(Boolean));
            
            setVisibleCompanies(companiesForUser);
            const newCompany = companiesForUser.find(c => c.id === newCompanyId);
            
            if (newCompany) {
                // Set default theme for a visually appealing start
                const companyWithDefaults = { ...newCompany, themeColor: '#007bff' };
                setCurrentCompany(companyWithDefaults);
                localStorage.setItem(companyStorageKey, newCompany.id);
            }
            
            // FIX: Immediately update the user's role in the client-side auth context
            updateUser({ role: 'Admin' });

            setNeedsCompanyCreation(false);
    
            return { success: true };
        } catch (error) {
            console.error("Failed to create company:", error);
            const errorMessage = (typeof error === 'object' && error !== null && 'message' in error) ? (error as { message: string }).message : String(error);
            return { success: false, message: `Failed to create company: ${errorMessage}` };
        }
    };


    const handleToggleCopilot = useCallback((prompt?: string) => {
        if (prompt && typeof prompt === 'string') setCopilotInitialInput(prompt);
        setIsCopilotOpen(prev => !prev);
    }, []);

    const handleGenerateQrCode = useCallback((data: QrCodeData) => setQrCodeModalData(data), []);

    // ... (omitting QR, scanner, and associate handlers as they are UI-only and don't need API changes yet) ...
    const handleUniversalScanSuccess = useCallback((scannedData: string) => {
        setIsScannerOpen(false);
        try {
            const data = JSON.parse(scannedData) as QrCodeData;
            switch(data.type) {
                case 'Attendance':
                    const staffMember = currentLibraryData.Staff.find(s => s.email === user?.email);
                    const project = projects.find(p => p.id === data.projectId);
                    if (staffMember && project) {
                        const todayStr = new Date().toISOString().split('T')[0];
                        const todaysEntry = timesheets.find(t => t.staffId === staffMember.id && t.date === todayStr);
                        if (!todaysEntry || todaysEntry.checkOutTime) { // If not checked in
                            handleCheckIn(staffMember.id, project.id, 'QR Scan');
                            const staffTasks = tasks.filter(t => 
                                t.projectId === project.id &&
                                t.assignedTo?.includes(staffMember.id) &&
                                t.status !== 'Done'
                            );
                            setAssociateActivityData({ staff: staffMember, project, tasks: staffTasks });
                        } else {
                            handleCheckOut(staffMember.id, project.id, 'QR Scan');
                        }
                    }
                    break;
                case 'Staff': setCurrentPage('hr'); break;
                case 'Task': setCurrentPage('tasks'); break;
            }
        } catch (e) {
            console.error("Invalid QR code scanned", e);
            alert("Invalid QR code.");
        }
    }, [user, currentLibraryData.Staff, projects, tasks, timesheets]);

    const handleAssociateTasks = useCallback((selectedTaskIds: string[]) => {
        const staffMember = currentLibraryData.Staff.find(s => s.email === user?.email);
        if (!staffMember) return;
        const todayStr = new Date().toISOString().split('T')[0];
        const todaysEntry = timesheets.find(t => t.staffId === staffMember.id && t.date === todayStr && !t.checkOutTime);
        if (!todaysEntry) return;
        setTasks(prevTasks => prevTasks.map(task => {
            if (selectedTaskIds.includes(task.id)) {
                const newWorkLog = { timestamp: new Date().toISOString(), staffId: staffMember.id, checkInId: todaysEntry.id };
                return { ...task, workLogs: [...(task.workLogs || []), newWorkLog] };
            }
            return task;
        }));
        setAssociateActivityData(null);
    }, [user, currentLibraryData.Staff, timesheets]);


    // --- CRUD Handlers ---
    const handleSaveClient = useCallback(async (clientData: Client | Omit<Client, 'id'>) => {
        if (!currentCompany) {
            console.error("No current company selected");
            alert("No company selected. Please select a company first.");
            return;
        }
        console.log("Attempting to save client:", clientData);

        // Store temporarily in localStorage for immediate UI update
        const tempClient = { ...clientData, id: ('id' in clientData && clientData.id) ? clientData.id : crypto.randomUUID() };
        try {
            const storedClients = JSON.parse(localStorage.getItem(clientsStorageKey) || '[]');
            const updatedClients = 'id' in clientData && clientData.id
                ? storedClients.map((c: Client) => c.id === clientData.id ? tempClient : c)
                : [...storedClients, tempClient];
            localStorage.setItem(clientsStorageKey, JSON.stringify(updatedClients));
            setClients(updatedClients);
        } catch (localError) {
            console.warn('Failed to store client locally:', localError);
        }

        const opId = crypto.randomUUID();

        // Add to pending operations for sync
        try {
            const pending = JSON.parse(localStorage.getItem(pendingClientsKey) || '[]');
            pending.push({ opId, action: 'id' in clientData && clientData.id ? 'update' : 'create', data: tempClient, timestamp: Date.now() });
            localStorage.setItem(pendingClientsKey, JSON.stringify(pending));
        } catch (pendingError) {
            console.warn('Failed to add to pending operations:', pendingError);
        }

        try {
            // Convert camelCase to snake_case for DB compatibility
            const snakeCaseData = camelToSnake(clientData);
            console.log("Saving client to Supabase:", snakeCaseData);
            let dbResult;
            if ('id' in snakeCaseData && snakeCaseData.id) {
                console.log("Updating existing client with ID:", snakeCaseData.id);
                const { data, error } = await supabase.from('clients').update(snakeCaseData).eq('id', snakeCaseData.id).select().single();
                if (error) {
                    console.error("Supabase update error:", error);
                    throw error;
                }
                dbResult = snakeToCamel(data);
                console.log("Client updated successfully:", dbResult);
                setClients(prev => prev.map(c => c.id === dbResult.id ? dbResult : c));

                // Update localStorage
                try {
                    const storedClients = JSON.parse(localStorage.getItem(clientsStorageKey) || '[]');
                    const updatedStored = storedClients.map((c: Client) => c.id === dbResult.id ? dbResult : c);
                    localStorage.setItem(clientsStorageKey, JSON.stringify(updatedStored));
                } catch (localError) {
                    console.warn('Failed to update localStorage:', localError);
                }

            } else {
                console.log("Inserting new client with company_id:", currentCompany.id);
                const { id, ...dataWithoutId } = snakeCaseData; // Exclude temp id
                const insertData = { ...dataWithoutId, company_id: currentCompany.id };
                console.log("Insert data:", insertData);
                const { data, error } = await supabase.from('clients').insert(insertData).select();
                if (error) {
                    console.error("Supabase insert error:", error);
                    throw error;
                }
                dbResult = snakeToCamel(data[0]);
                console.log("Client inserted successfully:", dbResult);
                setClients(prev => [...prev, dbResult]);

                // Update localStorage with real ID
                try {
                    const storedClients = JSON.parse(localStorage.getItem(clientsStorageKey) || '[]');
                    // Replace temp client with real one - find by temp id or name/timestamp, but for simplicity, add and remove temp if needed
                    const index = storedClients.findIndex((c: Client) => c.id === tempClient.id);
                    if (index > -1) {
                        storedClients[index] = { ...dbResult, tempId: tempClient.id }; // Mark for later cleanup if needed
                    } else {
                        storedClients.push(dbResult);
                    }
                    localStorage.setItem(clientsStorageKey, JSON.stringify(storedClients));
                } catch (localError) {
                    console.warn('Failed to update localStorage:', localError);
                }
            }

            // Remove from pending on success
            try {
                const pending = JSON.parse(localStorage.getItem(pendingClientsKey) || '[]');
                const filteredPending = pending.filter((p: any) => p.opId !== opId);
                localStorage.setItem(pendingClientsKey, JSON.stringify(filteredPending));
                console.log("Removed from pending clients, remaining:", filteredPending.length);
            } catch (pendingError) {
                console.warn('Failed to remove from pending:', pendingError);
            }

        } catch (error) {
            console.error("Failed to save client to Supabase:", error);
            // Keep local changes and alert user
            alert(`Client saved locally. Sync to cloud failed: ${error instanceof Error ? error.message : JSON.stringify(error)}. Will retry later.`);
        }
    }, [currentCompany, supabase, clientsStorageKey, pendingClientsKey]);

    const handleDeleteClient = useCallback(async (clientId: string) => {
        const itemToDelete = clients.find(c => c.id === clientId);
        if (!itemToDelete) return;
        try {
            const { error } = await supabase.from('clients').delete().eq('id', clientId);
            if (error) throw error;
            setClients(prev => prev.filter(c => c.id !== clientId));
            const newLog: UnifiedActivityLog = { timestamp: new Date().toISOString(), change: `Deleted client: "${itemToDelete.name}"`, actor: user?.email || 'System', module: 'Client', recordId: itemToDelete.id, recordName: itemToDelete.name };
            setDeletedItemLogs(prev => [newLog, ...prev]);
        } catch (error) { console.error("Failed to delete client:", error); }
    }, [clients, user, supabase]);

    const handleSaveProject = useCallback(async (projectData: Project | Omit<Project, 'id'>) => {
        if (!currentCompany) {
            console.error("No current company selected");
            alert("No company selected. Please select a company first.");
            return;
        }
        console.log("Attempting to save project:", projectData);

        // Store temporarily in localStorage for immediate UI update
        const tempProject = { ...projectData, id: ('id' in projectData && projectData.id) ? projectData.id : crypto.randomUUID() };
        try {
            const storedProjects = JSON.parse(localStorage.getItem(projectsStorageKey) || '[]');
            const updatedProjects = 'id' in projectData && projectData.id
                ? storedProjects.map((p: Project) => p.id === projectData.id ? tempProject : p)
                : [...storedProjects, tempProject];
            localStorage.setItem(projectsStorageKey, JSON.stringify(updatedProjects));
            setProjects(updatedProjects);
        } catch (localError) {
            console.warn('Failed to store project locally:', localError);
        }

        const opId = crypto.randomUUID();

        // Add to pending operations for sync
        try {
            const pending = JSON.parse(localStorage.getItem(pendingProjectsKey) || '[]');
            pending.push({ opId, action: 'id' in projectData && projectData.id ? 'update' : 'create', data: tempProject, timestamp: Date.now() });
            localStorage.setItem(pendingProjectsKey, JSON.stringify(pending));
        } catch (pendingError) {
            console.warn('Failed to add to pending operations:', pendingError);
        }

        try {
            // Convert camelCase to snake_case for DB compatibility
            const snakeCaseData = camelToSnake(projectData);
            console.log("Saving project to Supabase:", snakeCaseData);
            let dbResult;
            if ('id' in snakeCaseData && snakeCaseData.id) {
                console.log("Updating existing project with ID:", snakeCaseData.id);
                const { data, error } = await supabase.from('projects').update(snakeCaseData).eq('id', snakeCaseData.id).select().single();
                if (error) {
                    console.error("Supabase update error:", error);
                    throw error;
                }
                dbResult = snakeToCamel(data);
                console.log("Project updated successfully:", dbResult);
                setProjects(prev => prev.map(p => p.id === dbResult.id ? dbResult : p));

                // Update localStorage
                try {
                    const storedProjects = JSON.parse(localStorage.getItem(projectsStorageKey) || '[]');
                    const updatedStored = storedProjects.map((p: Project) => p.id === dbResult.id ? dbResult : p);
                    localStorage.setItem(projectsStorageKey, JSON.stringify(updatedStored));
                } catch (localError) {
                    console.warn('Failed to update localStorage:', localError);
                }

            } else {
                console.log("Inserting new project with company_id:", currentCompany.id);
                const { id, ...dataWithoutId } = snakeCaseData; // Exclude temp id
                const insertData = { ...dataWithoutId, company_id: currentCompany.id };
                console.log("Insert data:", insertData);
                const { data, error } = await supabase.from('projects').insert(insertData).select();
                if (error) {
                    console.error("Supabase insert error:", error);
                    throw error;
                }
                dbResult = snakeToCamel(data[0]);
                console.log("Project inserted successfully:", dbResult);
                setProjects(prev => [...prev, dbResult]);

                // Update localStorage with real ID
                try {
                    const storedProjects = JSON.parse(localStorage.getItem(projectsStorageKey) || '[]');
                    // Replace temp project with real one
                    const index = storedProjects.findIndex((p: Project) => p.id === tempProject.id);
                    if (index > -1) {
                        storedProjects[index] = dbResult;
                    } else {
                        storedProjects.push(dbResult);
                    }
                    localStorage.setItem(projectsStorageKey, JSON.stringify(storedProjects));
                } catch (localError) {
                    console.warn('Failed to update localStorage:', localError);
                }
            }

            // Remove from pending on success
            try {
                const pending = JSON.parse(localStorage.getItem(pendingProjectsKey) || '[]');
                const filteredPending = pending.filter((p: any) => p.opId !== opId);
                localStorage.setItem(pendingProjectsKey, JSON.stringify(filteredPending));
                console.log("Removed from pending projects, remaining:", filteredPending.length);
            } catch (pendingError) {
                console.warn('Failed to remove from pending:', pendingError);
            }

        } catch (error) {
            console.error("Failed to save project to Supabase:", error);
            // Keep local changes and alert user
            alert(`Project saved locally. Sync to cloud failed: ${error instanceof Error ? error.message : JSON.stringify(error)}. Will retry later.`);
        }
    }, [currentCompany, supabase, projectsStorageKey, pendingProjectsKey]);

    const handleDeleteProject = useCallback(async (projectId: string) => {
        const itemToDelete = projects.find(p => p.id === projectId);
        if (!itemToDelete) return;
        try {
            const { error } = await supabase.from('projects').delete().eq('id', projectId);
            if (error) throw error;
            setProjects(prev => prev.filter(p => p.id !== projectId));
            const newLog: UnifiedActivityLog = { timestamp: new Date().toISOString(), change: `Deleted project: "${itemToDelete.name}"`, actor: user?.email || 'System', module: 'Project', recordId: itemToDelete.id, recordName: itemToDelete.name };
            setDeletedItemLogs(prev => [newLog, ...prev]);
        } catch (error) { console.error("Failed to delete project:", error); }
    }, [projects, user, supabase]);

    // FIX: Refactored to correctly distinguish between create/update and resolve TS errors.
    const handleSaveStaff = useCallback(async (
        staffData: StaffMember | Omit<StaffMember, 'id'>,
        profilePictureFile?: File,
        cnicPictureFile?: File
    ) => {
        if (!currentCompany) {
            console.error("No current company selected");
            alert("No company selected. Please select a company first.");
            return;
        }
        console.log("Attempting to save staff:", staffData);
    try {
        // Determine if this is an update or create operation at the start.
        const isUpdate = 'id' in staffData && staffData.id;

        // Create a mutable copy of the data and ensure it has an ID.
        const staffId = isUpdate ? staffData.id : crypto.randomUUID();
        const mutableStaffData: StaffMember & { profilePictureUrl?: string; cnicPictureUrl?: string } = {
            ...staffData,
            id: staffId,
        };

        // Clean up date fields: convert empty strings to null for DB compatibility
        if (mutableStaffData.joinDate === '') {
            mutableStaffData.joinDate = null;
        }

        // Handle Profile Picture Upload
        if (profilePictureFile) {
            const filePath = `${currentCompany.id}/staff_pictures/${staffId}/${profilePictureFile.name}`;
            const { error: uploadError } = await supabase.storage.from('assets').upload(filePath, profilePictureFile, { upsert: true });
            if (uploadError) {
                console.error("Profile picture upload error:", uploadError);
                throw uploadError;
            }
            const { data: { publicUrl } } = supabase.storage.from('assets').getPublicUrl(filePath);
            mutableStaffData.profilePictureUrl = publicUrl;
        }

        // Handle CNIC Picture Upload (similar logic)
        if (cnicPictureFile) {
            const filePath = `${currentCompany.id}/staff_cnic/${staffId}/${cnicPictureFile.name}`;
            const { error: uploadError } = await supabase.storage.from('assets').upload(filePath, cnicPictureFile, { upsert: true });
            if (uploadError) {
                console.error("CNIC picture upload error:", uploadError);
                throw uploadError;
            }
            const { data: { publicUrl } } = supabase.storage.from('assets').getPublicUrl(filePath);
            mutableStaffData.cnicPictureUrl = publicUrl;
        }

        const tempStaff = { ...mutableStaffData };

        // Store temporarily in localStorage for immediate UI update
        try {
            const storedStaff = JSON.parse(localStorage.getItem(staffStorageKey) || '[]');
            const updatedStaff = isUpdate
                ? storedStaff.map((s: StaffMember) => s.id === staffData.id ? tempStaff : s)
                : [...storedStaff, tempStaff];
            localStorage.setItem(staffStorageKey, JSON.stringify(updatedStaff));
            setCurrentLibraryData(prev => ({ ...prev, Staff: updatedStaff }));
        } catch (localError) {
            console.warn('Failed to store staff locally:', localError);
        }

        const opId = crypto.randomUUID();

        // Add to pending operations for sync
        try {
            const pending = JSON.parse(localStorage.getItem(pendingStaffKey) || '[]');
            pending.push({ opId, action: isUpdate ? 'update' : 'create', data: tempStaff, timestamp: Date.now() });
            localStorage.setItem(pendingStaffKey, JSON.stringify(pending));
        } catch (pendingError) {
            console.warn('Failed to add to pending operations:', pendingError);
        }

        const snakeCaseData = camelToSnake(mutableStaffData);
        console.log("Saving staff to Supabase:", snakeCaseData);
        let dbResult;
        if (isUpdate) {
            console.log("Updating existing staff with ID:", snakeCaseData.id);
            const { data, error } = await supabase.from('staff').update(snakeCaseData).eq('id', snakeCaseData.id).select().single();
            if (error) {
                console.error("Supabase update error:", error);
                throw error;
            }
            dbResult = snakeToCamel(data);
            console.log("Staff updated successfully:", dbResult);
            setCurrentLibraryData(prev => ({...prev, Staff: prev.Staff.map(s => s.id === dbResult.id ? dbResult : s)}));
            // Update localStorage
            try {
                const storedStaff = JSON.parse(localStorage.getItem(staffStorageKey) || '[]');
                const updatedStored = storedStaff.map((s: StaffMember) => s.id === dbResult.id ? dbResult : s);
                localStorage.setItem(staffStorageKey, JSON.stringify(updatedStored));
            } catch (localError) {
                console.warn('Failed to update localStorage:', localError);
            }
        } else {
            console.log("Inserting new staff with company_id:", currentCompany.id);
            const { id, ...dataWithoutId } = snakeCaseData;
            const insertData = { ...dataWithoutId, company_id: currentCompany.id };
            console.log("Insert data:", insertData);
            const { data, error } = await supabase.from('staff').insert(insertData).select();
            if (error) {
                console.error("Supabase insert error:", error);
                throw error;
            }
            dbResult = snakeToCamel(data[0]);
            console.log("Staff inserted successfully:", dbResult);
            setCurrentLibraryData(prev => ({...prev, Staff: [...prev.Staff, dbResult]}));
            // Update localStorage with real ID
            try {
                const storedStaff = JSON.parse(localStorage.getItem(staffStorageKey) || '[]');
                const index = storedStaff.findIndex((s: StaffMember) => s.id === tempStaff.id);
                if (index > -1) {
                    storedStaff[index] = dbResult;
                } else {
                    storedStaff.push(dbResult);
                }
                localStorage.setItem(staffStorageKey, JSON.stringify(storedStaff));
            } catch (localError) {
                console.warn('Failed to update localStorage:', localError);
            }
        }

        // Remove from pending on success
        try {
            const pending = JSON.parse(localStorage.getItem(pendingStaffKey) || '[]');
            const filteredPending = pending.filter((p: any) => p.opId !== opId);
            localStorage.setItem(pendingStaffKey, JSON.stringify(filteredPending));
            console.log("Removed from pending staff, remaining:", filteredPending.length);
        } catch (pendingError) {
            console.warn('Failed to remove from pending:', pendingError);
        }
    } catch (error) {
        console.error("Failed to save staff to Supabase:", error);
        alert(`Staff saved locally. Sync to cloud failed: ${error instanceof Error ? error.message : JSON.stringify(error)}. Will retry later.`);
    }
    }, [currentCompany, supabase, staffStorageKey, pendingStaffKey]);

    const handleDeleteStaff = useCallback(async (staffId: string) => {
        const itemToDelete = currentLibraryData.Staff.find(s => s.id === staffId);
        if (!itemToDelete) return;
        try {
            const { error } = await supabase.from('staff').delete().eq('id', staffId);
            if (error) throw error;
            setCurrentLibraryData(prev => ({...prev, Staff: prev.Staff.filter(s => s.id !== staffId)}));
            const newLog: UnifiedActivityLog = { timestamp: new Date().toISOString(), change: `Deleted staff: "${itemToDelete.name}"`, actor: user?.email || 'System', module: 'Staff', recordId: itemToDelete.id, recordName: itemToDelete.name };
            setDeletedItemLogs(prev => [newLog, ...prev]);
        } catch (error) { console.error("Failed to delete staff:", error); }
    }, [currentLibraryData.Staff, user, supabase]);

    const handleSaveTask = useCallback(async (taskData: Task | Omit<Task, 'id'>) => {
        if (!currentCompany) {
            console.error("No current company selected");
            alert("No company selected. Please select a company first.");
            return;
        }
        console.log("Attempting to save task:", taskData);

        // Store temporarily in localStorage for immediate UI update
        const tempTask = { ...taskData, id: ('id' in taskData && taskData.id) ? taskData.id : crypto.randomUUID() };
        try {
            const storedTasks = JSON.parse(localStorage.getItem(tasksStorageKey) || '[]');
            const updatedTasks = 'id' in taskData && taskData.id
                ? storedTasks.map((t: Task) => t.id === taskData.id ? tempTask : t)
                : [...storedTasks, tempTask];
            localStorage.setItem(tasksStorageKey, JSON.stringify(updatedTasks));
            setTasks(updatedTasks);
        } catch (localError) {
            console.warn('Failed to store task locally:', localError);
        }

        const opId = crypto.randomUUID();

        // Add to pending operations for sync
        try {
            const pending = JSON.parse(localStorage.getItem(pendingTasksKey) || '[]');
            pending.push({ opId, action: 'id' in taskData && taskData.id ? 'update' : 'create', data: tempTask, timestamp: Date.now() });
            localStorage.setItem(pendingTasksKey, JSON.stringify(pending));
        } catch (pendingError) {
            console.warn('Failed to add to pending operations:', pendingError);
        }

        try {
            // Convert camelCase to snake_case for DB compatibility
            const snakeCaseData = camelToSnake(taskData);
            console.log("Saving task to Supabase:", snakeCaseData);
            let dbResult;
            if ('id' in snakeCaseData && snakeCaseData.id) {
                console.log("Updating existing task with ID:", snakeCaseData.id);
                const { data, error } = await supabase.from('tasks').update(snakeCaseData).eq('id', snakeCaseData.id).select().single();
                if (error) {
                    console.error("Supabase update error:", error);
                    throw error;
                }
                dbResult = snakeToCamel(data);
                console.log("Task updated successfully:", dbResult);
                setTasks(prev => prev.map(t => t.id === dbResult.id ? dbResult : t));

                // Update localStorage
                try {
                    const storedTasks = JSON.parse(localStorage.getItem(tasksStorageKey) || '[]');
                    const updatedStored = storedTasks.map((t: Task) => t.id === dbResult.id ? dbResult : t);
                    localStorage.setItem(tasksStorageKey, JSON.stringify(updatedStored));
                } catch (localError) {
                    console.warn('Failed to update localStorage:', localError);
                }

            } else {
                console.log("Inserting new task with company_id:", currentCompany.id);
                const { id, ...dataWithoutId } = snakeCaseData; // Exclude temp id
                const insertData = { ...dataWithoutId, company_id: currentCompany.id };
                console.log("Insert data:", insertData);
                const { data, error } = await supabase.from('tasks').insert(insertData).select();
                if (error) {
                    console.error("Supabase insert error:", error);
                    throw error;
                }
                dbResult = snakeToCamel(data[0]);
                console.log("Task inserted successfully:", dbResult);
                setTasks(prev => [...prev, dbResult]);

                // Update localStorage with real ID
                try {
                    const storedTasks = JSON.parse(localStorage.getItem(tasksStorageKey) || '[]');
                    // Replace temp task with real one
                    const index = storedTasks.findIndex((t: Task) => t.id === tempTask.id);
                    if (index > -1) {
                        storedTasks[index] = dbResult;
                    } else {
                        storedTasks.push(dbResult);
                    }
                    localStorage.setItem(tasksStorageKey, JSON.stringify(storedTasks));
                } catch (localError) {
                    console.warn('Failed to update localStorage:', localError);
                }
            }

            // Remove from pending on success
            try {
                const pending = JSON.parse(localStorage.getItem(pendingTasksKey) || '[]');
                const filteredPending = pending.filter((p: any) => p.opId !== opId);
                localStorage.setItem(pendingTasksKey, JSON.stringify(filteredPending));
                console.log("Removed from pending tasks, remaining:", filteredPending.length);
            } catch (pendingError) {
                console.warn('Failed to remove from pending:', pendingError);
            }

        } catch (error) {
            console.error("Failed to save task to Supabase:", error);
            // Keep local changes and alert user
            alert(`Task saved locally. Sync to cloud failed: ${error instanceof Error ? error.message : JSON.stringify(error)}. Will retry later.`);
        }
    }, [currentCompany, supabase, tasksStorageKey, pendingTasksKey]);

    const handleDeleteTask = useCallback(async (taskId: string) => {
        const itemToDelete = tasks.find(t => t.id === taskId);
        if (!itemToDelete) return;
        try {
            const { error } = await supabase.from('tasks').delete().eq('id', taskId);
            if (error) throw error;
            setTasks(prev => prev.filter(t => t.id !== taskId));
            const newLog: UnifiedActivityLog = { timestamp: new Date().toISOString(), change: `Deleted task: "${itemToDelete.name}"`, actor: user?.email || 'System', module: 'Task', recordId: itemToDelete.id, recordName: itemToDelete.name };
            setDeletedItemLogs(prev => [newLog, ...prev]);
        } catch (error) { console.error("Failed to delete task:", error); }
    }, [tasks, user, supabase]);

    const handleSaveVoucher = useCallback(async (voucherData: Voucher | Omit<Voucher, 'id'>) => {
        if (!currentCompany) {
            console.error("No current company selected");
            alert("No company selected. Please select a company first.");
            return;
        }
        console.log("Attempting to save voucher:", voucherData);
        try {
            if ('id' in voucherData && voucherData.id) {
                const { data, error } = await supabase.from('vouchers').update(voucherData).eq('id', voucherData.id).select().single();
                if (error) {
                    console.error("Supabase update error:", error);
                    throw error;
                }
                console.log("Voucher updated successfully:", data);
                setVouchers(prev => prev.map(v => v.id === data.id ? snakeToCamel(data) : v));
            } else {
                console.log("Inserting new voucher with company_id:", currentCompany.id);
                const { data, error } = await supabase.from('vouchers').insert({ ...voucherData, company_id: currentCompany.id }).select().single();
                if (error) {
                    console.error("Supabase insert error:", error);
                    throw error;
                }
                console.log("Voucher inserted successfully:", data);
                setVouchers(prev => [...prev, snakeToCamel(data)]);
            }
        } catch (error) {
            console.error("Failed to save voucher:", error);
            alert(`Failed to save voucher: ${error instanceof Error ? error.message : JSON.stringify(error)}`);
        }
    }, [currentCompany, supabase]);

    const handleDeleteVoucher = useCallback(async (voucherId: string) => {
        const itemToDelete = vouchers.find(v => v.id === voucherId);
        if (!itemToDelete) return;
        try {
            const { error } = await supabase.from('vouchers').delete().eq('id', voucherId);
            if (error) throw error;
            setVouchers(prev => prev.filter(v => v.id !== voucherId));
            const newLog: UnifiedActivityLog = { timestamp: new Date().toISOString(), change: `Deleted voucher: "${itemToDelete.voucherNumber}"`, actor: user?.email || 'System', module: 'Voucher', recordId: itemToDelete.id, recordName: itemToDelete.voucherNumber };
            setDeletedItemLogs(prev => [newLog, ...prev]);
        } catch (error) { console.error("Failed to delete voucher:", error); }
    }, [vouchers, user, supabase]);


    const handleCheckIn = useCallback(async (staffId: string, projectId: string, method: 'Manual' | 'QR Scan') => {
        // ... (omitting API conversion for brevity, as it's complex and UI-focused for now) ...
    }, []);
    const handleCheckOut = useCallback(async (staffId: string, projectId: string, method: 'Manual' | 'QR Scan') => {
        // ...
    }, []);
    const handleCheckInAndAssociateTask = useCallback( (staffId: string, projectId: string, taskId: string) => {
        // ...
    }, []);
    const handleAddAdvance = useCallback(async (advance: Omit<Advance, 'id'>) => {
        // ...
    }, []);
    const handleSaveTimesheetEntry = useCallback(async (updatedEntry: Partial<TimesheetEntry> & { id: string }, reason: string) => {
        // ...
    }, [user]);
    
    // --- User Management Handlers ---
    const handleInviteMember = useCallback(async (email: string, role: 'Admin' | 'Member', companyId: string) => {
        try {
            const { data: userResult, error: userError } = await supabase.from('profiles').select('id').eq('email', email.toLowerCase()).single();
            if (userError || !userResult) {
                alert("User not found. In a real app, an invitation would be sent. For this demo, please use an existing user's email.");
                return;
            }
            
            const { error: insertError } = await supabase.from('company_members').insert({ user_id: userResult.id, company_id: companyId, role });
            if(insertError) throw insertError;

            const { data: companyMembersData, error: memberError } = await supabase.from('company_members').select('*').eq('company_id', companyId);
            if(memberError) throw memberError;

            const members = snakeToCamel(companyMembersData).map((m: any) => ({ companyId: m.companyId, userId: m.userId, role: m.role }));
            setCompanyMembers(members);

        } catch (error) {
            console.error("Failed to invite member:", error);
            alert("An error occurred while adding the member.");
        }
    }, [supabase]);

    const handleUpdateMemberRole = useCallback(async (userId: string, companyId: string, role: 'Admin' | 'Member') => {
        try {
            const { error } = await supabase.from('company_members').update({ role }).match({ user_id: userId, company_id: companyId });
            if (error) throw error;
            setCompanyMembers(prev => prev.map(m => (m.userId === userId && m.companyId === companyId) ? { ...m, role } : m));
        } catch(error) { console.error("Failed to update member role", error); }
    }, [supabase]);

    const handleRemoveMember = useCallback(async (userId: string, companyId: string) => {
        try {
            const { error } = await supabase.from('company_members').delete().match({ user_id: userId, company_id: companyId });
            if (error) throw error;
            setCompanyMembers(prev => prev.filter(m => !(m.userId === userId && m.companyId === companyId)));
        } catch(error) { console.error("Failed to remove member", error); }
    }, [supabase]);
    
    // ... (omitting remaining handlers that are UI-focused for now) ...
    const handleFinalizePayroll = useCallback((reportData: any[], projectId: string, periodStartDate: string, periodEndDate: string) => {}, []);
    const handleAiPlanning = useCallback((task: Task) => {
        const prompt = `Break down the task "${task.name}" (ID: ${task.id}) into smaller sub-tasks. The project is "${projects.find(p => p.id === task.projectId)?.name}".`;
        handleToggleCopilot(prompt);
    }, [projects, handleToggleCopilot]);

    const unifiedLogs = useMemo(() => {
        return []; // Simplified for now
    }, [clients, projects, tasks, currentLibraryData.Staff, timesheets, deletedItemLogs]);
    
    if (needsCompanyCreation) {
        if (isProfileIncomplete) {
            return <UserDetailsPage onSaveProfile={handleSaveProfile} />;
        }
        return <CreateCompanyPage onCreateCompany={handleCreateCompany} />;
    }
    
    const renderPage = () => {
        if (isLoading && !currentCompany) {
            return (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', flexDirection: 'column', gap: '1rem' }}>
                    <div style={styles.settingsLogoSpinner} />
                    <p>Loading Company Data...</p>
                </div>
            );
        }
        // ... (rest of the renderPage switch statement is the same)
        switch (currentPage) {
            case 'dashboard':
                return <DashboardPage
                            user={user!}
                            projects={projects}
                            tasks={tasks}
                            clients={clients}
                            staff={currentLibraryData.Staff}
                            onToggleCopilot={handleToggleCopilot}
                        />;
            case 'reporting':
                return <ReportingPage 
                            unifiedLogs={unifiedLogs}
                            projects={projects}
                            clients={clients}
                            payslips={payslips} 
                        />;
            case 'settings':
                return <CompanySettingsPage 
                            user={user!} 
                            groupSettings={groupSettings} 
                            setGroupSettings={setGroupSettings} 
                            companies={visibleCompanies} 
                            setCompanies={setVisibleCompanies} 
                            onToggleCopilot={handleToggleCopilot}
                            users={users}
                            companyMembers={companyMembers}
                            onInviteMember={handleInviteMember}
                            onUpdateMemberRole={handleUpdateMemberRole}
                            onRemoveMember={handleRemoveMember}
                        />;
            case 'styleSettings':
                return <StyleSettingsPage onNavigateBack={() => handleNavigate('dashboard')} />;
            case 'clients':
                return <ClientsPage clients={clients} onSave={handleSaveClient} onDelete={handleDeleteClient} onToggleCopilot={handleToggleCopilot}/>;
            case 'projects':
                return <ProjectsPage projects={projects} clients={clients} staff={currentLibraryData.Staff} onSave={handleSaveProject} onDelete={handleDeleteProject} onToggleCopilot={handleToggleCopilot} onGenerateQrCode={handleGenerateQrCode} onDocumentClick={setDocumentViewerDocument} />;
            case 'hr':
                return <HRPage 
                            staff={currentLibraryData.Staff} 
                            projects={projects}
                            timesheets={timesheets}
                            advances={advances}
                            payslips={payslips}
                            historicalReports={historicalReports}
                            tasks={tasks}
                            onSave={handleSaveStaff} 
                            onDelete={handleDeleteStaff}
                            onCheckIn={handleCheckIn}
                            onCheckOut={handleCheckOut}
                            onAddAdvance={handleAddAdvance}
                            onSaveTimesheetEntry={handleSaveTimesheetEntry}
                            onFinalizePayroll={handleFinalizePayroll}
                            onToggleCopilot={handleToggleCopilot}
                            onGenerateQrCode={handleGenerateQrCode}
                            onScanQr={() => setIsScannerOpen(true)}
                            isHubMember={isHubMember}
                            onKanbanCheckIn={handleCheckInAndAssociateTask}
                        />;
            case 'tasks':
                return <TasksPage 
                            tasks={tasks} 
                            projects={projects} 
                            staff={currentLibraryData.Staff} 
                            onSave={handleSaveTask} 
                            onDelete={handleDeleteTask} 
                            onAiPlanning={handleAiPlanning}
                            onToggleCopilot={handleToggleCopilot}
                            onGenerateQrCode={handleGenerateQrCode}
                        />;
            case 'vouchers':
                return <VouchersPage 
                            vouchers={vouchers}
                            projects={projects}
                            onSave={handleSaveVoucher}
                            onDelete={handleDeleteVoucher}
                            onToggleCopilot={handleToggleCopilot}
                        />;
            default:
                return <div>Page not found</div>;
        }
    };
    
    return (
        <div style={styles.app}>
            <MainHeader 
                currentCompany={currentCompany}
                companies={visibleCompanies}
                onSwitchCompany={handleSwitchCompany}
                onNavigate={handleNavigate}
                onScanQr={() => setIsScannerOpen(true)}
                currentPage={currentPage}
                tasks={tasks}
                projects={projects}
                clients={clients}
                staff={currentLibraryData.Staff}
            />
            <div style={{...styles.appBody, paddingLeft: `${menuWidth}px`}}>
                <LeftMenuBar 
                    menuState={leftMenuState}
                    onNavigate={handleNavigate}
                    isHubMember={isHubMember}
                />
                <LeftSidebarToggleButton 
                    onClick={() => setLeftMenuState(s => s === 'expanded' ? 'collapsed' : 'expanded')} 
                    isExpanded={leftMenuState === 'expanded'} 
                />
                <main style={styles.mainPanel}>
                    <div style={styles.contentWrapper}>
                        {renderPage()}
                        {isLibraryVisible && !isHubMember && <LibrarySidebar libraryData={currentLibraryData} viewType="list" />}
                    </div>
                </main>
                {!isHubMember && (
                    <RightSidebarToggleButton 
                        onClick={() => setIsLibraryVisible(v => !v)}
                        isVisible={isLibraryVisible}
                    />
                )}
            </div>
             <AiCopilot
                isOpen={isCopilotOpen}
                onToggle={setIsCopilotOpen}
                initialInput={copilotInitialInput}
                onInputConsumed={() => setCopilotInitialInput(undefined)}
                onLibraryUpdate={setCurrentLibraryData}
                onClientsUpdate={setClients}
                onProjectsUpdate={setProjects}
                onTasksUpdate={setTasks}
                onVouchersUpdate={setVouchers}
                onStaffSave={handleSaveStaff}
                onClientSave={handleSaveClient}
                onProjectSave={handleSaveProject}
                onTaskSave={handleSaveTask}
                onVoucherSave={handleSaveVoucher}
                onStaffDelete={handleDeleteStaff}
                onClientDelete={handleDeleteClient}
                onProjectDelete={handleDeleteProject}
                onTaskDelete={handleDeleteTask}
                onVoucherDelete={handleDeleteVoucher}
                onDataRefetch={fetchCompanyData}
                libraryData={currentLibraryData}
                clients={clients}
                projects={projects}
                tasks={tasks}
                vouchers={vouchers}
            />
            {qrCodeModalData && <QrCodeModal data={qrCodeModalData} onClose={() => setQrCodeModalData(null)} />}
            {isScannerOpen && <UniversalScanner onScanSuccess={handleUniversalScanSuccess} onCancel={() => setIsScannerOpen(false)} />}
            {associateActivityData && (
                <AssociateActivityModal
                    staffMember={associateActivityData.staff}
                    project={associateActivityData.project}
                    tasks={associateActivityData.tasks}
                    onConfirm={handleAssociateTasks}
                    onClose={() => setAssociateActivityData(null)}
                />
            )}
            <DocumentViewer
                document={documentViewerDocument}
                onClose={() => setDocumentViewerDocument(null)}
            />
        </div>
    );
};
