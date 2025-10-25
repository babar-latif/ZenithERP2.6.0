import React, { useState, useMemo, useEffect } from 'react';
import { Project, Client, StaffMember, ViewType, ColumnConfig, QrCodeData, ProjectDocument } from '../../types';
import { styles } from '../../styles/componentStyles';
import { useAuth } from '../../context/AuthContext';
import { AddProjectForm } from '../../components/Forms/AddProjectForm';
import { ConfirmationModal } from '../../components/ConfirmationModal';
import { ActionButtons } from '../../components/ActionButtons';
import { PageControls } from '../../components/PageControls';
import { AiCopilotIcon } from '../../assets/icons';

const getStatusStyle = (status: Project['status']) => {
    switch (status) {
        case 'In Progress': return styles.projectStatusInProgress;
        case 'Planning': return styles.projectStatusPlanning;
        case 'Completed': return styles.projectStatusCompleted;
        case 'On Hold': return styles.projectStatusOnHold;
        default: return {};
    }
};

const formatDate = (dateString: string | undefined) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

const calculateProgress = (start: string, end: string | undefined, status: Project['status']) => {
    if (status === 'Completed') return 100;
    if (!end) return 0;
    const startDate = new Date(start).getTime(), endDate = new Date(end).getTime(), now = new Date().getTime();
    if (now >= endDate) return 100;
    if (now <= startDate) return 0;
    return Math.min(((now - startDate) / (endDate - startDate)) * 100, 100);
};

interface PageSettings {
    viewType: ViewType;
    sortOption: string;
    filterOption: string;
    columns: ColumnConfig[];
}

const initialColumns: ColumnConfig[] = [
    { id: 'name', label: 'Project Name', isVisible: true },
    { id: 'client', label: 'Client', isVisible: true },
    { id: 'status', label: 'Status', isVisible: true },
    { id: 'description', label: 'Description', isVisible: true },
    { id: 'timeline', label: 'Timeline', isVisible: true },
    { id: 'budget', label: 'Budget', isVisible: true },
    { id: 'team', label: 'Team', isVisible: true },
    { id: 'actions', label: 'Actions', isVisible: true },
];

interface ProjectsPageProps {
    projects: Project[];
    clients: Client[];
    staff: StaffMember[];
    onSave: (project: Project | Omit<Project, 'id'>) => void;
    onDelete: (projectId: string) => void;
    onToggleCopilot: () => void;
    onGenerateQrCode: (data: QrCodeData) => void;
    onDocumentClick?: (document: ProjectDocument) => void;
}

export const ProjectsPage = React.memo(({ projects, clients, staff, onSave, onDelete, onToggleCopilot, onGenerateQrCode, onDocumentClick }: ProjectsPageProps) => {
    const { user } = useAuth();
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingProject, setEditingProject] = useState<Project | undefined>(undefined);
    const [deletingProjectId, setDeletingProjectId] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');

    const storageKey = `zenith_erp_projects_page_settings_${user!.id}`;

    const [settings, setSettings] = useState<PageSettings>(() => {
        try {
            const stored = localStorage.getItem(storageKey);
            if (stored) {
                const parsed = JSON.parse(stored) as PageSettings;
                const syncedColumns = initialColumns.map(initCol => {
                    const savedCol = parsed.columns.find(p => p.id === initCol.id);
                    return savedCol ? { ...initCol, isVisible: savedCol.isVisible, width: savedCol.width } : initCol;
                }).filter(c => c.id !== 'actions' || user?.role === 'Admin');
                 return { ...parsed, columns: syncedColumns };
            }
        } catch (error) {
            console.error("Failed to load projects page settings from localStorage", error);
        }
        return {
            viewType: 'grid',
            sortOption: 'End Date (Soonest)',
            filterOption: 'All',
            columns: initialColumns.filter(c => c.id !== 'actions' || user?.role === 'Admin'),
        };
    });

    useEffect(() => {
        try {
            localStorage.setItem(storageKey, JSON.stringify(settings));
        } catch (error) {
            console.error("Failed to save projects page settings to localStorage", error);
        }
    }, [settings, storageKey]);
    
    const clientMap = useMemo(() => new Map<string, string>(clients.map(c => [c.id, c.name])), [clients]);
    const staffMap = useMemo(() => new Map<string, string>(staff.map(s => [s.id, s.name])), [staff]);

    const handleAddNew = () => { setEditingProject(undefined); setIsFormOpen(true); };
    const handleEdit = (project: Project) => { setEditingProject(project); setIsFormOpen(true); };
    const handleDeleteRequest = (id: string) => setDeletingProjectId(id);
    const handleConfirmDelete = () => { if (deletingProjectId) { onDelete(deletingProjectId); setDeletingProjectId(null); } };
    const handleCloseForm = () => { setIsFormOpen(false); setEditingProject(undefined); };

    const handleQrCodeForProject = (project: Project) => {
        onGenerateQrCode({
            type: 'Attendance',
            id: project.id,
            name: `Attendance: ${project.name}`,
            projectId: project.id
        });
    };

    const displayedProjects = useMemo(() => {
        let filtered = [...projects];
        if (settings.filterOption !== 'All') filtered = filtered.filter(p => p.status === settings.filterOption);
        if (searchTerm) {
            const lowercasedTerm = searchTerm.toLowerCase();
            filtered = filtered.filter(p => JSON.stringify(p).toLowerCase().includes(lowercasedTerm) || (clientMap.get(p.clientId) || '').toLowerCase().includes(lowercasedTerm));
        }
        switch (settings.sortOption) {
            case 'End Date (Soonest)': filtered.sort((a, b) => new Date(a.endDate || 0).getTime() - new Date(b.endDate || 0).getTime()); break;
            case 'End Date (Latest)': filtered.sort((a, b) => new Date(b.endDate || 0).getTime() - new Date(a.endDate || 0).getTime()); break;
            case 'Budget (High-Low)': filtered.sort((a, b) => b.budget - a.budget); break;
            case 'Budget (Low-High)': filtered.sort((a, b) => a.budget - b.budget); break;
            case 'Name (A-Z)': filtered.sort((a, b) => a.name.localeCompare(b.name)); break;
            case 'Name (Z-A)': filtered.sort((a, b) => b.name.localeCompare(a.name)); break;
            case 'Client (A-Z)': filtered.sort((a, b) => (clientMap.get(a.clientId) || '').localeCompare(clientMap.get(b.clientId) || '')); break;
            case 'Client (Z-A)': filtered.sort((a, b) => (clientMap.get(b.clientId) || '').localeCompare(clientMap.get(a.clientId) || '')); break;
            case 'Status (A-Z)': filtered.sort((a, b) => a.status.localeCompare(b.status)); break;
            case 'Status (Z-A)': filtered.sort((a, b) => b.status.localeCompare(a.status)); break;
        }
        return filtered;
    }, [projects, searchTerm, settings.sortOption, settings.filterOption, clientMap]);

    const isColumnVisible = (id: string) => !!settings.columns.find(c => c.id === id && c.isVisible);

    const renderView = () => {
        if (displayedProjects.length === 0) return <p>No projects found.</p>;
        
        switch (settings.viewType) {
            case 'grid':
                return (
                    <div style={{...styles.projectsGrid, gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '1rem'}}>
                        {displayedProjects.map(project => (
                             <div key={project.id} style={{...styles.projectCard, padding: '1rem'}} onDoubleClick={() => user?.role === 'Admin' && handleEdit(project)}>
                                <ActionButtons onEdit={() => handleEdit(project)} onDelete={() => handleDeleteRequest(project.id)} onQrCode={() => handleQrCodeForProject(project)} />
                                <div style={styles.projectCardHeader}>
                                    <div>
                                        <h2 style={{...styles.projectTitle, fontSize: '1.1rem'}}>{project.name}</h2>
                                        {isColumnVisible('client') && <p style={{...styles.projectClient, fontSize: '0.9rem'}}>For: {clientMap.get(project.clientId) || 'N/A'}</p>}
                                    </div>
                                    {isColumnVisible('status') && <span style={{ ...styles.projectStatus, ...getStatusStyle(project.status) }}>{project.status}</span>}
                                </div>
                                {isColumnVisible('timeline') && (
                                    <div style={styles.projectTimeline}>
                                        <div style={styles.timelineBar}><div style={{...styles.timelineProgress, width: `${calculateProgress(project.startDate, project.endDate, project.status)}%`}}></div></div>
                                        <div style={styles.timelineLabels}><span>{formatDate(project.startDate)}</span><span>{formatDate(project.endDate)}</span></div>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                );
            default: // List view
                 return (
                    <div style={styles.projectsGrid}>
                        {displayedProjects.map(project => (
                            <div key={project.id} style={styles.projectCard} onDoubleClick={() => user?.role === 'Admin' && handleEdit(project)}>
                                <ActionButtons onEdit={() => handleEdit(project)} onDelete={() => handleDeleteRequest(project.id)} onQrCode={() => handleQrCodeForProject(project)} />
                                <div style={styles.projectCardHeader}>
                                    <div>
                                        {isColumnVisible('name') && <h2 style={styles.projectTitle}>{project.name}</h2>}
                                        {isColumnVisible('client') && <p style={styles.projectClient}>For: {clientMap.get(project.clientId) || 'N/A'}</p>}
                                    </div>
                                    {isColumnVisible('status') && <span style={{ ...styles.projectStatus, ...getStatusStyle(project.status) }}>{project.status}</span>}
                                </div>
                                {isColumnVisible('description') && <p style={styles.projectDescription}>{project.description}</p>}
                                {isColumnVisible('timeline') && (
                                     <div style={styles.projectTimeline}>
                                        <div style={styles.timelineBar}><div style={{...styles.timelineProgress, width: `${calculateProgress(project.startDate, project.endDate, project.status)}%`}}></div></div>
                                        <div style={styles.timelineLabels}><span>{formatDate(project.startDate)}</span><span>{formatDate(project.endDate)}</span></div>
                                    </div>
                                )}
                                <div style={{...styles.projectDetailsGrid, gridTemplateColumns: 'repeat(4, 1fr)'}}>
                                    {isColumnVisible('budget') && <div style={styles.projectDetailItem}><div style={styles.projectDetailLabel}>BUDGET</div><div style={styles.projectDetailValue}>${(project.budget || 0).toLocaleString()}</div></div>}
                                    {isColumnVisible('team') && <div style={styles.projectDetailItem}><div style={styles.projectDetailLabel}>TEAM</div><div style={styles.projectTeamList}>{(project.team || []).map(id => <span key={id} style={styles.projectTeamMember}>{staffMap.get(id) || 'Unknown'}</span>)}</div></div>}
                                </div>
                            </div>
                        ))}
                    </div>
                );
        }
    };
    
    const projectToDelete = projects.find(p => p.id === deletingProjectId);

    return (
        <div style={styles.pageContainer}>
            <header style={styles.pageHeader}>
                 <div>
                    <h1 style={styles.pageTitle}>Projects</h1>
                    <p style={styles.pageSubtitle}>A complete bio of all ongoing and completed projects.</p>
                </div>
                <div style={styles.pageHeaderActions}>
                    <button style={styles.copilotHeaderButton} onClick={() => onToggleCopilot()}>
                        <AiCopilotIcon />
                        <span>AI Copilot</span>
                    </button>
                    {user?.role === 'Admin' && (
                        <button onClick={handleAddNew} style={{...styles.settingsPageButton, ...styles.settingsButtonPrimary}}>
                            + Add New Project
                        </button>
                    )}
                </div>
            </header>

            <PageControls
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                sortOptions={['Name (A-Z)', 'Name (Z-A)', 'Client (A-Z)', 'Client (Z-A)', 'Status (A-Z)', 'Status (Z-A)', 'End Date (Soonest)', 'End Date (Latest)', 'Budget (High-Low)', 'Budget (Low-High)']}
                onSortChange={option => setSettings(s => ({ ...s, sortOption: option }))}
                filterOptions={['All', 'Planning', 'In Progress', 'Completed', 'On Hold']}
                onFilterChange={option => setSettings(s => ({ ...s, filterOption: option }))}
                onExport={(format: string) => console.log(`Exporting projects as ${format}`)}
                viewType={settings.viewType}
                setViewType={type => setSettings(s => ({ ...s, viewType: type }))}
                columnsConfig={settings.columns}
                onColumnsConfigChange={newConfig => setSettings(s => ({ ...s, columns: newConfig }))}
                currentPage={'projects'}
            />
            
            <div style={styles.pageContent}>
                {renderView()}
            </div>
            
            {isFormOpen && <AddProjectForm onClose={handleCloseForm} onSave={onSave} initialData={editingProject} clients={clients} staff={staff} onDocumentClick={onDocumentClick} />}
            <ConfirmationModal isOpen={!!deletingProjectId} title="Delete Project" message={`Delete "${projectToDelete?.name}"?`} onConfirm={handleConfirmDelete} onCancel={() => setDeletingProjectId(null)} />
        </div>
    );
});
