import React, { useState, useMemo, useEffect } from 'react';
import { Task, ViewType, Project, StaffMember, ColumnConfig, KanbanView, ActivityLog, QrCodeData } from '../../types';
import { styles } from '../../styles/componentStyles';
import { useAuth } from '../../context/AuthContext';
import { AddTaskForm } from '../../components/Forms/AddTaskForm';
import { BulkAddTaskForm } from '../../components/Forms/BulkAddTaskForm';
import { ConfirmationModal } from '../../components/ConfirmationModal';
import { PersonIcon, AiCopilotIcon, EditIcon, DeleteIcon } from '../../assets/icons';
import { ActionButtons } from '../../components/ActionButtons';
import { TaskGanttChart } from '../../components/GanttChart/TaskGanttChart';
import { PageControls } from '../../components/PageControls';
import { CreateKanbanViewForm } from '../../components/Forms/CreateKanbanViewForm';
import { BulkActionBar } from '../../components/BulkActionBar';
import { BulkEditTasksForm } from '../../components/Forms/BulkEditTasksForm';
import { calculateBusinessDuration } from '../../utils/dateCalculations';

interface TasksPageProps {
    tasks: Task[];
    projects: Project[];
    staff: StaffMember[];
    onSave: (task: Task | Omit<Task, 'id'>) => void;
    onDelete: (taskId: string) => void;
    onAiPlanning: (task: Task) => void;
    onToggleCopilot: (prompt?: string) => void;
    onGenerateQrCode: (data: QrCodeData) => void;
}

const getStatusTagStyle = (status: Task['status']) => ({
    'To Do': styles.statusTagToDo, 'In Progress': styles.statusTagInProgress,
    'Done': styles.statusTagDone, 'Blocked': styles.statusTagBlocked,
    'On Hold': styles.statusTagOnHold
}[status] || {});

const getTaskPatternStyle = (status: Task['status']) => ({
    'To Do': styles.taskPatternToDo, 'In Progress': styles.taskPatternInProgress,
    'Done': styles.taskPatternDone, 'Blocked': styles.taskPatternBlocked,
    'On Hold': styles.taskPatternOnHold
}[status] || {});

const getKanbanCardStyle = (status: Task['status']) => ({
    'To Do': styles.kanbanCardToDo, 'In Progress': styles.kanbanCardInProgress,
    'Done': styles.kanbanCardDone, 'Blocked': styles.kanbanCardBlocked,
    'On Hold': styles.kanbanCardOnHold
}[status] || {});

// Consistent Color Generation Logic (from Gantt)
const colorPalette = ['#4e79a7', '#f28e2c', '#e15759', '#76b7b2', '#59a14f', '#edc949', '#af7aa1', '#ff9da7', '#9c755f', '#bab0ab'];
const stringToHash = (str: string): number => { let hash = 0; for (let i = 0; i < str.length; i++) { hash = ((hash << 5) - hash) + str.charCodeAt(i); hash |= 0; } return Math.abs(hash); };
const getTaskColor = (taskId: string): string => colorPalette[stringToHash(taskId) % colorPalette.length];


const formatDate = (dateString?: string) => dateString ? new Date(dateString).toLocaleDateString() : 'N/A';

interface PageSettings {
    viewType: ViewType;
    searchTerm: string;
    sortOption: string;
    multiFilterState: {
        status: string[];
        priority: string[];
        projectId: string[];
        assignedTo: string[];
        section: string[];
    };
    columns: ColumnConfig[];
    kanbanViews: KanbanView[];
    activeKanbanViewId: string;
}

const initialColumns: ColumnConfig[] = [
    { id: 'name', label: 'Task Name', isVisible: true, width: 250 },
    { id: 'description', label: 'Description', isVisible: false, width: 300 },
    { id: 'project', label: 'Project', isVisible: true, width: 180 },
    { id: 'section', label: 'Section', isVisible: true, width: 120 },
    { id: 'status', label: 'Status', isVisible: true, width: 120 },
    { id: 'progress', label: 'Progress', isVisible: true, width: 150 },
    { id: 'assignees', label: 'Assignees', isVisible: true, width: 150 },
    { id: 'priority', label: 'Priority', isVisible: false, width: 100 },
    { id: 'startDate', label: 'Start Date', isVisible: false, width: 120 },
    { id: 'duration', label: 'Duration (days)', isVisible: false, width: 120 },
    { id: 'dueDate', label: 'Due Date', isVisible: true, width: 120 },
    { id: 'dependencies', label: 'Dependencies', isVisible: false, width: 150 },
    { id: 'wps', label: 'WPS', isVisible: false, width: 100 },
    { id: 'boq', label: 'BOQ', isVisible: false, width: 100 },
    { id: 'actions', label: 'Actions', isVisible: true, width: 100 },
];

export const TasksPage = React.memo(({ tasks, projects, staff, onSave, onDelete, onAiPlanning, onToggleCopilot, onGenerateQrCode }: TasksPageProps) => {
    const { user } = useAuth();
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isBulkFormOpen, setIsBulkFormOpen] = useState(false);
    const [editingTask, setEditingTask] = useState<Task | undefined>(undefined);
    const [deletingTaskId, setDeletingTaskId] = useState<string | null>(null);
    const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
    const [selectedTaskIds, setSelectedTaskIds] = useState<Set<string>>(new Set());
    const [isBulkEditFormOpen, setIsBulkEditFormOpen] = useState(false);
    const [isKanbanFormOpen, setIsKanbanFormOpen] = useState(false);
    const [isProgressColumnExpanded, setIsProgressColumnExpanded] = useState(false);
    const [isGanttFullScreen, setIsGanttFullScreen] = useState(false);

    const storageKey = `zenith_erp_tasks_page_settings_${user!.id}`;

    const [settings, setSettings] = useState<PageSettings>(() => {
        try {
            const stored = localStorage.getItem(storageKey);
            if(stored) {
                const parsed = JSON.parse(stored) as PageSettings;
                const syncedColumns = initialColumns.map(initCol => {
                    const savedCol = parsed.columns.find(p => p.id === initCol.id);
                    return savedCol ? { ...initCol, isVisible: savedCol.isVisible, width: savedCol.width } : initCol;
                }).filter(c => c.id !== 'actions' || user?.role === 'Admin');
                return { ...parsed, columns: syncedColumns };
            }
        } catch(e) { console.error("Could not load tasks page settings", e); }
        return {
            viewType: 'grid',
            searchTerm: '',
            sortOption: 'Due Date (Soonest)',
            multiFilterState: { status: [], priority: [], projectId: [], assignedTo: [], section: [] },
            columns: initialColumns.filter(c => c.id !== 'actions' || user?.role === 'Admin'),
            kanbanViews: [{ id: 'status', name: 'By Status', groupBy: 'status' }],
            activeKanbanViewId: 'status'
        }
    });

    useEffect(() => {
        try {
            localStorage.setItem(storageKey, JSON.stringify(settings));
        } catch(e) { console.error("Could not save tasks page settings", e); }
    }, [settings, storageKey]);

    const handleMultiFilterChange = (newState: { [group: string]: string[] }) => {
        setSettings(s => ({
            ...s,
            multiFilterState: {
                status: newState['Status'] || [],
                priority: newState['Priority'] || [],
                projectId: newState['Project'] || [],
                assignedTo: newState['Assignee'] || [],
                section: newState['Section'] || [],
            }
        }));
    };
    
    const isFilterActive = useMemo(() => {
        return settings.searchTerm !== '' || 
               Object.values(settings.multiFilterState).some(arr => arr.length > 0);
    }, [settings.searchTerm, settings.multiFilterState]);

    const handleClearAllFilters = () => {
        setSettings(s => ({
            ...s,
            searchTerm: '',
            multiFilterState: { status: [], priority: [], projectId: [], assignedTo: [], section: [] }
        }));
    };

    const projectMap = useMemo(() => new Map(projects.map(p => [p.id, p.name])), [projects]);
    const staffMap = useMemo(() => new Map(staff.map(s => [s.id, s])), [staff]);
    const taskMap = useMemo(() => new Map(tasks.map(t => [t.id, t.name])), [tasks]);
    const projectIdMap = useMemo(() => new Map(projects.map(p => [p.name, p.id])), [projects]);
    const staffNameMap = useMemo(() => new Map(staff.map(s => [s.name, s.id])), [staff]);

    const multiFilterOptions = useMemo(() => {
        const sections = [...new Set(tasks.map(t => t.section).filter(Boolean))] as string[];
        return {
            'Status': ['To Do', 'In Progress', 'Done', 'Blocked', 'On Hold'],
            'Priority': ['Low', 'Medium', 'High', 'Urgent'],
            'Project': projects.map(p => p.name),
            'Assignee': staff.map(s => s.name),
            'Section': sections,
        }
    }, [projects, staff, tasks]);

    const kanbanProgressLevels = useMemo(() => {
        // Check if the board is filtered to a single project
        const filteredProjectNames = settings.multiFilterState.projectId || [];
        if (filteredProjectNames.length === 1) {
            const projectId = projectIdMap.get(filteredProjectNames[0]);
            if (projectId) {
                const project = projects.find(p => p.id === projectId);
                const increment = project?.kanbanProgressIncrement || 10;
                
                const levels = [];
                for (let i = 0; i < 100; i += increment) {
                    levels.push(i);
                }
                levels.push(100);
                return { levels: [...new Set(levels)], increment };
            }
        }
        
        // Default breakdown if not filtered by a single project
        return { levels: [0, 25, 50, 75, 100], increment: 25 };
    }, [settings.multiFilterState.projectId, projects, projectIdMap]);

    const handleAddNew = () => { setEditingTask(undefined); setIsFormOpen(true); };
    const handleAddBulk = () => { setIsBulkFormOpen(true); };
    const handleEdit = (task: Task) => { setEditingTask(task); setIsFormOpen(true); };
    const handleDeleteRequest = (id: string) => setDeletingTaskId(id);
    const handleConfirmDelete = () => { if (deletingTaskId) { onDelete(deletingTaskId); setDeletingTaskId(null); } };
    const handleCloseForm = () => { setIsFormOpen(false); setEditingTask(undefined); };
    const handleCloseBulkForm = () => { setIsBulkFormOpen(false); };
    
    const handleDeleteRequestFromForm = () => {
        if (editingTask) {
            handleCloseForm();
            handleDeleteRequest(editingTask.id);
        }
    };
    
    const handleDragStart = (e: React.DragEvent<HTMLDivElement>, taskId: string) => {
        if (user?.role !== 'Admin') return;
        setDraggedTaskId(taskId);
        e.dataTransfer.effectAllowed = 'move';
    };

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>, newColumnValue: string) => {
        e.preventDefault();
        if (draggedTaskId) {
            const activeView = settings.kanbanViews.find(v => v.id === settings.activeKanbanViewId);
            if (!activeView) return;
            
            const task = tasks.find(t => t.id === draggedTaskId);
            if (!task) return;
            
            let update: Partial<Task> = {};
            if (activeView.groupBy === 'assignedTo') {
                update = { assignedTo: [newColumnValue] };
            } else {
                update = { [activeView.groupBy]: newColumnValue };
            }
            
            onSave({ ...task, ...update });
            setDraggedTaskId(null);
        }
    };
    
    const handleProgressDrop = (e: React.DragEvent<HTMLDivElement>, newProgress: number) => {
        e.preventDefault();
        e.stopPropagation();
        if (draggedTaskId) {
            const task = tasks.find(t => t.id === draggedTaskId);
            if (task) { onSave({ ...task, progress: newProgress }); }
            setDraggedTaskId(null);
        }
    };
    
    const handleSaveKanbanView = (viewData: Omit<KanbanView, 'id'>) => {
        const newView: KanbanView = { ...viewData, id: `custom_${Date.now()}` };
        setSettings(s => ({ ...s, kanbanViews: [...s.kanbanViews, newView], activeKanbanViewId: newView.id }));
        setIsKanbanFormOpen(false);
    };

    const handleKanbanViewChange = (id: string) => {
        setSettings(s => ({ ...s, viewType: 'kanban', activeKanbanViewId: id }));
    };
    
    const handleSelectOne = (taskId: string) => {
        setSelectedTaskIds(prev => {
            const newSet = new Set(prev);
            if (newSet.has(taskId)) {
                newSet.delete(taskId);
            } else {
                newSet.add(taskId);
            }
            return newSet;
        });
    };

    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) setSelectedTaskIds(new Set(displayedTasks.map(t => t.id)));
        else setSelectedTaskIds(new Set());
    };
    
    const handleBulkSave = (updateData: Partial<Task>) => {
        selectedTaskIds.forEach(id => {
            const task = tasks.find(t => t.id === id);
            if (task) {
                // onSave now handles logging, so no need to construct logs here.
                onSave({ ...task, ...updateData });
            }
        });
        setIsBulkEditFormOpen(false);
        setSelectedTaskIds(new Set());
    };

    const handleBulkAddSave = (newTasks: Omit<Task, 'id'>[]) => {
        newTasks.forEach(taskData => onSave(taskData));
        setIsBulkFormOpen(false);
    };

    const handleBulkDelete = () => {
        if (window.confirm(`Are you sure you want to delete ${selectedTaskIds.size} tasks?`)) {
            selectedTaskIds.forEach(id => onDelete(id));
            setSelectedTaskIds(new Set());
        }
    };

    const handleGanttDateChange = (taskId: string, newStartDate: string, newEndDate: string) => {
        const task = tasks.find(t => t.id === taskId);
        if (task) {
            const project = projects.find(p => p.id === task.projectId);
            const projectNonWorkingDays = project?.nonWorkingDays || [];
            const taskNonWorkingDays = task.nonWorkingDays || [];
            const combinedNonWorkingDays = [...new Set([...projectNonWorkingDays, ...taskNonWorkingDays])];

            const newDuration = calculateBusinessDuration(newStartDate, newEndDate, project?.scheduleCalculation, combinedNonWorkingDays);

            onSave({
                ...task,
                startDate: newStartDate,
                dueDate: newEndDate,
                duration: newDuration,
            });
        }
    };

    const allNonWorkingDays = useMemo(() => {
        const daySet = new Set<string>();
        projects.forEach(p => {
            p.nonWorkingDays?.forEach(day => daySet.add(day));
        });
        tasks.forEach(t => {
            t.nonWorkingDays?.forEach(day => daySet.add(day));
        });
        return daySet;
    }, [projects, tasks]);


    const displayedTasks = useMemo(() => {
        let filtered = [...tasks];

        if (settings.searchTerm) {
            const lowercasedTerm = settings.searchTerm.toLowerCase();
            filtered = filtered.filter(task => 
                JSON.stringify(task).toLowerCase().includes(lowercasedTerm) ||
                (projectMap.get(task.projectId || '') || '').toLowerCase().includes(lowercasedTerm) ||
                (task.assignedTo || []).some(id => (staffMap.get(id)?.name || '').toLowerCase().includes(lowercasedTerm))
            );
        }
        
        const { status, priority, projectId, assignedTo, section } = settings.multiFilterState;
        if (status.length > 0) filtered = filtered.filter(t => status.includes(t.status));
        if (priority.length > 0) filtered = filtered.filter(t => t.priority && priority.includes(t.priority));
        if (section.length > 0) filtered = filtered.filter(t => t.section && section.includes(t.section));
        if (projectId.length > 0) {
            const selectedProjectIds = projectId.map(name => projectIdMap.get(name)).filter(Boolean);
            filtered = filtered.filter(t => t.projectId && selectedProjectIds.includes(t.projectId));
        }
        if (assignedTo.length > 0) {
            const selectedAssigneeIds = assignedTo.map(name => staffNameMap.get(name)).filter(Boolean);
            filtered = filtered.filter(t => (t.assignedTo || []).some(assigneeId => selectedAssigneeIds.includes(assigneeId)));
        }

        const priorityOrder = { 'Urgent': 4, 'High': 3, 'Medium': 2, 'Low': 1 };
        switch (settings.sortOption) {
            case 'Due Date (Soonest)': filtered.sort((a, b) => new Date(a.dueDate || 0).getTime() - new Date(b.dueDate || 0).getTime()); break;
            case 'Due Date (Latest)': filtered.sort((a, b) => new Date(b.dueDate || 0).getTime() - new Date(a.dueDate || 0).getTime()); break;
            case 'Start Date (Newest)': filtered.sort((a, b) => new Date(b.startDate || 0).getTime() - new Date(a.startDate || 0).getTime()); break;
            case 'Start Date (Oldest)': filtered.sort((a, b) => new Date(a.startDate || 0).getTime() - new Date(b.startDate || 0).getTime()); break;
            case 'Priority (High-Low)': filtered.sort((a, b) => (priorityOrder[b.priority || 'Low'] || 0) - (priorityOrder[a.priority || 'Low'] || 0)); break;
            case 'Priority (Low-High)': filtered.sort((a, b) => (priorityOrder[a.priority || 'Low'] || 0) - (priorityOrder[b.priority || 'Low'] || 0)); break;
            case 'Name (A-Z)': filtered.sort((a, b) => a.name.localeCompare(b.name)); break;
            case 'Name (Z-A)': filtered.sort((a, b) => b.name.localeCompare(a.name)); break;
            case 'Project (A-Z)': filtered.sort((a, b) => (projectMap.get(a.projectId || '') || '').localeCompare(projectMap.get(b.projectId || '') || '')); break;
            case 'Project (Z-A)': filtered.sort((a, b) => (projectMap.get(b.projectId || '') || '').localeCompare(projectMap.get(a.projectId || '') || '')); break;
            case 'Section (A-Z)': filtered.sort((a, b) => (a.section || '').localeCompare(b.section || '')); break;
            case 'Section (Z-A)': filtered.sort((a, b) => (b.section || '').localeCompare(a.section || '')); break;
            case 'Status (A-Z)': filtered.sort((a, b) => a.status.localeCompare(b.status)); break;
            case 'Status (Z-A)': filtered.sort((a, b) => b.status.localeCompare(a.status)); break;
        }

        return filtered;
    }, [tasks, settings.searchTerm, settings.sortOption, settings.multiFilterState, projectMap, staffMap, projectIdMap, staffNameMap]);

    const renderAssignees = (assigneeIds: string[] | undefined) => {
        if (!assigneeIds || assigneeIds.length === 0) return 'Unassigned';
        return (
            <div style={styles.taskCardAssignees}>
                {assigneeIds.slice(0, 3).map(id => {
                    const member = staffMap.get(id);
                    return <div key={id} style={styles.taskCardAssigneeAvatarWrapper} title={member?.name}>{member?.profilePictureUrl ? <img src={member.profilePictureUrl} alt={member.name} style={styles.taskCardAssigneeAvatar} /> : <div style={styles.taskCardAssigneeAvatar}><PersonIcon size={14} /></div>}</div>;
                })}
                {assigneeIds.length > 3 && <div style={styles.taskCardAssigneeAvatarWrapper}><div style={styles.taskCardAssigneeAvatar}>+{assigneeIds.length - 3}</div></div>}
            </div>
        );
    };

    const renderTableCell = (task: Task, columnId: string): React.ReactNode => {
        switch (columnId) {
            case 'project': return projectMap.get(task.projectId || '') || 'N/A';
            case 'status': return <span style={{...styles.statusTag, ...getStatusTagStyle(task.status)}}>{task.status}</span>;
            case 'progress':
                return (
                    <div style={{display: 'flex', alignItems: 'center', gap: '0.5rem'}}>
                        <div style={styles.progressBarContainer}>
                            <div
                                style={{
                                    ...styles.progressBarFill,
                                    ...getTaskPatternStyle(task.status),
                                    width: `${task.progress}%`
                                }}
                                role="progressbar"
                                aria-valuenow={task.progress}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-label={`Progress: ${task.progress}%`}
                            ></div>
                        </div>
                        <span style={{width: '40px', textAlign: 'right'}}>{task.progress}%</span>
                    </div>
                );
            case 'assignees': return renderAssignees(task.assignedTo);
            case 'startDate': return formatDate(task.startDate);
            case 'dueDate': return formatDate(task.dueDate);
            case 'description':
                return <span style={{ maxWidth: '250px', display: 'inline-block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={task.description}>{task.description || '—'}</span>;
            case 'duration':
                return task.duration ? `${task.duration} day(s)` : '—';
            case 'dependencies':
                if (!task.dependencies || task.dependencies.length === 0) return '—';
                const depNames = task.dependencies.map(id => taskMap.get(id) || id);
                return <span title={depNames.join(', ')}>{depNames.join(', ')}</span>;
            case 'actions':
                if (user?.role !== 'Admin') return null;
                return (
                    <div style={{display: 'flex', gap: '0.5rem'}}>
                        <button style={styles.tableActionButton} onClick={() => handleEdit(task)} title="Edit Task">
                            <EditIcon size={12} />
                        </button>
                        <button style={styles.tableActionButton} onClick={() => handleDeleteRequest(task.id)} title="Delete Task">
                            <DeleteIcon size={12} />
                        </button>
                    </div>
                );
            default:
                const cellContent = task[columnId as keyof Task];

                if (cellContent === null || cellContent === undefined) return '—';

                if (Array.isArray(cellContent)) {
                     if (cellContent.length === 0) return '—';
                     if (columnId === 'assignees') return renderAssignees(cellContent as string[]);
                     if (columnId === 'dependencies') {
                        const depNames = cellContent.map(id => taskMap.get(id) || id);
                        return <span title={depNames.join(', ')}>{depNames.join(', ')}</span>;
                     }
                     return cellContent.join(', ');
                }

                if (typeof cellContent === 'object') {
                     return JSON.stringify(cellContent);
                }

                return String(cellContent);
        }
    };
    
    const isColumnVisible = (id: string) => !!settings.columns.find(c => c.id === id && c.isVisible);
    
    const handleQrCodeForTask = (task: Task) => {
        onGenerateQrCode({
            type: 'Task',
            id: task.id,
            name: task.name
        });
    };

    const renderView = () => {
        if (displayedTasks.length === 0) return <p>No tasks found.</p>;
        switch (settings.viewType) {
            case 'gantt': return <TaskGanttChart tasks={displayedTasks} columns={settings.columns} onDateChange={handleGanttDateChange} onTaskDoubleClick={handleEdit} nonWorkingDays={allNonWorkingDays} isFullScreen={isGanttFullScreen} setIsFullScreen={setIsGanttFullScreen} projectMap={projectMap} />;
            case 'grid':
                return (
                    <div style={styles.tasksGrid}>
                        {displayedTasks.map(task => {
                            const isSelected = selectedTaskIds.has(task.id);
                            return (
                                <div key={task.id} style={{...styles.taskCard, ...(isSelected && {borderColor: 'var(--primary-color)', boxShadow: '0 0 0 2px var(--primary-color)'})}} onDoubleClick={() => user?.role === 'Admin' && handleEdit(task)}>
                                    <input type="checkbox" checked={isSelected} onChange={() => handleSelectOne(task.id)} style={styles.taskCardCheckbox} onClick={e => e.stopPropagation()} />
                                    <div style={{ ...styles.taskCardHeader, ...getTaskPatternStyle(task.status) }} />
                                    <ActionButtons onEdit={() => handleEdit(task)} onDelete={() => handleDeleteRequest(task.id)} onQrCode={() => handleQrCodeForTask(task)} />
                                    <div style={styles.taskCardBody}>
                                        {isColumnVisible('name') && <h3 style={styles.taskCardTitle}>{task.name}</h3>}
                                        {isColumnVisible('project') && <p style={{ fontSize: '0.9rem', color: '#6c757d', margin: '0 0 0.5rem 0' }}>{projectMap.get(task.projectId || '') || 'No Project'}</p>}
                                        
                                        <div style={styles.taskCardFooter}>
                                            {isColumnVisible('progress') && (
                                                <div style={styles.taskCardProgressWrapper}>
                                                    <div style={styles.progressBarContainer}>
                                                        <div
                                                            style={{
                                                                ...styles.progressBarFill,
                                                                ...getTaskPatternStyle(task.status),
                                                                width: `${task.progress}%`
                                                            }}
                                                        ></div>
                                                    </div>
                                                    <span style={{fontSize: '0.9rem'}}>{task.progress}%</span>
                                                </div>
                                            )}
                                            {isColumnVisible('assignees') && renderAssignees(task.assignedTo)}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                );
            case 'kanban':
                const activeView = settings.kanbanViews.find(v => v.id === settings.activeKanbanViewId) || settings.kanbanViews[0];
                const { groupBy } = activeView;
                
                const groupedTasks = displayedTasks.reduce((acc, task) => {
                    const key = task[groupBy as keyof Task];
                    if (Array.isArray(key)) {
                        if (key.length === 0) {
                            (acc['Unassigned'] = acc['Unassigned'] || []).push(task);
                        } else {
                            key.forEach(subKey => {
                                (acc[subKey] = acc[subKey] || []).push(task);
                            });
                        }
                    } else if (key) {
                        (acc[key as string] = acc[key as string] || []).push(task);
                    } else {
                        (acc['Uncategorized'] = acc['Uncategorized'] || []).push(task);
                    }
                    return acc;
                }, {} as Record<string, Task[]>);

                let columnOrder: string[];
                if (groupBy === 'status') columnOrder = ['To Do', 'In Progress', 'On Hold', 'Blocked', 'Done'];
                else if (groupBy === 'priority') columnOrder = ['Low', 'Medium', 'High', 'Urgent'];
                else columnOrder = Object.keys(groupedTasks).sort();
            
                return (
                    <div style={styles.kanbanBoard}>
                        {columnOrder.map(columnId => {
                            const columnTasks = groupedTasks[columnId] || [];
                            let columnTitle = columnId;
                            if (groupBy === 'projectId') columnTitle = projectMap.get(columnId) || 'Unknown Project';
                            if (groupBy === 'assignedTo') columnTitle = staffMap.get(columnId)?.name || 'Unknown User';

                            return (
                                <div 
                                    key={columnId} 
                                    style={{...styles.kanbanColumn, ...(columnId === 'In Progress' && activeView.id === 'status' && isProgressColumnExpanded ? { minWidth: '600px', flexShrink: 1, flexGrow: 1 } : {})}}
                                    onDragOver={handleDragOver}
                                    onDrop={(e) => handleDrop(e, columnId)}
                                >
                                    <div style={styles.kanbanColumnHeader}>
                                        <h3 style={styles.kanbanColumnTitle}>{columnTitle} ({columnTasks.length})</h3>
                                        {activeView.id === 'status' && columnId === 'In Progress' && (
                                            <button
                                                style={styles.kanbanColumnToggleButton}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setIsProgressColumnExpanded(p => !p);
                                                }}
                                            >
                                                {isProgressColumnExpanded ? 'Collapse' : 'Expand Progress'}
                                            </button>
                                        )}
                                    </div>
                                    <div style={styles.kanbanColumnContent}>
                                        {activeView.id === 'status' && columnId === 'In Progress' && isProgressColumnExpanded ? (
                                            <div style={styles.nestedKanbanContainer}>
                                                <div style={styles.nestedKanbanBoard}>
                                                    {kanbanProgressLevels.levels.map(level => {
                                                        const progressTasks = columnTasks.filter(t => {
                                                            if (level === 100) return t.progress === 100;
                                                            return t.progress >= level && t.progress < level + kanbanProgressLevels.increment;
                                                        });
                                                        return (
                                                            <div
                                                                key={level}
                                                                style={styles.nestedKanbanColumn}
                                                                onDragOver={handleDragOver}
                                                                onDrop={(e) => handleProgressDrop(e, level)}
                                                            >
                                                                <div style={styles.nestedKanbanColumnHeader}>
                                                                    <h4 style={styles.nestedKanbanColumnTitle}>{level}%</h4>
                                                                </div>
                                                                <div style={styles.nestedKanbanColumnContent}>
                                                                    {progressTasks.map(task => (
                                                                        <div key={task.id} draggable onDragStart={(e) => handleDragStart(e, task.id)} style={{ ...styles.kanbanCard, borderLeftColor: getTaskColor(task.id), ...getKanbanCardStyle(task.status) }}>
                                                                            <div style={styles.kanbanCardTitle}>{task.name}</div>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        ) : (
                                            columnTasks.map(task => {
                                                const isSelected = selectedTaskIds.has(task.id);
                                                return (
                                                    <div 
                                                        key={task.id} 
                                                        draggable={user?.role === 'Admin'}
                                                        onDragStart={(e) => handleDragStart(e, task.id)}
                                                        style={{
                                                            ...styles.kanbanCard, 
                                                            ...getKanbanCardStyle(task.status),
                                                            ...(draggedTaskId === task.id ? styles.kanbanCardDragging : {}),
                                                            ...(isSelected && {borderColor: 'var(--primary-color)', boxShadow: '0 0 0 2px var(--primary-color)'}),
                                                            borderLeftColor: getTaskColor(task.id),
                                                        }} 
                                                        onDoubleClick={() => user?.role === 'Admin' && handleEdit(task)}
                                                    >
                                                        <input type="checkbox" checked={isSelected} onChange={() => handleSelectOne(task.id)} style={{...styles.taskCardCheckbox, left: 'auto', right: '0.5rem', top: '0.5rem'}} onClick={e => e.stopPropagation()}/>
                                                        <div style={styles.kanbanCardTitle}>{task.name}</div>
                                                        {(isColumnVisible('project') || isColumnVisible('assignees')) && (
                                                            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.5rem'}}>
                                                                {isColumnVisible('project') ? <span style={{fontSize: '0.8rem', color: '#6c757d', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', flexShrink: 1}} title={projectMap.get(task.projectId || '')}>{projectMap.get(task.projectId || '') || ''}</span> : <span />}
                                                                {isColumnVisible('assignees') && renderAssignees(task.assignedTo)}
                                                            </div>
                                                        )}
                                                    </div>
                                                )
                                            })
                                        )}
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                );
            default: // List
                const visibleCols = settings.columns.filter(c => c.isVisible);
                return (
                    <table style={styles.table}>
                        <thead>
                            <tr style={styles.tableHeaderRow}>
                                {user?.role === 'Admin' && <th style={styles.tableCheckboxCell}><input type="checkbox" onChange={handleSelectAll} checked={displayedTasks.length > 0 && selectedTaskIds.size === displayedTasks.length} aria-label="Select all tasks"/></th>}
                                {visibleCols.map(col => <th key={col.id} style={styles.tableHeader}>{col.label}</th>)}
                            </tr>
                        </thead>
                        <tbody>
                            {displayedTasks.map(task => (
                                <tr key={task.id} style={styles.tableRow}>
                                    {user?.role === 'Admin' && <td style={styles.tableCheckboxCell}><input type="checkbox" checked={selectedTaskIds.has(task.id)} onChange={() => handleSelectOne(task.id)} aria-label={`Select task ${task.name}`} /></td>}
                                    {visibleCols.map(col => <td key={col.id} style={styles.tableCell}>{renderTableCell(task, col.id)}</td>)}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                );
        }
    };
    
    const taskToDelete = tasks.find(t => t.id === deletingTaskId);
    const isBulkActionBarVisible = selectedTaskIds.size > 0 && user?.role === 'Admin';
    const isGanttViewAndFullScreen = settings.viewType === 'gantt' && isGanttFullScreen;

    const ganttFullScreenStyle: React.CSSProperties = {
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 1000,
        backgroundColor: 'var(--background-color)',
        display: 'flex',
        flexDirection: 'column',
    };

    const pageContentStyle: React.CSSProperties = {
        ...styles.pageContent, 
        paddingTop: 0,
        paddingBottom: isBulkActionBarVisible ? '70px' : '1.5rem',
        transition: 'padding-bottom 0.3s ease-in-out'
    };

    if (isGanttViewAndFullScreen) {
        pageContentStyle.padding = '1rem 1.5rem 1.5rem';
        pageContentStyle.overflow = 'hidden';
    }

    return (
        <div style={isGanttViewAndFullScreen ? ganttFullScreenStyle : styles.pageContainer}>
            {!isGanttViewAndFullScreen && (
                <header style={styles.pageHeader}>
                    <div><h1 style={styles.pageTitle}>Tasks</h1><p style={styles.pageSubtitle}>Track and manage all work items.</p></div>
                    <div style={styles.pageHeaderActions}>
                        <button style={styles.copilotHeaderButton} onClick={() => onToggleCopilot()}>
                            <AiCopilotIcon />
                            <span>AI Copilot</span>
                        </button>
                        {user?.role === 'Admin' && (
                            <div style={{position: 'relative'}}>
                                <button onClick={handleAddNew} style={{...styles.settingsPageButton, ...styles.settingsButtonPrimary, marginRight: '0.5rem'}}>+ Add Task</button>
                                <button onClick={handleAddBulk} style={{...styles.settingsPageButton, ...styles.settingsButtonOutline}}>+ Bulk Add</button>
                            </div>
                        )}
                    </div>
                </header>
            )}

            <PageControls
                searchTerm={settings.searchTerm}
                onSearchChange={term => setSettings(s => ({ ...s, searchTerm: term }))}
                sortOptions={['Name (A-Z)', 'Name (Z-A)', 'Project (A-Z)', 'Project (Z-A)', 'Section (A-Z)', 'Section (Z-A)', 'Status (A-Z)', 'Status (Z-A)', 'Due Date (Soonest)', 'Due Date (Latest)', 'Start Date (Newest)', 'Start Date (Oldest)', 'Priority (High-Low)', 'Priority (Low-High)']}
                onSortChange={option => setSettings(s => ({ ...s, sortOption: option }))}
                multiFilterOptions={multiFilterOptions}
                multiFilterState={settings.multiFilterState}
                onMultiFilterChange={handleMultiFilterChange}
                onExport={(format: string) => console.log(`Exporting tasks as ${format}`)}
                viewType={settings.viewType}
                setViewType={type => setSettings(s => ({ ...s, viewType: type }))}
                columnsConfig={settings.columns}
                onColumnsConfigChange={newConfig => setSettings(s => ({ ...s, columns: newConfig }))}
                currentPage={'tasks'}
                kanbanViews={settings.kanbanViews}
                activeKanbanViewId={settings.activeKanbanViewId}
                onKanbanViewChange={handleKanbanViewChange}
                onAddNewKanbanView={() => setIsKanbanFormOpen(true)}
                filterOptions={[]} onFilterChange={()=>{}}
                isFilterActive={isFilterActive}
                onClearAllFilters={handleClearAllFilters}
            />

            <div style={pageContentStyle}>
                {renderView()}
            </div>
            
            {isFormOpen && <AddTaskForm
                onClose={handleCloseForm}
                onSave={onSave}
                initialData={editingTask}
                projects={projects}
                staff={staff}
                tasks={tasks}
                onDeleteRequest={editingTask ? handleDeleteRequestFromForm : undefined}
            />}
            {isBulkFormOpen && <BulkAddTaskForm
                onClose={handleCloseBulkForm}
                onSave={handleBulkAddSave}
                projects={projects}
                staff={staff}
            />}
            {isBulkEditFormOpen && (
                <BulkEditTasksForm
                    onClose={() => setIsBulkEditFormOpen(false)}
                    onSave={handleBulkSave}
                    projects={projects}
                    staff={staff}
                    selectedCount={selectedTaskIds.size}
                />
            )}
            {isKanbanFormOpen && <CreateKanbanViewForm 
                onClose={() => setIsKanbanFormOpen(false)}
                onSave={handleSaveKanbanView}
                onToggleCopilot={onToggleCopilot}
            />}
            <ConfirmationModal isOpen={!!deletingTaskId} title="Delete Task" message={`Delete "${taskToDelete?.name}"?`} onConfirm={handleConfirmDelete} onCancel={() => setDeletingTaskId(null)} />

            <div style={{
                ...styles.persistentBulkActionBar,
                ...(isBulkActionBarVisible ? styles.persistentBulkActionBarVisible : {})
            }}>
                <BulkActionBar
                    count={selectedTaskIds.size}
                    onEdit={() => setIsBulkEditFormOpen(true)}
                    onDelete={handleBulkDelete}
                    onClear={() => setSelectedTaskIds(new Set())}
                />
            </div>
        </div>
    );
});
