import { LibraryData, Company, User, GroupSettings, Client, Project, StaffMember, TimesheetEntry, Advance, Payslip, CompanyMember } from '../types';

// --- UUID MAPPINGS ---
// Staff
const staff_s001_uuid = 'b1c2d3e4-f5g6-4h7i-8j9k-0l1m2n3o4p5q';
const staff_s002_uuid = 'c1d2e3f4-g5h6-4i7j-8k9l-0m1n2o3p4q5r';
const staff_s003_uuid = 'd1e2f3g4-h5i6-4j7k-8l9m-0n1o2p3q4r5s';
const staff_s004_uuid = 'e1f2g3h4-i5j6-4k7l-8m9n-0o1p2q3r4s5t';
const staff_s005_uuid = 'f1g2h3i4-j5k6-4l7m-8n9o-0p1q2r3s4t5u';
const staff_s006_uuid = 'g1h2i3j4-k5l6-4m7n-8o9p-0q1r2s3t4u5v';

// Clients
const client_cl01_uuid = 'a1b2c3d4-e5f6-4a3b-8c7d-9e8f7a6b5c4d';
const client_cl02_uuid = 'b2c3d4e5-f6g7-4b4c-8d8e-9f0a1b2c3d4e';
const client_cl03_uuid = 'c3d4e5f6-g7h8-4c5d-8e9f-0a1b2c3d4e5f';
const client_cl04_uuid = 'd4e5f6g7-h8i9-4d6e-8f0a-1b2c3d4e5f6g';
const client_cl05_uuid = 'e5f6g7h8-i9j0-4e7f-8g1b-2c3d4e5f6g7h';

// Projects
const proj_001_uuid = 'a1b2c3d4-e5f6-4a3b-8c7d-9e8f7a6b5c4d';
const proj_002_uuid = 'b2c3d4e5-f6g7-4b4c-8d8e-9f0a1b2c3d4e';
const proj_003_uuid = 'c3d4e5f6-g7h8-4c5d-8e9f-0a1b2c3d4e5f';
const proj_004_uuid = 'd4e5f6g7-h8i9-4d6e-8f0a-1b2c3d4e5f6g';

export const initialLibraryData: LibraryData = {
    Staff: [
        { 
            id: staff_s001_uuid, name: 'John Doe', staffId: 'EMP1001', role: 'Project Manager', skills: ['Management', 'Planning'],
            email: 'john.doe@zenith.com', phone: '123-111-2222', cnic: '12345-6789012-3', emergencyContact: 'Jane Doe (Spouse) 123-111-2223',
            department: 'Management', status: 'Active', joinDate: '2020-01-15', wageType: 'Monthly', wageRate: 8000,
            address: '101 Park Avenue', bloodGroup: 'O+', gender: 'Male', isHubMember: false,
        },
        { 
            id: staff_s002_uuid, name: 'Jane Smith', staffId: 'EMP1002', role: 'Civil Engineer', skills: ['Structural', 'CAD'],
            email: 'member@zenith.com', phone: '123-222-3333', cnic: '23456-7890123-4', emergencyContact: 'John Smith (Spouse) 123-222-3344',
            department: 'Engineering', status: 'Active', joinDate: '2021-03-20', wageType: 'Monthly', wageRate: 6500,
            address: '202 River Road', bloodGroup: 'A+', gender: 'Female', isHubMember: true,
        },
        { 
            id: staff_s003_uuid, name: 'Peter Jones', staffId: 'EMP1003', role: 'Heavy Equipment Operator', skills: ['Machinery', 'Safety'],
            email: 'peter.jones@zenith.com', phone: '123-333-4444', cnic: '34567-8901234-5', emergencyContact: 'Mary Jones (Sister) 123-333-4445',
            department: 'Operations', status: 'Active', joinDate: '2019-07-11', wageType: 'Hourly', wageRate: 45, overtimeRate: 60,
            address: '303 Industrial Way', bloodGroup: 'B-', gender: 'Male', isHubMember: false,
        },
        { 
            id: staff_s004_uuid, name: 'Mary Williams', staffId: 'EMP1004', role: 'Surveyor', skills: ['CAD', 'Mapping'],
            email: 'mary.w@zenith.com', phone: '123-444-5555', cnic: '45678-9012345-6', emergencyContact: 'David Williams (Husband) 123-444-5556',
            department: 'Engineering', status: 'On Leave', joinDate: '2022-06-01', wageType: 'Monthly', wageRate: 5500,
            address: '404 Maple Street', bloodGroup: 'AB+', gender: 'Female', isHubMember: false,
        },
        { 
            id: staff_s005_uuid, name: 'Carlos Ray', staffId: 'EMP1005', role: 'Electrician', skills: ['Electric'],
            email: 'carlos.r@zenith.com', phone: '123-555-6666', cnic: '56789-0123456-7', emergencyContact: 'Maria Ray (Mother) 123-555-6667',
            department: 'Trades', status: 'Active', joinDate: '2018-11-25', wageType: 'Hourly', wageRate: 50, overtimeRate: 75,
            address: '505 Power Lane', bloodGroup: 'O-', gender: 'Male', isHubMember: false,
        },
        { 
            id: staff_s006_uuid, name: 'Lisa Ray', staffId: 'EMP1006', role: 'Plumber', skills: ['Plumbing'],
            email: 'lisa.r@zenith.com', phone: '123-666-7777', cnic: '67890-1234567-8', emergencyContact: 'Carlos Ray (Brother) 123-555-6666',
            department: 'Trades', status: 'Inactive', joinDate: '2019-02-18', wageType: 'Contract', contractAmount: 25000,
            address: '606 Water Works', bloodGroup: 'A-', gender: 'Female', isHubMember: false,
        },
    ] as StaffMember[],
    Assets: [
        { id: 'a0a1a2a3-b4b5-4c6c-8d9d-e0e1e2e3e4e5', name: 'Excavator CAT 320', type: 'Machinery' },
        { id: 'b0b1b2b3-c4c5-4d6d-8e9e-f0f1f2f3f4f5', name: 'Concrete Mixer', type: 'Machinery' },
        { id: 'c0c1c2c3-d4d5-4e6e-8f9f-g0g1g2g3g4g5', name: 'Tower Crane', type: 'Machinery' },
        { id: 'd0d1d2d3-e4e5-4f6f-8g9g-h0h1h2h3h4h5', name: 'Laser Level', type: 'Tool' },
        { id: 'e0e1e2e3-f4f5-4g6g-8h9h-i0i1i2i3i4i5', name: 'Dell XPS 15', type: 'Hardware' },
        { id: 'f0f1f2f3-g4g5-4h6h-8i9i-j0j1j2j3j4j5', name: 'Safety Harness Set', type: 'Tool' },
    ],
    Materials: [
        { id: 'm0m1m2m3-n4n5-4o6o-8p9p-q0q1q2q3q4q5', name: 'Cement Bag (50kg)', stock: 500, unit: 'bags', section: 'Masonry' },
        { id: 'n0n1n2n3-o4o5-4p6p-8q9q-r0r1r2r3r4r5', name: 'Rebar Steel (12mm)', stock: 2000, unit: 'meters', section: 'Metal' },
        { id: 'o0o1o2o3-p4p5-4q6q-8r9r-s0s1s2s3s4s5', name: 'Plywood Sheets', stock: 300, unit: 'sheets', section: 'Wood' },
        { id: 'p0p1p2p3-q4q5-4r6r-8s9s-t0t1t2t3t4t5', name: 'PVC Pipe 4inch', stock: 400, unit: 'meters', section: 'Plumbing' },
        { id: 'q0q1q2q3-r4r5-4s6s-8t9t-u0u1u2u3u4u5', name: 'Copper Wiring', stock: 1000, unit: 'meters', section: 'Electric' },
        { id: 'r0r1r2r3-s4s5-4t6t-8u9u-v0v1v2v3v4v5', name: 'Window Pane 2x3ft', stock: 50, unit: 'panes', section: 'Glass' },
    ],
};

export const userCompanies: Company[] = [
    { 
        id: 'A', 
        name: 'SEVEN STARS', 
        isDefault: true,
        formationDate: '2010-05-20',
        financialYearEndDate: '2024-12-31',
        contactPerson: 'Alice Admin',
        contactEmail: 'alice@companya.com',
        contactNumber: '123-456-7890',
        address: '123 Innovation Drive, Tech City',
        warehouse: 'Main Warehouse A',
        themeColor: '#007bff',
        logoUrl: '',
        letterheadUrl: ''
    },
    { 
        id: 'B', 
        name: 'MAL WORKS', 
        isDefault: false,
        formationDate: '2015-08-15',
        financialYearEndDate: '2025-06-30',
        contactPerson: 'Bob Builder',
        contactEmail: 'bob@companyb.com',
        contactNumber: '098-765-4321',
        address: '456 Industry Ave, Metro Core',
        warehouse: 'Secondary Warehouse B',
        themeColor: '#28a745',
        logoUrl: '',
        letterheadUrl: ''
    },
    { 
        id: 'C', 
        name: 'Global Corp', 
        isDefault: false,
        formationDate: '2005-01-01',
        financialYearEndDate: '2024-12-31',
        contactPerson: 'Charlie CEO',
        contactEmail: 'charlie@globalcorp.com',
        contactNumber: '555-555-5555',
        address: '789 Enterprise Blvd, World Center',
        warehouse: 'Central Depot C',
        themeColor: '#dc3545',
        logoUrl: '',
        letterheadUrl: ''
    }
];

export const initialGroupSettings: GroupSettings = {
    groupWarehouseName: 'Zenith Central Warehouse',
    participateInPublicLibrary: true,
    location: 'New York, USA'
};

const adminUserId = '2d3d2b6a-2b0b-4b2a-9b7a-9a0a0a0a0a0a';
const memberUserId = '3e4e3c7b-3c1c-5c3c-ac8b-ab1b1b1b1b1b';

export const users: User[] = [
    {
        id: adminUserId,
        email: 'admin@zenith.com',
        role: 'Admin',
        subscription: 'Enterprise',
        companyIds: ['A', 'B', 'C']
    },
    {
        id: memberUserId,
        email: 'member@zenith.com',
        role: 'Member',
        subscription: 'Single',
        companyIds: ['A']
    }
];

export const companyMembersData: CompanyMember[] = [
    { userId: adminUserId, companyId: 'A', role: 'Admin' },
    { userId: adminUserId, companyId: 'B', role: 'Admin' },
    { userId: adminUserId, companyId: 'C', role: 'Admin' },
    { userId: memberUserId, companyId: 'A', role: 'Member' },
];

export const initialClientsData: Client[] = [
    { id: client_cl01_uuid, name: 'Innovate Corp', contactPerson: 'Rachel Green', email: 'rachel@innovate.com', phone: '111-222-3333', address: '1 Corporate Way, Suite 500', status: 'Active' },
    { id: client_cl02_uuid, name: 'Apex Solutions', contactPerson: 'Michael Scott', email: 'm.scott@apex.com', phone: '444-555-6666', address: '25 Industry Park, Unit 12', status: 'Active' },
    { id: client_cl03_uuid, name: 'Stark Industries', contactPerson: 'Tony Stark', email: 'tony@starkind.com', phone: '777-888-9999', address: '10880 Malibu Point, 90265', status: 'Prospect' },
    { id: client_cl04_uuid, name: 'OutFitter', contactPerson: 'John Retail', email: 'contact@outfitter.com', phone: '222-333-4444', address: 'Centaurus Mall, Islamabad', status: 'Active' },
    { id: client_cl05_uuid, name: 'TAJ GASOLINE PVT LTD', contactPerson: 'Site Incharge', email: 'contact@tajgasoline.com', phone: 'N/A', address: 'Rohri - M9', status: 'Active' },
];

export const initialProjectsData: Project[] = [
    { 
        id: proj_001_uuid,
        name: 'Downtown Tower Construction',
        clientId: client_cl01_uuid,
        description: 'A 40-story mixed-use skyscraper in the city center. Includes retail, office, and residential spaces. The project focuses on sustainable building practices and modern architecture.',
        location: 'Metropolis Financial District',
        siteAddress: '101 Center Street, Metropolis',
        startDate: '2023-01-15',
        duration: 30,
        durationUnit: 'Months',
        status: 'In Progress',
        budget: 150000000,
        team: [staff_s001_uuid, staff_s002_uuid, staff_s003_uuid],
        workingHours: '08:00-17:00',
        allowOvertime: true,
        paymentSchedule: [
            { id: 'p1', name: 'Advance', percentage: 10, intervalDays: 0 },
            { id: 'p2', name: 'On Foundation Completion', percentage: 20, intervalDays: 120 },
            { id: 'p3', name: 'On Superstructure', percentage: 40, intervalDays: 450 },
            { id: 'p4', name: 'On Finishing', percentage: 25, intervalDays: 700 },
            { id: 'p5', name: 'Final Handover', percentage: 5, intervalDays: 900 }
        ]
    },
    { 
        id: proj_002_uuid,
        name: 'Suburban Bridge Retrofit',
        clientId: client_cl02_uuid,
        description: 'Seismic retrofitting and structural reinforcement of the old Meridian Bridge. The project aims to increase the bridge\'s lifespan by 50 years and improve traffic flow.',
        location: 'Creek County',
        siteAddress: 'Meridian Bridge, Old River Road',
        startDate: '2024-03-01',
        duration: 10,
        durationUnit: 'Months',
        status: 'Planning',
        budget: 25000000,
        team: [staff_s001_uuid, staff_s004_uuid],
        workingHours: '09:00-17:00',
        allowOvertime: false,
        paymentSchedule: [
            { id: 'p1', name: 'Mobilization', percentage: 15, intervalDays: 5 },
            { id: 'p2', name: 'Mid-Point Review', percentage: 50, intervalDays: 150 },
            { id: 'p3', name: 'Completion', percentage: 35, intervalDays: 300 }
        ]
    },
    { 
        id: proj_003_uuid,
        name: 'OFT Centaurus Islamabad',
        clientId: client_cl04_uuid,
        description: 'Fitout and refurbishment for the new OutFitter store in Centaurus Mall, Islamabad.',
        location: 'Islamabad',
        siteAddress: 'Centaurus Mall, Jinnah Avenue, F-8/4 Islamabad',
        startDate: '2025-07-21',
        duration: 85,
        durationUnit: 'Days',
        status: 'In Progress',
        budget: 5000000,
        team: [staff_s001_uuid, staff_s005_uuid, staff_s006_uuid],
        workingHours: '23:00-11:00',
        allowOvertime: true,
        paymentSchedule: [
            { id: 'p1', name: 'Mobilization', percentage: 20, intervalDays: 0 },
            { id: 'p2', name: 'Completion', percentage: 80, intervalDays: 150 }
        ],
        scheduleCalculation: 'Calendar Days',
    },
    { 
        id: proj_004_uuid,
        name: 'PIATTO CONTAINER WORKS @ TAJ 71 Rohri - M9',
        clientId: client_cl05_uuid,
        description: 'Bill of Quantities for Piatto Container Works at Taj 71 Rohri - M9.',
        location: 'Rohri - M9',
        siteAddress: 'TAJ 71 Rohri - M9',
        startDate: '2025-07-21',
        duration: 180,
        durationUnit: 'Days',
        status: 'Planning',
        budget: 3304014.5,
        team: [staff_s001_uuid, staff_s002_uuid, staff_s005_uuid],
        workingHours: '08:00-17:00',
        allowOvertime: true,
        paymentSchedule: []
    },
];


const today = new Date();
const yesterday = new Date();
yesterday.setDate(today.getDate() - 1);

const formatDate = (date: Date) => date.toISOString().split('T')[0];

export const initialTimesheetData: TimesheetEntry[] = [
    {
        id: 'a2b3c4d5-e6f7-4a8b-9c0d-1e2f3a4b5c6d',
        staffId: staff_s003_uuid,
        projectId: proj_001_uuid,
        date: formatDate(yesterday),
        checkInTime: new Date(yesterday.setHours(8, 2, 0)).toISOString(),
        checkOutTime: new Date(yesterday.setHours(17, 5, 0)).toISOString(),
        checkInMethod: 'Manual',
        checkOutMethod: 'Manual',
        logs: [],
    },
    {
        id: 'b3c4d5e6-f7g8-4b9c-a0d1-2e3f4a5b6c7d',
        staffId: staff_s005_uuid,
        projectId: proj_003_uuid,
        date: formatDate(yesterday),
        checkInTime: new Date(yesterday.setHours(9, 0, 0)).toISOString(),
        checkOutTime: new Date(yesterday.setHours(18, 30, 0)).toISOString(),
        checkInMethod: 'Manual',
        checkOutMethod: 'Manual',
        logs: [],
    },
    {
        id: 'c4d5e6f7-g8h9-4c0d-b1e2-3f4a5b6c7d8e',
        staffId: staff_s002_uuid,
        projectId: proj_001_uuid,
        date: formatDate(today),
        checkInTime: new Date(today.setHours(8, 5, 0)).toISOString(),
        checkInMethod: 'Manual',
        logs: [],
    }
];

export const initialAdvancesData: Advance[] = [
    {
        id: 'd5e6f7g8-h9i0-4d1e-c2f3-4a5b6c7d8e9f',
        staffId: staff_s003_uuid,
        amount: 500,
        date: formatDate(new Date(new Date().setDate(today.getDate() - 15))),
        reason: 'Personal Emergency'
    },
     {
        id: 'e6f7g8h9-i0j1-4e2f-d3g4-5b6c7d8e9f0a',
        staffId: staff_s005_uuid,
        amount: 250,
        date: formatDate(new Date(new Date().setDate(today.getDate() - 5))),
        reason: 'Tools purchase'
    }
];

export const initialPayslipsData: Payslip[] = [];