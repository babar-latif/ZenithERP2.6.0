import React from 'react';
import { Project, Task, Client, StaffMember, User } from '../../types';
import { styles } from '../../styles/componentStyles';
import { WelcomeBanner } from './components/WelcomeBanner';
import { KeyMetrics } from './components/KeyMetrics';
import { ProjectsStatusChart } from './components/ProjectsStatusChart';
import { TasksOverview } from './components/TasksOverview';
import { TasksStartingSoon } from './components/TasksStartingSoon';
import { AiSuggestions } from './components/AiSuggestions';
import { AppVersionInfo } from './components/AppVersionInfo';

interface DashboardPageProps {
    user: User;
    projects: Project[];
    tasks: Task[];
    clients: Client[];
    staff: StaffMember[];
    onToggleCopilot: (prompt?: string) => void;
}

export const DashboardPage = ({ user, projects, tasks, clients, staff, onToggleCopilot }: DashboardPageProps) => {
    return (
        <div style={styles.pageContainer}>
             <div style={{...styles.pageContent, padding: '1.5rem'}}>
                <div style={styles.dashboardGrid}>
                    <WelcomeBanner 
                        user={user}
                        onToggleCopilot={onToggleCopilot}
                    />
                    <KeyMetrics
                        projectsCount={projects.length}
                        openTasksCount={tasks.filter(t => t.status !== 'Done').length}
                        activeClientsCount={clients.filter(c => c.status === 'Active').length}
                        staffCount={staff.length}
                    />
                    <ProjectsStatusChart projects={projects} />
                    <TasksStartingSoon tasks={tasks} />
                    <TasksOverview tasks={tasks} />
                    <AiSuggestions onToggleCopilot={onToggleCopilot} />
                    <AppVersionInfo />
                </div>
            </div>
        </div>
    );
};