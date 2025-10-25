import React, { useState, useMemo } from 'react';
import { Task, Project, StaffMember } from '../../types';
import { styles } from '../../styles/componentStyles';

interface BulkAddTaskFormProps {
    onClose: () => void;
    onSave: (tasks: Omit<Task, 'id'>[]) => void;
    projects: Project[];
    staff: StaffMember[];
}

interface BulkTaskRow {
    id: string;
    name: string;
    description: string;
}

interface CommonFields {
    projectId: string;
    startDate: string;
    duration: number;
    section: string;
    assignedTo: string[];
}

const defaultRow: Omit<BulkTaskRow, 'id'> = {
    name: '',
    description: '',
};

const defaultCommon: CommonFields = {
    projectId: '',
    startDate: new Date().toISOString().split('T')[0],
    duration: 1,
    section: '',
    assignedTo: [],
};

export const BulkAddTaskForm = ({ onClose, onSave, projects, staff }: BulkAddTaskFormProps) => {
    const [activeTab, setActiveTab] = useState<'common' | 'tasks'>('common');
    const [commonFields, setCommonFields] = useState<CommonFields>(defaultCommon);
    const [rows, setRows] = useState<BulkTaskRow[]>([
        { id: '1', ...defaultRow },
        { id: '2', ...defaultRow },
        { id: '3', ...defaultRow },
    ]);
    const [formState, setFormState] = useState<'idle' | 'saving' | 'success'>('idle');

    const projectMap = useMemo(() => new Map(projects.map(p => [p.id, p.name])), [projects]);
    const staffMap = useMemo(() => new Map(staff.map(s => [s.id, s.name])), [staff]);

    const addRow = () => {
        const newId = (rows.length + 1).toString();
        setRows(prev => [...prev, { id: newId, ...defaultRow }]);
    };

    const removeRow = (id: string) => {
        if (rows.length > 1) {
            setRows(prev => prev.filter(r => r.id !== id));
        }
    };

    const updateRow = (id: string, field: keyof BulkTaskRow, value: any) => {
        setRows(prev => prev.map(row =>
            row.id === id ? { ...row, [field]: value } : row
        ));
    };

    const updateCommonField = (field: keyof CommonFields, value: any) => {
        setCommonFields(prev => ({ ...prev, [field]: value }));
    };

    const handleMultiSelectChange = (selectedIds: string[]) => {
        updateCommonField('assignedTo', selectedIds);
    };

    const handlePaste = (e: React.ClipboardEvent) => {
        if (isSubmitting) return;

        e.preventDefault();
        const pastedData = e.clipboardData.getData('text/plain');
        const lines = pastedData.split('\n').filter(line => line.trim() !== '');

        const newRows: BulkTaskRow[] = [];
        lines.forEach((line, index) => {
            const columns = line.split('\t');
            const name = columns[0]?.trim() || '';
            const description = columns[1]?.trim() || '';
            if (name) {
                const newId = `${Date.now()}-${index}`;
                newRows.push({ id: newId, name, description });
            }
        });

        if (newRows.length > 0) {
            setRows(prev => [...prev, ...newRows]);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setFormState('saving');

        // Validate required fields
        if (!commonFields.projectId || !commonFields.startDate) {
            alert('Project and Start Date are required.');
            setFormState('idle');
            return;
        }

        // Calculate due date from start date + duration
        let dueDateString = commonFields.startDate;
        try {
            const startDate = new Date(commonFields.startDate);
            const dueDate = new Date(startDate);
            dueDate.setDate(startDate.getDate() + commonFields.duration - 1);
            if (!isNaN(dueDate.getTime())) {
                dueDateString = dueDate.toISOString().split('T')[0];
            }
        } catch (error) {
            // Keep default startDate if calculation fails
        }

        // Filter out empty rows and validate
        const validTasks = rows
            .filter(row => row.name.trim() !== '')
            .map((row, index) => ({
                name: row.name.trim(),
                description: row.description.trim(),
                progress: 0,
                status: 'To Do' as Task['status'],
                projectId: commonFields.projectId,
                assignedTo: commonFields.assignedTo,
                startDate: commonFields.startDate,
                dueDate: dueDateString,
                duration: commonFields.duration,
                wps: '',
                boq: '',
                priority: 'Medium' as Task['priority'],
                section: commonFields.section,
                reminder: { email: false, whatsapp: false, sms: false, inApp: true },
                nonWorkingDays: [],
                dependencies: [],
            }));

        if (validTasks.length === 0) {
            alert('Please enter at least one task name.');
            setFormState('idle');
            return;
        }

        setTimeout(() => {
            onSave(validTasks);
            setFormState('success');

            setTimeout(() => {
                onClose();
            }, 1200);
        }, 500);
    };

    const isSubmitting = formState === 'saving' || formState === 'success';

    const renderCommonTab = () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ ...styles.formGrid, gridTemplateColumns: '1fr 1fr 1fr', gap: '1.5rem', alignItems: 'start' }}>
                <div style={styles.settingsFormGroup}>
                    <label style={styles.settingsLabel}>Project *</label>
                    <select
                        value={commonFields.projectId}
                        onChange={(e) => updateCommonField('projectId', (e.target as HTMLSelectElement).value)}
                        style={styles.settingsInput}
                        disabled={isSubmitting}
                        required
                    >
                        <option value="">Select a project</option>
                        {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                </div>
                <div style={styles.settingsFormGroup}>
                    <label style={styles.settingsLabel}>Start Date *</label>
                    <input
                        type="date"
                        value={commonFields.startDate}
                        onChange={(e) => updateCommonField('startDate', (e.target as HTMLInputElement).value)}
                        style={styles.settingsInput}
                        disabled={isSubmitting}
                        required
                    />
                </div>
                <div style={styles.settingsFormGroup}>
                    <label style={styles.settingsLabel}>Duration (Working Days) *</label>
                    <input
                        type="number"
                        value={commonFields.duration}
                        onChange={(e) => updateCommonField('duration', parseInt((e.target as HTMLInputElement).value) || 1)}
                        style={styles.settingsInput}
                        min="1"
                        disabled={isSubmitting}
                        required
                    />
                </div>
                <div style={styles.settingsFormGroup}>
                    <label style={styles.settingsLabel}>Section</label>
                    <input
                        type="text"
                        value={commonFields.section}
                        onChange={(e) => updateCommonField('section', (e.target as HTMLInputElement).value)}
                        style={styles.settingsInput}
                        placeholder="Section"
                        disabled={isSubmitting}
                    />
                </div>
                <div style={{...styles.settingsFormGroup, gridColumn: 'span 2'}}>
                    <label style={styles.settingsLabel}>Assigned To</label>
                    <select
                        multiple
                        value={commonFields.assignedTo}
                        onChange={(e) => {
                            const selected = Array.from((e.target as HTMLSelectElement).selectedOptions, opt => opt.value);
                            handleMultiSelectChange(selected);
                        }}
                        style={{...styles.settingsInput, height: '100px'}}
                        disabled={isSubmitting}
                    >
                        {staff.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                </div>
            </div>
        </div>
    );

    const renderTasksTab = () => (
        <div style={{padding: '1rem'}}>
            <div style={{marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                <p style={{margin: 0, color: '#666'}}>Enter task details. Project, dates, and assignments will be applied from the Common tab. You can paste Excel data (tab-separated) to add multiple tasks at once.</p>
                <button type="button" onClick={addRow} style={styles.settingsPageButton} disabled={isSubmitting}>+ Add Row</button>
            </div>

            <div style={{overflowX: 'auto'}}>
                <table style={{...styles.table, width: '100%', minWidth: '600px'}} onPaste={handlePaste}>
                    <thead>
                        <tr style={styles.tableHeaderRow}>
                            <th style={{...styles.tableHeader, width: '40px'}}>#</th>
                            <th style={{...styles.tableHeader, minWidth: '200px'}}>Task Name*</th>
                            <th style={{...styles.tableHeader, minWidth: '300px'}}>Description</th>
                            <th style={{...styles.tableHeader, width: '60px'}}>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row, index) => (
                            <tr key={row.id} style={styles.tableRow}>
                                <td style={styles.tableCell}>{index + 1}</td>
                        <td style={styles.tableCell}>
                                    <input
                                        type="text"
                                        value={row.name}
                                        onChange={(e) => updateRow(row.id, 'name', (e.target as HTMLInputElement).value)}
                                        style={{...styles.settingsInput, width: '100%'}}
                                        placeholder="Enter task name"
                                        disabled={isSubmitting}
                                    />
                                </td>
                                <td style={styles.tableCell}>
                                    <input
                                        type="text"
                                        value={row.description}
                                        onChange={(e) => updateRow(row.id, 'description', (e.target as HTMLInputElement).value)}
                                        style={{...styles.settingsInput, width: '100%'}}
                                        placeholder="Task description"
                                        disabled={isSubmitting}
                                    />
                                </td>
                                <td style={styles.tableCell}>
                                    <button
                                        type="button"
                                        onClick={() => removeRow(row.id)}
                                        style={{...styles.tableActionButton, color: '#dc3545'}}
                                        disabled={isSubmitting || rows.length <= 1}
                                        title="Remove row"
                                    >
                                        ×
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );

    return (
        <div style={styles.modalBackdrop} onClick={isSubmitting ? undefined : onClose}>
            <form style={{...styles.formModal, width: '700px'}} onClick={e => e.stopPropagation()} onSubmit={handleSubmit}>
                <div style={styles.formHeader}>
                    <h2 style={styles.formTitle}>Add Bulk Tasks</h2>
                    <button type="button" style={styles.closeButton} onClick={onClose} aria-label="Close form" disabled={isSubmitting}>×</button>
                </div>
                <div style={styles.formBody}>
                    <div style={styles.formTabs}>
                        {(['common', 'tasks'] as const).map(tab => (
                            <button
                                type="button"
                                key={tab}
                                style={{ ...styles.formTab, ...(activeTab === tab ? styles.formTabActive : {}) }}
                                onClick={() => setActiveTab(tab)}
                                disabled={isSubmitting}
                            >{tab === 'common' ? 'Common Info' : 'Task Details'}</button>
                        ))}
                    </div>
                    <div style={styles.formContent}>
                        {activeTab === 'common' ? renderCommonTab() : renderTasksTab()}
                    </div>
                </div>
                <div style={styles.formFooter}>
                    <button type="button" onClick={onClose} style={{...styles.settingsPageButton, ...styles.settingsButtonOutline}} disabled={isSubmitting}>Cancel</button>
                    <button
                        type="submit"
                        style={{
                            ...styles.settingsPageButton,
                            ...(formState === 'success' ? styles.settingsButtonSuccess : styles.settingsButtonPrimary)
                        }}
                        disabled={isSubmitting}
                    >
                        {formState === 'idle' && `Save ${rows.filter(r => r.name.trim()).length} Tasks`}
                        {formState === 'saving' && 'Saving...'}
                        {formState === 'success' && '✓ Saved!'}
                    </button>
                </div>
            </form>
        </div>
    );
};
