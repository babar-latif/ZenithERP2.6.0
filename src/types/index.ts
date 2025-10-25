// --- AUTH & USER TYPES ---
export interface Credentials {
    email: string;
    password?: string; // Password might not be needed everywhere
}

export interface User {
    id: string;
    email: string;
    role: 'Admin' | 'Member';
    fullName?: string;
    phoneNumber?: string;
    subscription: 'Free' | 'Single' | 'Multi-2' | 'Enterprise';
    companyIds: string[];
}

export interface CompanyMember {
    companyId: string;
    userId: string;
    role: 'Admin' | 'Member';
}


// --- GENERIC APP TYPES ---
export type ViewType = 'list' | 'grid' | 'kanban' | 'gantt';
export type Page = 'dashboard' | 'settings' | 'clients' | 'projects' | 'hr' | 'tasks' | 'styleSettings' | 'reporting' | 'vouchers';

export interface ColumnConfig {
    id: string;
    label: string;
    isVisible: boolean;
    width?: number;
}

export interface Company {
    id: string;
    name: string;
    isDefault: boolean;
    // New fields for settings
    formationDate?: string;
    financialYearEndDate?: string;
    contactPerson?: string;
    contactEmail?: string;
    contactNumber?: string;
    address?: string;
    warehouse?: string;
    themeColor?: string;
    logoUrl?: string; // Will store filename for demo
    letterheadUrl?: string; // Will store filename for demo
}

export interface GroupSettings {
    groupWarehouseName: string;
    participateInPublicLibrary: boolean;
    location: string;
}

// --- SHARED ACTIVITY LOG ---
export interface ActivityLog {
    timestamp: string;
    change: string;
    actor: string; // User email or 'AI (Approved by user@email.com)'
}

export interface UnifiedActivityLog extends ActivityLog {
    module: 'Client' | 'Project' | 'Task' | 'Staff' | 'HR' | 'Voucher';
    recordId: string;
    recordName: string;
}

// --- CLIENT & PROJECT TYPES ---
export interface Client {
    id:string;
    name: string;
    contactPerson: string;
    email: string;
    phone: string;
    address: string;
    status: 'Active' | 'Prospect' | 'Inactive';
    logs?: ActivityLog[];
}

export interface ProjectDocument {
    id: string;
    name: string;
    url: string; // For demo, could be a data URL or a path
}

export interface PaymentMilestone {
    id: string;
    name: string;
    percentage: number; // e.g., 20 for 20%
    intervalDays: number; // Days from project start date
}

export interface Project {
    id: string;
    name: string;
    clientId: string;
    description: string;
    location?: string;
    siteAddress?: string;
    startDate: string;
    duration: number; // Represents working or calendar days based on scheduleCalculation
    durationUnit: 'Days' | 'Months';
    endDate?: string; // This will be calculated
    workingHours?: string; // e.g., "09:00-17:00"
    allowOvertime?: boolean;
    status: 'Planning' | 'In Progress' | 'Completed' | 'On Hold';
    budget: number;
    team: string[]; // Array of StaffMember IDs
    documents?: ProjectDocument[];
    paymentSchedule?: PaymentMilestone[];
    logs?: ActivityLog[];
    nonWorkingDays?: string[]; // Array of 'YYYY-MM-DD' dates
    kanbanProgressIncrement?: 5 | 10 | 25;
    scheduleCalculation?: 'Working Days' | 'Calendar Days';
}

// --- TASK TRACKING ---
export interface TaskWorkLog {
    timestamp: string;
    staffId: string;
    checkInId: string; // Link to the timesheet entry
}

export interface Task {
    id: string;
    name: string;
    description?: string;
    progress: number; // 0-100
    status: 'To Do' | 'In Progress' | 'Done' | 'Blocked' | 'On Hold';
    logs?: ActivityLog[];
    workLogs?: TaskWorkLog[];
    // New detailed fields
    projectId?: string;
    assignedTo?: string[]; // Array of StaffMember IDs
    startDate?: string;
    dueDate?: string;
    duration?: number; // in working days
    wps?: string;
    boq?: string; // Bill of Quantities (S.NO)
    priority?: 'Low' | 'Medium' | 'High' | 'Urgent';
    section?: string; // e.g., Civil, Electric, HVAC
    reminder?: {
        email: boolean;
        whatsapp: boolean;
        sms: boolean;
        inApp: boolean;
    };
    nonWorkingDays?: string[]; // Array of 'YYYY-MM-DD' dates
    dependencies?: string[]; // Array of Task IDs this task depends on
}

// Kanban View Configuration
export interface KanbanView {
    id: string;
    name: string;
    groupBy: 'status' | 'priority' | 'projectId' | 'assignedTo' | 'section';
}

// --- LIBRARY DATA TYPES ---
export type LibraryTab = 'Staff' | 'Assets' | 'Materials';
export type CrudTarget = LibraryTab | 'Clients' | 'Projects' | 'Tasks' | 'Vouchers' | 'Multiple';

export interface StaffMember {
    id: string;
    name: string;
    staffId: string;
    email?: string;
    phone?: string;
    cnic?: string;
    emergencyContact?: string;
    department?: string;
    role: string;
    status: 'Active' | 'Inactive' | 'On Leave';
    profilePictureUrl?: string;
    cnicPictureUrl?: string;
    joinDate?: string;
    wageType: 'Monthly' | 'Hourly' | 'Contract';
    wageRate?: number;
    overtimeRate?: number;
    contractAmount?: number;
    workHistory?: string;
    address?: string;
    projectId?: string;
    bloodGroup?: string;
    gender?: 'Male' | 'Female' | 'Other';
    skills: string[];
    isHubMember?: boolean;
    logs?: ActivityLog[];
};

export interface Asset { id: string; name: string; type: string };
export interface Material { id:string; name: string; stock: number; unit: string; section: string };

export interface LibraryData {
    Staff: StaffMember[];
    Assets: Asset[];
    Materials: Material[];
}

// --- VOUCHER & FINANCIAL TYPES ---
export type VoucherStatus = 'Pending' | 'Approved' | 'Paid' | 'Cancelled';

export interface Voucher {
    id: string;
    projectId: string;
    voucherNumber: string;
    date: string; // YYYY-MM-DD
    payeeName: string;
    amount: number;
    description?: string;
    status: VoucherStatus;
    logs?: ActivityLog[];
}


// --- PAYROLL & TIMESHEET TYPES ---
export interface GeoLocation {
    latitude: number;
    longitude: number;
}

export interface TimesheetEntry {
    id: string;
    staffId: string;
    projectId: string;
    date: string; // YYYY-MM-DD
    checkInTime: string; // ISO 8601 format
    checkInLocation?: GeoLocation;
    checkOutTime?: string; // ISO 8601 format
    checkOutLocation?: GeoLocation;
    checkInMethod?: 'Manual' | 'QR Scan';
    checkOutMethod?: 'Manual' | 'QR Scan';
    logs?: ActivityLog[];
}

export interface Advance {
    id: string;
    staffId: string;
    amount: number;
    date: string; // YYYY-MM-DD
    reason: string;
}

export interface Payslip {
    id: string; // Unique ID for the payslip, e.g., `staffId_projectId_periodEnd`
    staffId: string;
    projectId: string;
    periodStartDate: string;
    periodEndDate: string;
    generatedDate: string;
    // Payroll data snapshot
    totalHours: number;
    overtimeHours: number;
    grossPay: number;
    deductions: number;
    netPay: number;
}

export interface PayrollReport {
    id: string; // e.g., `${projectId}_${periodEndDate}`
    projectName: string;
    periodStartDate: string;
    periodEndDate: string;
    generatedDate: string;
    data: any[]; // The calculated report data
}

export type HRTab = 'Staff Directory' | 'Daily Timesheet' | 'Payroll Reports' | 'My Hub' | 'Staff Ledger';


// --- AI COPILOT TYPES ---
export interface CrudOperation {
    type: 'CREATE' | 'UPDATE' | 'DELETE';
    id?: string;
    data?: any;
    target?: CrudTarget; // Add this for 'Multiple' action type.
}

export interface CrudProposal {
    action: 'CRUD';
    target: CrudTarget;
    operations: CrudOperation[];
}

export interface Message {
    sender: 'user' | 'ai' | 'system';
    text: string;
    filePreview?: {
        url: string;    /* Data URL for rendering */
        type: string;   /* MIME type */
        name: string;   /* Original filename */
    };
    crudProposal?: CrudProposal;
}

// --- QR CODE ---
export type QrCodeEntityType = 'Staff' | 'Project' | 'Task' | 'Attendance';

export interface QrCodeData {
    type: QrCodeEntityType;
    id: string;
    name: string;
    // Additional context
    projectId?: string;
}


// --- STYLE SETTINGS ---
export type DateFormat = 'YYYY-MM-DD' | 'MM/DD/YYYY' | 'DD/MM/YYYY';
export type FontFamily = 'Inter' | 'Roboto' | 'Lato' | 'Open Sans' | 'Montserrat';

export interface StyleSettings {
    dateFormat: DateFormat;
    fontFamily: FontFamily;
}