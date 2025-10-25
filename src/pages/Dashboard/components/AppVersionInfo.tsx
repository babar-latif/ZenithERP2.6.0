import React from 'react';
import { styles } from '../../../styles/componentStyles';
import { APP_VERSION, APP_BUILD } from '../../../data/config';

const recentUpdates = [
    "Dynamic Versioning: App version and build number are now dynamically displayed throughout the app.",
    "API Key Management: Full CRUD functionality for API keys in Company Settings (Admin only).",
    "First-Run Setup: New setup screen for API configuration.",
    "Financial Reporting: New dashboard with profitability analysis.",
    "Enhanced Auditing: Deletion events are now logged.",
];

export const AppVersionInfo = React.memo(() => {
    const displayVersion = `Version ${APP_VERSION}${APP_BUILD ? ` (build ${APP_BUILD})` : ''}`;

    return (
        <div style={{ ...styles.dashboardCard, ...styles.appVersionCard }}>
            <h3 style={styles.cardTitle}>What's New</h3>
            <ul style={styles.versionInfoList}>
                {recentUpdates.map((update, index) => (
                    <li key={index}>- {update}</li>
                ))}
            </ul>
            <p style={styles.versionNumber}>{displayVersion}</p>
        </div>
    );
});