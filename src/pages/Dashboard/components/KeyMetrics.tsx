import React from 'react';
import { styles } from '../../../styles/componentStyles';

interface KeyMetricsProps {
    projectsCount: number;
    openTasksCount: number;
    activeClientsCount: number;
    staffCount: number;
}

const Metric = ({ value, label }: { value: number, label: string }) => (
    <div style={styles.metricItem}>
        <p style={styles.metricValue}>{value}</p>
        <p style={styles.metricLabel}>{label}</p>
    </div>
);

export const KeyMetrics = React.memo(({ projectsCount, openTasksCount, activeClientsCount, staffCount }: KeyMetricsProps) => {
    return (
        <div style={{ ...styles.dashboardCard, ...styles.keyMetricsCard }}>
            <Metric value={projectsCount} label="Active Projects" />
            <Metric value={openTasksCount} label="Open Tasks" />
            <Metric value={activeClientsCount} label="Active Clients" />
            <Metric value={staffCount} label="Total Staff" />
        </div>
    );
});