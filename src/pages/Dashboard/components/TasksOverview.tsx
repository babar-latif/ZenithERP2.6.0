import React from 'react';
import { Task } from '../../../types';
import { styles } from '../../../styles/componentStyles';

interface TasksOverviewProps {
    tasks: Task[];
}

export const TasksOverview = React.memo(({ tasks }: TasksOverviewProps) => {
    const now = new Date();
    const oneWeekFromNow = new Date();
    oneWeekFromNow.setDate(now.getDate() + 7);

    const tasksDueSoon = tasks
        .filter(task => {
            if (task.status === 'Done' || !task.dueDate) return false;
            const dueDate = new Date(task.dueDate);
            return dueDate >= now && dueDate <= oneWeekFromNow;
        })
        .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime())
        .slice(0, 5); // Limit to top 5 for brevity

    return (
        <div style={{ ...styles.dashboardCard, ...styles.tasksOverviewCard }}>
            <h3 style={styles.cardTitle}>Task Due date Soon</h3>
            {tasksDueSoon.length > 0 ? (
                <ul style={styles.taskList}>
                    {tasksDueSoon.map(task => (
                        <li key={task.id} style={styles.taskListItem}>
                            <span style={styles.taskName}>{task.name}</span>
                            <span style={styles.taskDueDate}>
                                {new Date(task.dueDate!).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                            </span>
                        </li>
                    ))}
                </ul>
            ) : (
                <p style={{ color: '#6c757d', margin: 'auto 0' }}>No tasks due in the next 7 days.</p>
            )}
        </div>
    );
});