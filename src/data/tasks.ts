import { Task } from '../types';

const now = new Date();
const formatDate = (date: Date) => date.toISOString().split('T')[0];
const getStartDate = (endDate: Date, durationDays: number) => {
    const startDate = new Date(endDate);
    startDate.setDate(startDate.getDate() - durationDays);
    return formatDate(startDate);
};

// --- UUID MAPPINGS from dummyData.ts ---
const staff_s001_uuid = 'b1c2d3e4-f5g6-4h7i-8j9k-0l1m2n3o4p5q';
const staff_s002_uuid = 'c1d2e3f4-g5h6-4i7j-8k9l-0m1n2o3p4q5r';
const staff_s003_uuid = 'd1e2f3g4-h5i6-4j7k-8l9m-0n1o2p3q4r5s';
const staff_s004_uuid = 'e1f2g3h4-i5j6-4k7l-8m9n-0o1p2q3r4s5t';
const staff_s005_uuid = 'f1g2h3i4-j5k6-4l7m-8n9o-0p1q2r3s4t5u';
const staff_s006_uuid = 'g1h2i3j4-k5l6-4m7n-8o9p-0q1r2s3t4u5v';
const proj_001_uuid = 'a1b2c3d4-e5f6-4a3b-8c7d-9e8f7a6b5c4d';
const proj_002_uuid = 'b2c3d4e5-f6g7-4b4c-8d8e-9f0a1b2c3d4e';
const proj_003_uuid = 'c3d4e5f6-g7h8-4c5d-8e9f-0a1b2c3d4e5f';

// --- Task UUIDs ---
const task_t01_uuid = '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';
const task_t02_uuid = '2b3c4d5e-6f7g-4b8c-9d0e-1f2a3b4c5d6e';
const task_t03_uuid = '3c4d5e6f-7g8h-4c9d-a0e1-2f3a4b5c6d7f';
const task_t04_uuid = '4d5e6f7g-8h9i-4d0e-b1f2-3a4b5c6d7e8g';
const task_t05_uuid = '5e6f7g8h-9i0j-4e1f-c2g3-4b5c6d7e8f9h';
const task_t06_uuid = '6f7g8h9i-0j1k-4f2g-d3h4-5c6d7e8f9g0i';

const taskDueDate1 = new Date(now.setDate(now.getDate() - 20));
const taskDueDate2 = new Date(now.setDate(now.getDate() + 10));
const taskDueDate3 = new Date(now.setDate(now.getDate() + 5));
const taskDueDate4 = new Date(now.setDate(now.getDate() + 30));
const taskDueDate5 = new Date(now.setDate(now.getDate() + 7));
const taskDueDate6 = new Date(now.setDate(now.getDate() + 45));

export const initialTasksData: Task[] = [
    {
        id: task_t01_uuid,
        name: 'Finalize Architectural Blueprints',
        description: 'Review and approve the final set of architectural drawings for the Downtown Tower. Ensure all stakeholder feedback has been incorporated.',
        progress: 100,
        status: 'Done',
        projectId: proj_001_uuid,
        assignedTo: [staff_s002_uuid],
        startDate: getStartDate(taskDueDate1, 10),
        duration: 10,
        dueDate: formatDate(taskDueDate1),
        priority: 'High',
        section: 'Structural',
        wps: 'PROJ001-1.1',
        boq: '1.1.1',
        logs: [{ timestamp: new Date().toISOString(), change: 'Task created.', actor: 'System' }],
        reminder: { email: true, whatsapp: false, sms: false, inApp: true }
    },
    {
        id: task_t02_uuid,
        name: 'Procure Foundation Steel',
        description: 'Order and schedule delivery of high-grade steel rebar for the Downtown Tower foundation. Coordinate with supplier and logistics.',
        progress: 85,
        status: 'In Progress',
        projectId: proj_001_uuid,
        assignedTo: [staff_s001_uuid, staff_s003_uuid],
        startDate: getStartDate(taskDueDate2, 25),
        duration: 25,
        dueDate: formatDate(taskDueDate2),
        priority: 'Urgent',
        section: 'Civil',
        wps: 'PROJ001-2.1',
        boq: '2.1.3',
        dependencies: [task_t01_uuid],
        logs: [{ timestamp: new Date().toISOString(), change: 'Task created.', actor: 'System' }],
        reminder: { email: true, whatsapp: true, sms: true, inApp: true }
    },
    {
        id: task_t03_uuid,
        name: 'Conduct Seismic Survey',
        description: 'Perform a detailed seismic survey for the Suburban Bridge Retrofit project to inform the final engineering plan.',
        progress: 95,
        status: 'In Progress',
        projectId: proj_002_uuid,
        assignedTo: [staff_s004_uuid],
        startDate: getStartDate(taskDueDate3, 14),
        duration: 14,
        dueDate: formatDate(taskDueDate3),
        priority: 'High',
        section: 'Civil',
        wps: 'PROJ002-1.1',
        boq: '1.2.1',
        logs: [{ timestamp: new Date().toISOString(), change: 'Task created.', actor: 'System' }],
        reminder: { email: true, whatsapp: false, sms: false, inApp: true }
    },
    {
        id: task_t04_uuid,
        name: 'Source Interior Finishing Materials',
        description: 'Select and order all interior finishing materials for the Apex HQ Renovation, including flooring, lighting, and paint.',
        progress: 20,
        status: 'On Hold',
        projectId: proj_003_uuid,
        assignedTo: [staff_s005_uuid, staff_s006_uuid],
        startDate: getStartDate(taskDueDate4, 40),
        duration: 40,
        dueDate: formatDate(taskDueDate4),
        priority: 'Medium',
        section: 'Interior',
        wps: 'PROJ003-3.2',
        boq: '3.4.1',
        logs: [{ timestamp: new Date().toISOString(), change: 'Task created.', actor: 'System' }],
        reminder: { email: false, whatsapp: false, sms: false, inApp: true }
    },
    {
        id: task_t05_uuid,
        name: 'Setup Project Management Software',
        description: 'Configure and deploy the project management software for the team. Includes setting up user accounts and initial project boards.',
        progress: 0,
        status: 'To Do',
        assignedTo: [staff_s001_uuid],
        startDate: getStartDate(taskDueDate5, 5),
        duration: 5,
        dueDate: formatDate(taskDueDate5),
        priority: 'Medium',
        section: 'Admin',
        wps: 'GEN-ADMIN-1',
        boq: 'A.1',
        logs: [{ timestamp: new Date().toISOString(), change: 'Task created.', actor: 'System' }],
        reminder: { email: true, whatsapp: false, sms: false, inApp: false }
    },
    {
        id: task_t06_uuid,
        name: 'Obtain Environmental Clearance',
        description: 'Submit all necessary documentation to the environmental agency. Awaiting approval before proceeding with on-site work for the bridge.',
        progress: 50,
        status: 'Blocked',
        projectId: proj_002_uuid,
        assignedTo: [staff_s001_uuid],
        startDate: getStartDate(taskDueDate6, 60),
        duration: 60,
        dependencies: [task_t03_uuid],
        dueDate: formatDate(taskDueDate6),
        priority: 'High',
        section: 'Admin',
        wps: 'PROJ002-1.2',
        boq: '1.2.2',
        logs: [{ timestamp: new Date().toISOString(), change: 'Task created.', actor: 'System' }],
        reminder: { email: true, whatsapp: false, sms: false, inApp: true }
    },
    // New tasks for OFT Centaurus Islamabad
    {
        id: '7a8b9c0d-1e2f-4a3b-8c9d-0e1f2a3b4c5d',
        name: 'Doors, Frame, Cabinet, lunch Counter, try room Stool, shoe Bench,Janitorial cabinet, Manager table, Stock Room table.',
        progress: 0,
        status: 'To Do',
        projectId: proj_003_uuid,
        startDate: '2025-07-21',
        duration: 36,
        priority: 'Medium',
        section: 'Fitout',
        logs: [{ timestamp: new Date().toISOString(), change: 'Task created.', actor: 'System' }],
        reminder: { email: false, whatsapp: false, sms: false, inApp: true }
    },
    {
        id: '8b9c0d1e-2f3a-4b4c-9d0e-1f2a3b4c5d6e',
        name: 'Dismantling ( floor Removing)',
        progress: 0,
        status: 'To Do',
        projectId: proj_003_uuid,
        startDate: '2025-08-07',
        duration: 6,
        priority: 'High',
        section: 'Civil',
        logs: [{ timestamp: new Date().toISOString(), change: 'Task created.', actor: 'System' }],
        reminder: { email: false, whatsapp: false, sms: false, inApp: true }
    },
    {
        id: '9c0d1e2f-3a4b-4c5d-a0e1-2f3a4b5c6d7f',
        name: 'Back Cabinet Referbuishment',
        progress: 0,
        status: 'To Do',
        projectId: proj_003_uuid,
        startDate: '2025-08-29',
        duration: 3,
        priority: 'Medium',
        section: 'Fitout',
        logs: [{ timestamp: new Date().toISOString(), change: 'Task created.', actor: 'System' }],
        reminder: { email: false, whatsapp: false, sms: false, inApp: true }
    },
    {
        id: '0d1e2f3a-4b5c-4d6e-b1f2-3a4b5c6d7e8g',
        name: 'Return Counter',
        progress: 0,
        status: 'To Do',
        projectId: proj_003_uuid,
        startDate: '2025-08-30',
        duration: 3,
        priority: 'Medium',
        section: 'Fitout',
        logs: [{ timestamp: new Date().toISOString(), change: 'Task created.', actor: 'System' }],
        reminder: { email: false, whatsapp: false, sms: false, inApp: true }
    },
    {
        id: '1e2f3a4b-5c6d-4e7f-c2g3-4b5c6d7e8f9h',
        name: 'Layout Marking and approval',
        progress: 0,
        status: 'To Do',
        projectId: proj_003_uuid,
        startDate: '2025-09-08',
        duration: 3,
        priority: 'High',
        section: 'Admin',
        logs: [{ timestamp: new Date().toISOString(), change: 'Task created.', actor: 'System' }],
        reminder: { email: false, whatsapp: false, sms: false, inApp: true }
    },
    {
        id: '2f3a4b5c-6d7e-4f8g-d3h4-5c6d7e8f9g0i',
        name: 'Partition',
        progress: 0,
        status: 'To Do',
        projectId: proj_003_uuid,
        startDate: '2025-09-11',
        duration: 15,
        priority: 'Medium',
        section: 'Civil',
        logs: [{ timestamp: new Date().toISOString(), change: 'Task created.', actor: 'System' }],
        reminder: { email: false, whatsapp: false, sms: false, inApp: true }
    },
    {
        id: '3a4b5c6d-7e8f-4g9h-e4i5-6d7e8f9g0h1j',
        name: 'Cladding',
        progress: 0,
        status: 'To Do',
        projectId: proj_003_uuid,
        startDate: '2025-09-11',
        duration: 20,
        priority: 'Medium',
        section: 'Interior',
        logs: [{ timestamp: new Date().toISOString(), change: 'Task created.', actor: 'System' }],
        reminder: { email: false, whatsapp: false, sms: false, inApp: true }
    },
    {
        id: '4b5c6d7e-8f9g-4h0i-f5j6-7e8f9g0h1i2k',
        name: 'Tile Flooring',
        progress: 0,
        status: 'To Do',
        projectId: proj_003_uuid,
        startDate: '2025-09-17',
        duration: 18,
        priority: 'Medium',
        section: 'Civil',
        logs: [{ timestamp: new Date().toISOString(), change: 'Task created.', actor: 'System' }],
        reminder: { email: false, whatsapp: false, sms: false, inApp: true }
    },
    {
        id: '5c6d7e8f-9g0h-4i1j-g6k7-8f9g0h1i2j3l',
        name: 'Wooden Screen, Oak Wood for light panel wall',
        progress: 0,
        status: 'To Do',
        projectId: proj_003_uuid,
        startDate: '2025-09-17',
        duration: 8,
        priority: 'Medium',
        section: 'Fitout',
        logs: [{ timestamp: new Date().toISOString(), change: 'Task created.', actor: 'System' }],
        reminder: { email: false, whatsapp: false, sms: false, inApp: true }
    },
    {
        id: '6d7e8f9g-0h1i-4j2k-h7l8-9g0h1i2j3k4m',
        name: 'Looking Mirror',
        progress: 0,
        status: 'To Do',
        projectId: proj_003_uuid,
        startDate: '2025-09-17',
        duration: 10,
        priority: 'Medium',
        section: 'Interior',
        logs: [{ timestamp: new Date().toISOString(), change: 'Task created.', actor: 'System' }],
        reminder: { email: false, whatsapp: false, sms: false, inApp: true }
    },
    {
        id: '7e8f9g0h-1i2j-4k3l-i8m9-0h1i2j3k4l5n',
        name: 'Gypsum Ceiling',
        progress: 0,
        status: 'To Do',
        projectId: proj_003_uuid,
        startDate: '2025-09-18',
        duration: 25,
        priority: 'Medium',
        section: 'Civil',
        logs: [{ timestamp: new Date().toISOString(), change: 'Task created.', actor: 'System' }],
        reminder: { email: false, whatsapp: false, sms: false, inApp: true }
    },
    {
        id: '8f9g0h1i-2j3k-4l4m-j9n0-1i2j3k4l5m6o',
        name: 'Cash Counter Referbuishment',
        progress: 0,
        status: 'To Do',
        projectId: proj_003_uuid,
        startDate: '2025-09-18',
        duration: 12,
        priority: 'Medium',
        section: 'Fitout',
        logs: [{ timestamp: new Date().toISOString(), change: 'Task created.', actor: 'System' }],
        reminder: { email: false, whatsapp: false, sms: false, inApp: true }
    },
    {
        id: '9g0h1i2j-3k4l-4m5n-k0o1-2j3k4l5m6n7p',
        name: 'Paint Work',
        progress: 0,
        status: 'To Do',
        projectId: proj_003_uuid,
        startDate: '2025-09-20',
        duration: 25,
        priority: 'Medium',
        section: 'Interior',
        logs: [{ timestamp: new Date().toISOString(), change: 'Task created.', actor: 'System' }],
        reminder: { email: false, whatsapp: false, sms: false, inApp: true }
    },
    {
        id: '0h1i2j3k-4l5m-4n6o-l1p2-3k4l5m6n7o8q',
        name: 'M.s Pipe Hanging Store Room',
        progress: 0,
        status: 'To Do',
        projectId: proj_003_uuid,
        startDate: '2025-09-20',
        duration: 2,
        priority: 'Low',
        section: 'Fitout',
        logs: [{ timestamp: new Date().toISOString(), change: 'Task created.', actor: 'System' }],
        reminder: { email: false, whatsapp: false, sms: false, inApp: true }
    },
    {
        id: '1i2j3k4l-5m6n-4o7p-m2q3-4l5m6n7o8p9r',
        name: 'Perfume Shelves',
        progress: 0,
        status: 'To Do',
        projectId: proj_003_uuid,
        startDate: '2025-09-20',
        duration: 7,
        priority: 'Medium',
        section: 'Fitout',
        logs: [{ timestamp: new Date().toISOString(), change: 'Task created.', actor: 'System' }],
        reminder: { email: false, whatsapp: false, sms: false, inApp: true }
    },
    {
        id: '2j3k4l5m-6n7o-4p8q-n3r4-5m6n7o8p9q0s',
        name: 'Bulkhead',
        progress: 0,
        status: 'To Do',
        projectId: proj_003_uuid,
        startDate: '2025-09-21',
        duration: 7,
        priority: 'Medium',
        section: 'Civil',
        logs: [{ timestamp: new Date().toISOString(), change: 'Task created.', actor: 'System' }],
        reminder: { email: false, whatsapp: false, sms: false, inApp: true }
    },
    {
        id: '3k4l5m6n-7o8p-4q9r-o4s5-6n7o8p9q0r1t',
        name: 'Elevation GLass',
        progress: 0,
        status: 'To Do',
        projectId: proj_003_uuid,
        startDate: '2025-09-24',
        duration: 10,
        priority: 'High',
        section: 'Interior',
        logs: [{ timestamp: new Date().toISOString(), change: 'Task created.', actor: 'System' }],
        reminder: { email: false, whatsapp: false, sms: false, inApp: true }
    },
    {
        id: '4l5m6n7o-8p9q-4r0s-p5t6-7o8p9q0r1s2u',
        name: 'Sun Glasses Shelves',
        progress: 0,
        status: 'To Do',
        projectId: proj_003_uuid,
        startDate: '2025-09-25',
        duration: 7,
        priority: 'Medium',
        section: 'Fitout',
        logs: [{ timestamp: new Date().toISOString(), change: 'Task created.', actor: 'System' }],
        reminder: { email: false, whatsapp: false, sms: false, inApp: true }
    },
    {
        id: '5m6n7o8p-9q0r-4s1t-q6u7-8p9q0r1s2t3v',
        name: 'Skirting',
        progress: 0,
        status: 'To Do',
        projectId: proj_003_uuid,
        startDate: '2025-09-25',
        duration: 9,
        priority: 'Low',
        section: 'Interior',
        logs: [{ timestamp: new Date().toISOString(), change: 'Task created.', actor: 'System' }],
        reminder: { email: false, whatsapp: false, sms: false, inApp: true }
    },
    {
        id: '6n7o8p9q-0r1s-4t2u-r7v8-9q0r1s2t3u4w',
        name: 'Footwear Shelves',
        progress: 0,
        status: 'To Do',
        projectId: proj_003_uuid,
        startDate: '2025-09-28',
        duration: 4,
        priority: 'Medium',
        section: 'Fitout',
        logs: [{ timestamp: new Date().toISOString(), change: 'Task created.', actor: 'System' }],
        reminder: { email: false, whatsapp: false, sms: false, inApp: true }
    },
    {
        id: '7o8p9q0r-1s2t-4u3v-s8w9-0r1s2t3u4v5x',
        name: 'Barrisol Ceiling',
        progress: 0,
        status: 'To Do',
        projectId: proj_003_uuid,
        startDate: '2025-10-01',
        duration: 4,
        priority: 'Medium',
        section: 'Interior',
        logs: [{ timestamp: new Date().toISOString(), change: 'Task created.', actor: 'System' }],
        reminder: { email: false, whatsapp: false, sms: false, inApp: true }
    },
];