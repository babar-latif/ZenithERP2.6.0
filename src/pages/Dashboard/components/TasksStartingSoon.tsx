import React from 'react';
import { Task } from '../../../types';
import { styles } from '../../../styles/componentStyles';

interface TasksStartingSoonProps {
    tasks: Task[];
}

export const TasksStartingSoon = React.memo(({ tasks }: TasksStartingSoonProps) => {
    const now = new Date();
    const oneWeekFromNow = new Date();
    oneWeekFromNow.setDate(now.getDate() + 7);

    const tasksStartingSoon = tasks
        .filter(task => {
            if (task.status === 'In Progress' || task.status === 'Done' || !task.startDate) return false;
            const startDate = new Date(task.startDate);
            return startDate >= now && startDate <= oneWeekFromNow;
        })
        .sort((a, b) => new Date(a.startDate!).getTime() - new Date(b.startDate!).getTime())
        .slice(0, 5); // Limit to top 5 for brevity

    return (
        <div style={{ ...styles.dashboardCard, ...styles.tasksStartingSoonCard }}>
            <h3 style={styles.cardTitle}>Task Next Start</h3>
            {tasksStartingSoon.length > 0 ? (
                <ul style={styles.taskList}>
                    {tasksStartingSoon.map(task => (
                        <li key={task.id} style={styles.taskListItem}>
                            <span style={styles.taskName}>{task.name}</span>
                            <span style={styles.taskDueDate}>
                                {new Date(task.startDate!).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                            </span>
                        </li>
                    ))}
                </ul>
            ) : (
                <p style={{ color: '#6c757d', margin: 'auto 0' }}>No tasks starting in the next 7 days.</p>
            )}
        </div>
    );
});
