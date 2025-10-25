import React from 'react';
import { Project } from '../../../types';
import { styles } from '../../../styles/componentStyles';

interface ProjectsStatusChartProps {
    projects: Project[];
}

const statusColors: { [key in Project['status']]: string } = {
    'In Progress': '#007bff',
    'Planning': '#ffc107',
    'On Hold': '#6c757d',
    'Completed': '#28a745',
};

export const ProjectsStatusChart = React.memo(({ projects }: ProjectsStatusChartProps) => {
    const statusCounts = projects.reduce((acc, project) => {
        acc[project.status] = (acc[project.status] || 0) + 1;
        return acc;
    }, {} as { [key in Project['status']]: number });

    const totalProjects = projects.length;

    const chartData = (Object.keys(statusColors) as Project['status'][]).map(status => ({
        status,
        count: statusCounts[status] || 0,
        percentage: totalProjects > 0 ? ((statusCounts[status] || 0) / totalProjects) * 100 : 0,
        color: statusColors[status],
    })).filter(item => item.count > 0);

    let cumulativePercentage = 0;
    const gradientStops = chartData.map(item => {
        const stop = `${item.color} ${cumulativePercentage}% ${cumulativePercentage + item.percentage}%`;
        cumulativePercentage += item.percentage;
        return stop;
    }).join(', ');

    const conicGradient = `conic-gradient(${gradientStops})`;

    return (
        <div style={{ ...styles.dashboardCard, ...styles.projectsStatusCard }}>
            <h3 style={styles.cardTitle}>Projects Status</h3>
            <div style={styles.doughnutChartContainer}>
                <div style={{ ...styles.doughnutChart, background: conicGradient }}>
                    <div style={styles.doughnutChartCenter}>
                        <span style={styles.doughnutChartTotal}>{totalProjects}</span>
                        <span style={styles.doughnutChartLabel}>Total</span>
                    </div>
                </div>
                <ul style={styles.chartLegend}>
                    {chartData.map(item => (
                        <li key={item.status} style={styles.legendItem}>
                            <span style={{ ...styles.legendColorBox, backgroundColor: item.color }} />
                            {item.status} ({item.count})
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
});