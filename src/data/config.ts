import React from 'react';
import {
    DashboardIcon,
    ProjectsIcon,
    HRIcon,
    ClientsIcon,
    TasksIcon,
    ReportingIcon,
    VoucherIcon,
} from '../assets/icons';

// --- App Versioning ---
// Base name of the application.
export const APP_BASE_NAME = 'Zenith ERP';

// Dynamically set from build-time environment variables, with fallbacks for local development.
export const APP_VERSION = process.env.REACT_APP_VERSION || '2.6.0';
export const APP_BUILD = process.env.REACT_APP_BUILD_NUMBER;

// The name displayed in UI elements like headers and login screens.
export const APP_NAME = `${APP_BASE_NAME}-${APP_VERSION}`;

// The full version string for display in diagnostics or "about" sections.
export const APP_FULL_NAME_WITH_BUILD = `${APP_NAME}${APP_BUILD ? ` (build ${APP_BUILD})` : ''}`;

// The title for the browser tab, dynamically set by the App component.
export const APP_TITLE = `${APP_NAME} | AI Copilot`;


interface MenuItem {
    name: string;
    icon: React.ReactNode;
}

export const menuItems: MenuItem[] = [
    { name: 'Dashboard', icon: React.createElement(DashboardIcon) },
    { name: 'Clients', icon: React.createElement(ClientsIcon) },
    { name: 'Projects', icon: React.createElement(ProjectsIcon) },
    { name: 'HR', icon: React.createElement(HRIcon) },
    { name: 'Tasks', icon: React.createElement(TasksIcon) },
    { name: 'Vouchers', icon: React.createElement(VoucherIcon) },
    { name: 'Reporting', icon: React.createElement(ReportingIcon) },
];

export const subFilterConfig = {
    Staff: ['All', 'Management', 'Structural', 'CAD', 'Machinery', 'Electric', 'Plumbing'],
    Assets: ['All', 'Machinery', 'Tool', 'Hardware'],
    Materials: ['All', 'Wood', 'Electric', 'Plumbing', 'Metal', 'Glass', 'Masonry']
};