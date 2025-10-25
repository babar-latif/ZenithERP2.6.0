import React, { useState, useEffect, useMemo } from 'react';
import { Task, Project, StaffMember } from '../../types';
import { styles } from '../../styles/componentStyles';
import { calculateBusinessEndDate } from '../../utils/dateCalculations';

interface AddTaskFormProps {
    onClose: () => void;
    onSave: (task: Task | Omit<Task, 'id'>) => void;
    initialData?: Task;
    projects: Project[];
    staff: StaffMember[];
    tasks: Task[];
    onDeleteRequest?: () => void;
}

const getInitialState = (initialData?: Task): Omit<Task, 'id' | 'logs'> => ({
    name: initialData?.name || '',
    description: initialData?.description || '',
    progress: initialData?.progress || 0,
    status: initialData?.status || 'To Do',
    projectId: initialData?.projectId || '',
    assignedTo: initialData?.assignedTo || [],
    startDate: initialData?.startDate || new Date().toISOString().split('T')[0],
    dueDate: initialData?.dueDate || '',
    duration: initialData?.duration || 1,
    wps: initialData?.wps || '',
    boq: initialData?.boq || '',
    priority: initialData?.priority || 'Medium',
    section: initialData?.section || '',
    reminder: initialData?.reminder || { email: false, whatsapp: false, sms: false, inApp: true },
    nonWorkingDays: initialData?.nonWorkingDays || [],
    dependencies: initialData?.dependencies || [],
});

type Tab = 'Details' | 'Activity Log';

export const AddTaskForm = ({ onClose, onSave, initialData, projects, staff, tasks, onDeleteRequest }: AddTaskFormProps) => {
    const [formData, setFormData] = useState(getInitialState(initialData));
    const [formState, setFormState] = useState<'idle' | 'saving' | 'success'>('idle');
    const [calculatedDueDate, setCalculatedDueDate] = useState('');
    const [activeTab, setActiveTab] = useState<Tab>('Details');
    const [newHoliday, setNewHoliday] = useState('');
    const isEditing = !!initialData;
    
    // State for managing sections
    const allSections = useMemo(() => {
        const sectionsFromTasks = tasks.map(t => t.section).filter(Boolean) as string[];
        // Use a standard set of sections for consistency, plus any already existing sections not in the standard list.
        return [...new Set([...sectionsFromTasks, 'Civil', 'Electric', 'Furniture', 'Fitout', 'OFM'])].sort();
    }, [tasks]);
    const [customSections, setCustomSections] = useState<string[]>([]);
    const [isAddingSection, setIsAddingSection] = useState(false);
    const [newSectionValue, setNewSectionValue] = useState('');

    const taskMap = useMemo(() => new Map(tasks.map(t => [t.id, t.name])), [tasks]);

    const availableDependencies = useMemo(() => {
        const currentDependencies = new Set(formData.dependencies || []);
        // A task cannot depend on itself
        const selfId = initialData?.id;
        return tasks.filter(t => t.id !== selfId && !currentDependencies.has(t.id));
    }, [tasks, initialData, formData.dependencies]);

    useEffect(() => {
        setFormData(getInitialState(initialData));
    }, [initialData]);

    useEffect(() => {
        const { startDate, duration, nonWorkingDays, projectId } = formData;
        if (startDate && duration && duration > 0) {
            const project = projects.find(p => p.id === projectId);
            const projectNonWorkingDays = project?.nonWorkingDays || [];
            const combinedNonWorkingDays = [...new Set([...projectNonWorkingDays, ...(nonWorkingDays || [])])];
            const endDate = calculateBusinessEndDate(startDate, duration, project?.scheduleCalculation, combinedNonWorkingDays);
            setCalculatedDueDate(new Date(endDate).toLocaleDateString('en-CA'));
        } else {
            setCalculatedDueDate('N/A');
        }
    }, [formData.startDate, formData.duration, formData.nonWorkingDays, formData.projectId, projects]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'number' ? Number(value) : value
        }));
    };

    const handleMultiSelectChange = (e: React.ChangeEvent<HTMLSelectElement>, field: 'assignedTo') => {
        const selectedIds = Array.from(e.target.selectedOptions, option => option.value);
        setFormData(prev => ({ ...prev, [field]: selectedIds }));
    };

    const handleAddDependency = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const selectedId = e.target.value;
        if (selectedId && !formData.dependencies?.includes(selectedId)) {
            setFormData(prev => ({
                ...prev,
                dependencies: [...(prev.dependencies || []), selectedId]
            }));
        }
    };
    
    const handleRemoveDependency = (idToRemove: string) => {
        setFormData(prev => ({
            ...prev,
            dependencies: (prev.dependencies || []).filter(id => id !== idToRemove)
        }));
    };
    
    const handleReminderChange = (channel: keyof NonNullable<Task['reminder']>) => {
        setFormData(prev => {
            const currentReminders = prev.reminder || { email: false, whatsapp: false, sms: false, inApp: false };
            return {
                ...prev,
                reminder: {
                    ...currentReminders,
                    [channel]: !currentReminders[channel]
                }
            };
        });
    };
    
    const addHoliday = () => {
        if (newHoliday && !formData.nonWorkingDays?.includes(newHoliday)) {
            const updatedHolidays = [...(formData.nonWorkingDays || []), newHoliday].sort();
            setFormData(prev => ({ ...prev, nonWorkingDays: updatedHolidays }));
            setNewHoliday('');
        }
    };

    const removeHoliday = (dateToRemove: string) => {
        setFormData(prev => ({
            ...prev,
            nonWorkingDays: prev.nonWorkingDays?.filter(d => d !== dateToRemove)
        }));
    };
    
    const handleAddNewSection = () => {
        if (newSectionValue && !allSections.includes(newSectionValue) && !customSections.includes(newSectionValue)) {
            setCustomSections(prev => [...prev, newSectionValue]);
            setFormData(prev => ({ ...prev, section: newSectionValue }));
            setNewSectionValue('');
            setIsAddingSection(false);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setFormState('saving');

        const { startDate, duration, nonWorkingDays, projectId } = formData;
        const project = projects.find(p => p.id === projectId);
        const projectNonWorkingDays = project?.nonWorkingDays || [];
        const taskNonWorkingDays = nonWorkingDays || [];
        const combinedNonWorkingDays = [...new Set([...projectNonWorkingDays, ...taskNonWorkingDays])];
        
        const finalDueDate = calculateBusinessEndDate(startDate, duration || 1, project?.scheduleCalculation, combinedNonWorkingDays);
        const dataToSave = { ...formData, dueDate: finalDueDate };
        
        setTimeout(() => {
            onSave(isEditing ? { ...initialData, ...dataToSave } : dataToSave);
            setFormState('success');

            setTimeout(() => {
                onClose();
            }, 1200);
        }, 500);
    };

    const isSubmitting = formState === 'saving' || formState === 'success';

    const renderTabContent = () => {
        switch (activeTab) {
            case 'Activity Log':
                if (!isEditing || !initialData?.logs?.length) {
                    return <p>No activity recorded for this task yet.</p>;
                }
                const sortedLogs = [...initialData.logs].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
                return (
                    <div style={styles.activityLogContainer}>
                        {sortedLogs.map((log, index) => (
                            <div key={index} style={styles.activityLogItem}>
                                <span style={styles.activityLogTimestamp}>
                                    {new Date(log.timestamp).toLocaleString()} by <strong>{log.actor}</strong>
                                </span>
                                <p style={styles.activityLogChange}>{log.change}</p>
                            </div>
                        ))}
                    </div>
                );
            case 'Details':
            default:
                return (
                     <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Task Name*</label><input type="text" name="name" style={styles.settingsInput} value={formData.name} onChange={handleChange} required disabled={isSubmitting}/></div>
                        <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Description</label><textarea name="description" style={styles.settingsInput} rows={3} value={formData.description} onChange={handleChange} disabled={isSubmitting}></textarea></div>
                        
                        <div style={{ ...styles.formGrid, gridTemplateColumns: '1fr 1fr 1fr', gap: '1.5rem', alignItems: 'start' }}>
                            <div style={styles.settingsFormGroup}>
                                <label style={styles.settingsLabel}>Project</label>
                                <select name="projectId" style={styles.settingsInput} value={formData.projectId} onChange={handleChange} disabled={isSubmitting}>
                                    <option value="">Select a project</option>
                                    {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                                </select>
                            </div>
                            <div style={styles.settingsFormGroup}>
                                <label style={styles.settingsLabel}>Section</label>
                                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                    <select name="section" style={{...styles.settingsInput, flexGrow: 1}} value={formData.section} onChange={handleChange} disabled={isSubmitting}>
                                        <option value="">Select Section</option>
                                        {[...new Set([...allSections, ...customSections])].sort().map(s => <option key={s} value={s}>{s}</option>)}
                                    </select>
                                    <button type="button" onClick={() => setIsAddingSection(p => !p)} style={{...styles.settingsPageButton, flexShrink: 0}}>{isAddingSection ? '−' : '+'}</button>
                                </div>
                                {isAddingSection && (
                                    <div style={{...styles.holidayInputContainer, marginTop: '0.5rem'}}>
                                        <input type="text" value={newSectionValue} onChange={(e) => setNewSectionValue(e.target.value)} placeholder="New section name" style={styles.settingsInput} />
                                        <button type="button" onClick={handleAddNewSection} style={styles.settingsPageButton}>Add</button>
                                    </div>
                                )}
                            </div>
                            <div style={styles.settingsFormGroup}>
                                <label style={styles.settingsLabel} title="A task divided into multiple sub-tasks to complete one item from the BOQ.">
                                    WBS (Work Breakdown Structure)
                                </label>
                                <input type="text" name="wps" style={styles.settingsInput} value={formData.wps} onChange={handleChange} disabled={isSubmitting} placeholder="e.g., PROJ-1.1.2"/>
                            </div>
                            <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>BOQ (S.NO)</label><input type="text" name="boq" style={styles.settingsInput} value={formData.boq} onChange={handleChange} disabled={isSubmitting}/></div>
                            <div style={{...styles.settingsFormGroup, gridColumn: 'span 3'}}>
                                <label style={styles.settingsLabel}>Assign To</label>
                                <select multiple name="assignedTo" style={{...styles.settingsInput, height: '100px'}} value={formData.assignedTo} onChange={(e) => handleMultiSelectChange(e, 'assignedTo')} disabled={isSubmitting}>
                                    {staff.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                </select>
                            </div>
                            <div style={{...styles.settingsFormGroup, gridColumn: 'span 3'}}>
                                <label style={styles.settingsLabel}>Dependencies (Must finish before this task)</label>
                                <div style={styles.dependencyPillContainer}>
                                    {(formData.dependencies || []).map(depId => (
                                        <div key={depId} style={styles.dependencyPill}>
                                            <span>{taskMap.get(depId) || depId}</span>
                                            <button 
                                                type="button" 
                                                style={styles.dependencyPillRemove} 
                                                onClick={() => handleRemoveDependency(depId)}
                                                disabled={isSubmitting}
                                            >×</button>
                                        </div>
                                    ))}
                                </div>
                                <select 
                                    style={{...styles.settingsInput, marginTop: '0.5rem'}} 
                                    value=""
                                    onChange={handleAddDependency} 
                                    disabled={isSubmitting}
                                >
                                    <option value="">+ Add a dependency...</option>
                                    {availableDependencies.map(t => <option key={t.id} value={t.id}>{t.name} ({t.id})</option>)}
                                </select>
                            </div>
                        </div>

                        <div style={{ ...styles.formGrid, gridTemplateColumns: '1fr 1fr 1fr', gap: '1.5rem' }}>
                            <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Start Date</label><input type="date" name="startDate" style={styles.settingsInput} value={formData.startDate} onChange={handleChange} disabled={isSubmitting}/></div>
                            <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Duration (Working Days)</label><input type="number" name="duration" style={styles.settingsInput} value={formData.duration} onChange={handleChange} min="1" disabled={isSubmitting}/></div>
                            <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Due Date</label><input type="text" style={styles.settingsInput} value={calculatedDueDate} readOnly disabled /></div>
                            <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Priority</label>
                                <select name="priority" style={styles.settingsInput} value={formData.priority} onChange={handleChange} disabled={isSubmitting}>
                                    <option value="Low">Low</option>
                                    <option value="Medium">Medium</option>
                                    <option value="High">High</option>
                                    <option value="Urgent">Urgent</option>
                                </select>
                            </div>
                            <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Status</label>
                                <select name="status" style={styles.settingsInput} value={formData.status} onChange={handleChange} disabled={isSubmitting}>
                                    <option value="To Do">To Do</option>
                                    <option value="In Progress">In Progress</option>
                                    <option value="On Hold">On Hold</option>
                                    <option value="Done">Done</option>
                                    <option value="Blocked">Blocked</option>
                                </select>
                            </div>
                        </div>
                        <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Progress ({formData.progress}%)</label><input type="range" name="progress" min="0" max="100" step="5" style={{...styles.settingsInput, padding: '0'}} value={formData.progress} onChange={handleChange} disabled={isSubmitting}/></div>
                        
                         <div style={styles.settingsFormGroup}>
                            <label style={styles.settingsLabel}>Set Reminder</label>
                            <div style={styles.formCheckboxGroup}>
                                {(['email', 'whatsapp', 'sms', 'inApp'] as const).map(channel => (
                                    <div key={channel} style={styles.settingsCheckboxItem}>
                                        <input type="checkbox" id={`reminder-${channel}`} checked={formData.reminder?.[channel]} onChange={() => handleReminderChange(channel)} disabled={isSubmitting}/>
                                        <label htmlFor={`reminder-${channel}`}>{channel.charAt(0).toUpperCase() + channel.slice(1)}</label>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div style={{...styles.settingsFormGroup}}>
                             <label style={styles.settingsLabel}>Non-Working Days (Task-specific pause days)</label>
                             <div style={styles.holidayInputContainer}>
                                 <input type="date" style={styles.settingsInput} value={newHoliday} onChange={(e) => setNewHoliday(e.target.value)} disabled={isSubmitting} />
                                 <button type="button" onClick={addHoliday} style={styles.settingsPageButton} disabled={isSubmitting || !newHoliday}>Add</button>
                             </div>
                             {(formData.nonWorkingDays?.length || 0) > 0 && (
                                 <ul style={styles.holidayList}>
                                     {formData.nonWorkingDays?.map(date => (
                                         <li key={date} style={styles.holidayListItem}>
                                             <span>{date}</span>
                                             <button type="button" style={{...styles.removeFileButton, position: 'static', transform: 'none'}} onClick={() => removeHoliday(date)} disabled={isSubmitting}>×</button>
                                         </li>
                                     ))}
                                 </ul>
                             )}
                         </div>
                    </div>
                );
        }
    };

    return (
        <div style={styles.modalBackdrop} onClick={isSubmitting ? undefined : onClose}>
            <form style={{...styles.formModal, width: '700px'}} onClick={e => e.stopPropagation()} onSubmit={handleSubmit}>
                <div style={styles.formHeader}>
                    <h2 style={styles.formTitle}>{isEditing ? 'Edit Task' : 'Add New Task'}</h2>
                    <button type="button" style={styles.closeButton} onClick={onClose} aria-label="Close form" disabled={isSubmitting}>×</button>
                </div>
                <div style={styles.formBody}>
                    <div style={styles.formTabs}>
                        {(['Details', 'Activity Log'] as Tab[]).map(tab => (
                            <button
                                type="button"
                                key={tab}
                                style={{ ...styles.formTab, ...(activeTab === tab ? styles.formTabActive : {}) }}
                                onClick={() => setActiveTab(tab)}
                                disabled={(tab === 'Activity Log' && !isEditing) || isSubmitting}
                            >{tab}</button>
                        ))}
                    </div>
                    <div style={styles.formContent}>
                        {renderTabContent()}
                    </div>
                </div>
                <div style={styles.formFooter}>
                    {isEditing && (
                        <button
                            type="button"
                            onClick={onDeleteRequest}
                            style={{...styles.settingsPageButton, ...styles.settingsButtonDanger, marginRight: 'auto'}}
                            disabled={isSubmitting}
                        >
                            Delete Task
                        </button>
                    )}
                    <button type="button" onClick={onClose} style={{...styles.settingsPageButton, ...styles.settingsButtonOutline}} disabled={isSubmitting}>Cancel</button>
                    <button 
                        type="submit" 
                        style={{
                            ...styles.settingsPageButton, 
                            ...(formState === 'success' ? styles.settingsButtonSuccess : styles.settingsButtonPrimary)
                        }} 
                        disabled={isSubmitting}
                    >
                        {formState === 'idle' && (isEditing ? 'Save Changes' : 'Save Task')}
                        {formState === 'saving' && 'Saving...'}
                        {formState === 'success' && '✓ Saved!'}
                    </button>
                </div>
            </form>
        </div>
    );
};