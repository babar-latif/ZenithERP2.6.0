import React, { useState } from 'react';
import { Task, Project, StaffMember } from '../../types';
import { styles } from '../../styles/componentStyles';

interface BulkEditTasksFormProps {
    onClose: () => void;
    onSave: (updateData: Partial<Task>) => void;
    projects: Project[];
    staff: StaffMember[];
    selectedCount: number;
}

export const BulkEditTasksForm = ({ onClose, onSave, projects, staff, selectedCount }: BulkEditTasksFormProps) => {
    const [fieldsToUpdate, setFieldsToUpdate] = useState({
        status: false,
        priority: false,
        assignedTo: false,
        dueDate: false,
        section: false,
        projectId: false,
        startDate: false,
    });
    
    const [updateData, setUpdateData] = useState<Partial<Task>>({
        status: 'To Do',
        priority: 'Medium',
        assignedTo: [],
        dueDate: '',
        section: '',
        projectId: '',
        startDate: '',
    });

    const [formState, setFormState] = useState<'idle' | 'saving' | 'success'>('idle');

    const handleFieldToggle = (field: keyof typeof fieldsToUpdate) => {
        setFieldsToUpdate(prev => ({ ...prev, [field]: !prev[field] }));
    };

    const handleValueChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setUpdateData(prev => ({ ...prev, [name]: value }));
    };
    
    const handleAssigneeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const selectedIds = Array.from(e.target.selectedOptions, option => option.value);
        setUpdateData(prev => ({ ...prev, assignedTo: selectedIds }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setFormState('saving');
        
        const finalUpdateData: Partial<Task> = {};
        for (const key in fieldsToUpdate) {
            if (fieldsToUpdate[key as keyof typeof fieldsToUpdate]) {
                (finalUpdateData as any)[key] = updateData[key as keyof typeof updateData];
            }
        }
        
        setTimeout(() => {
            onSave(finalUpdateData);
            setFormState('success');
            setTimeout(onClose, 1200);
        }, 500);
    };

    const isSubmitting = formState === 'saving' || formState === 'success';

    return (
        <div style={styles.modalBackdrop} onClick={isSubmitting ? undefined : onClose}>
            <form style={{ ...styles.formModal, width: '600px' }} onClick={e => e.stopPropagation()} onSubmit={handleSubmit}>
                <div style={styles.formHeader}>
                    <h2 style={styles.formTitle}>Bulk Edit {selectedCount} Tasks</h2>
                    <button type="button" style={styles.closeButton} onClick={onClose} aria-label="Close form" disabled={isSubmitting}>×</button>
                </div>
                <div style={styles.formBody}>
                    <div style={{ ...styles.formContent, display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        <div style={styles.bulkEditFormGrid}>
                            <input type="checkbox" checked={fieldsToUpdate.status} onChange={() => handleFieldToggle('status')} />
                            <div style={styles.settingsFormGroup}>
                                <label style={styles.settingsLabel}>Change Status</label>
                                <select name="status" style={styles.settingsInput} value={updateData.status} onChange={handleValueChange} disabled={!fieldsToUpdate.status}>
                                    <option value="To Do">To Do</option>
                                    <option value="In Progress">In Progress</option>
                                    <option value="On Hold">On Hold</option>
                                    <option value="Done">Done</option>
                                    <option value="Blocked">Blocked</option>
                                </select>
                            </div>

                            <input type="checkbox" checked={fieldsToUpdate.priority} onChange={() => handleFieldToggle('priority')} />
                            <div style={styles.settingsFormGroup}>
                                <label style={styles.settingsLabel}>Change Priority</label>
                                <select name="priority" style={styles.settingsInput} value={updateData.priority} onChange={handleValueChange} disabled={!fieldsToUpdate.priority}>
                                    <option value="Low">Low</option>
                                    <option value="Medium">Medium</option>
                                    <option value="High">High</option>
                                    <option value="Urgent">Urgent</option>
                                </select>
                            </div>
                            
                            <input type="checkbox" checked={fieldsToUpdate.projectId} onChange={() => handleFieldToggle('projectId')} />
                            <div style={styles.settingsFormGroup}>
                                <label style={styles.settingsLabel}>Change Project</label>
                                <select name="projectId" style={styles.settingsInput} value={updateData.projectId} onChange={handleValueChange} disabled={!fieldsToUpdate.projectId}>
                                     <option value="">-- Select a project --</option>
                                    {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                                </select>
                            </div>

                            <input type="checkbox" checked={fieldsToUpdate.assignedTo} onChange={() => handleFieldToggle('assignedTo')} />
                            <div style={styles.settingsFormGroup}>
                                <label style={styles.settingsLabel}>Change Assignees</label>
                                <select multiple name="assignedTo" style={{...styles.settingsInput, height: '120px'}} value={updateData.assignedTo} onChange={handleAssigneeChange} disabled={!fieldsToUpdate.assignedTo}>
                                    {staff.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                </select>
                            </div>

                            <input type="checkbox" checked={fieldsToUpdate.startDate} onChange={() => handleFieldToggle('startDate')} />
                            <div style={styles.settingsFormGroup}>
                                <label style={styles.settingsLabel}>Change Start Date</label>
                                <input type="date" name="startDate" style={styles.settingsInput} value={updateData.startDate} onChange={handleValueChange} disabled={!fieldsToUpdate.startDate}/>
                            </div>

                            <input type="checkbox" checked={fieldsToUpdate.dueDate} onChange={() => handleFieldToggle('dueDate')} />
                            <div style={styles.settingsFormGroup}>
                                <label style={styles.settingsLabel}>Change Due Date</label>
                                <input type="date" name="dueDate" style={styles.settingsInput} value={updateData.dueDate} onChange={handleValueChange} disabled={!fieldsToUpdate.dueDate}/>
                            </div>
                            
                             <input type="checkbox" checked={fieldsToUpdate.section} onChange={() => handleFieldToggle('section')} />
                            <div style={styles.settingsFormGroup}>
                                <label style={styles.settingsLabel}>Change Section</label>
                                <input list="sections" name="section" style={styles.settingsInput} value={updateData.section} onChange={handleValueChange} disabled={!fieldsToUpdate.section}/>
                                <datalist id="sections">
                                    <option value="Electric" />
                                    <option value="Hvac" />
                                    <option value="Civil" />
                                    <option value="Interior" />
                                    <option value="Furniture" />
                                    <option value="Fitout" />
                                </datalist>
                            </div>
                        </div>
                    </div>
                </div>
                <div style={styles.formFooter}>
                    <button type="button" onClick={onClose} style={{...styles.settingsPageButton, ...styles.settingsButtonOutline}} disabled={isSubmitting}>Cancel</button>
                    <button type="submit" style={{...styles.settingsPageButton, ...(formState === 'success' ? styles.settingsButtonSuccess : styles.settingsButtonPrimary)}} disabled={isSubmitting || Object.values(fieldsToUpdate).every(v => !v)}>
                        {formState === 'idle' && 'Apply Changes'}
                        {formState === 'saving' && 'Saving...'}
                        {formState === 'success' && '✓ Saved!'}
                    </button>
                </div>
            </form>
        </div>
    );
};