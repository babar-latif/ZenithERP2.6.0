import React, { useState, useEffect } from 'react';
import { Project, Client, StaffMember, ProjectDocument, PaymentMilestone } from '../../types';
import { styles } from '../../styles/componentStyles';
import { FileIcon, DeleteIcon } from '../../assets/icons';
import { calculateBusinessEndDate } from '../../utils/dateCalculations';
import { useDateFormatter } from '../../utils/formatters';


interface AddProjectFormProps {
    onClose: () => void;
    onSave: (project: Project | Omit<Project, 'id'>) => void;
    initialData?: Project;
    clients: Client[];
    staff: StaffMember[];
    onDocumentClick?: (document: ProjectDocument) => void;
}

type Tab = 'Project Bio' | 'Timeline & Schedule' | 'Financials' | 'Team & Documents' | 'Activity Log';

const getInitialState = (initialData?: Project): Omit<Project, 'id' | 'endDate' | 'logs'> => ({
    name: initialData?.name || '',
    clientId: initialData?.clientId || '',
    description: initialData?.description || '',
    location: initialData?.location || '',
    siteAddress: initialData?.siteAddress || '',
    startDate: initialData?.startDate || new Date().toISOString().split('T')[0],
    duration: initialData?.duration || 30,
    durationUnit: initialData?.durationUnit || 'Days',
    status: initialData?.status || 'Planning',
    budget: initialData?.budget || 0,
    team: initialData?.team || [],
    workingHours: initialData?.workingHours || '09:00-17:00',
    allowOvertime: initialData?.allowOvertime || false,
    documents: initialData?.documents || [],
    paymentSchedule: initialData?.paymentSchedule || [],
    nonWorkingDays: initialData?.nonWorkingDays || [],
    kanbanProgressIncrement: initialData?.kanbanProgressIncrement || 10,
    scheduleCalculation: initialData?.scheduleCalculation || 'Working Days',
});

export const AddProjectForm = ({ onClose, onSave, initialData, clients, staff, onDocumentClick }: AddProjectFormProps) => {
    const [formData, setFormData] = useState(getInitialState(initialData));
    const [formState, setFormState] = useState<'idle' | 'saving' | 'success'>('idle');
    const [activeTab, setActiveTab] = useState<Tab>('Project Bio');
    const [calculatedEndDate, setCalculatedEndDate] = useState('');
    const [newHoliday, setNewHoliday] = useState('');
    const [breakdownPercentage, setBreakdownPercentage] = useState(10);
    const isEditing = !!initialData;
    const formatDate = useDateFormatter();

    useEffect(() => {
        setFormData(getInitialState(initialData));
    }, [initialData]);

    useEffect(() => {
        const { startDate, duration, durationUnit, nonWorkingDays, scheduleCalculation } = formData;
        if (startDate && duration > 0) {
            const totalDurationInDays = durationUnit === 'Months' ? duration * 30 : duration;
            const endDate = calculateBusinessEndDate(startDate, totalDurationInDays, scheduleCalculation, nonWorkingDays);
            setCalculatedEndDate(formatDate(endDate));
        } else {
            setCalculatedEndDate('N/A');
        }
    }, [formData.startDate, formData.duration, formData.durationUnit, formData.nonWorkingDays, formData.scheduleCalculation, formatDate]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        const isCheckbox = type === 'checkbox';
        const isNumber = type === 'number';

        setFormData(prev => ({ 
            ...prev, 
            [name]: isCheckbox ? (e.target as HTMLInputElement).checked : (isNumber ? Number(value) : value)
        }));
    };
    
    const handleTeamChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const selectedIds = Array.from(e.target.selectedOptions, option => option.value);
        setFormData(prev => ({ ...prev, team: selectedIds }));
    };

    const handleDocumentUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (files && files.length > 0) {
            const newDocuments: ProjectDocument[] = Array.from(files).map(file => ({
                id: `doc_${Date.now()}_${Math.random()}`,
                name: file.name,
                url: URL.createObjectURL(file), // Create a temporary URL for preview
            }));
            setFormData(prev => ({ ...prev, documents: [...(prev.documents || []), ...newDocuments] }));
        }
    };
    
    const removeDocument = (docId: string) => {
        setFormData(prev => ({...prev, documents: prev.documents?.filter(d => d.id !== docId)}));
    };

    const handleMilestoneChange = (index: number, field: keyof PaymentMilestone, value: string | number) => {
        setFormData(prev => {
            const newSchedule = [...(prev.paymentSchedule || [])];
            const updatedMilestone = { ...newSchedule[index], [field]: field === 'id' ? value : Number(value) };
            if (field === 'name') {
                updatedMilestone.name = String(value);
            } else {
                updatedMilestone[field as 'percentage' | 'intervalDays'] = Number(value);
            }

            newSchedule[index] = updatedMilestone;
            return { ...prev, paymentSchedule: newSchedule };
        });
    };

    const addMilestone = () => {
        const newMilestone: PaymentMilestone = {
            id: `ms_${Date.now()}`,
            name: '',
            percentage: 0,
            intervalDays: 0,
        };
        setFormData(prev => ({ ...prev, paymentSchedule: [...(prev.paymentSchedule || []), newMilestone]}));
    };

    const removeMilestone = (id: string) => {
        setFormData(prev => ({ ...prev, paymentSchedule: prev.paymentSchedule?.filter(m => m.id !== id) }));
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

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setFormState('saving');
        
        setTimeout(() => {
            if (isEditing) {
                onSave({ ...initialData, ...formData });
            } else {
                onSave(formData);
            }
            setFormState('success');

            setTimeout(() => {
                onClose();
            }, 1200);
        }, 500);
    };

    const isSubmitting = formState === 'saving' || formState === 'success';
    
    const totalPercentage = (formData.paymentSchedule || []).reduce((acc, curr) => acc + (curr.percentage || 0), 0);

    const renderTabContent = () => {
        switch (activeTab) {
            case 'Project Bio':
                return (
                    <div style={{ ...styles.formGrid, gridTemplateColumns: '1fr 1fr' }}>
                        <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Project Name*</label><input type="text" name="name" style={styles.settingsInput} value={formData.name} onChange={handleChange} required disabled={isSubmitting}/></div>
                        <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Client*</label>
                            <select name="clientId" style={styles.settingsInput} value={formData.clientId} onChange={handleChange} required disabled={isSubmitting}>
                                <option value="">Select a client</option>
                                {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                        </div>
                        <div style={{...styles.settingsFormGroup, ...styles.formGridSpan2}}><label style={styles.settingsLabel}>Project Description / BIO</label><textarea name="description" style={styles.settingsInput} rows={3} value={formData.description} onChange={handleChange} disabled={isSubmitting}></textarea></div>
                        <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Location</label><input type="text" name="location" style={styles.settingsInput} value={formData.location} onChange={handleChange} disabled={isSubmitting}/></div>
                        <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Site Address</label><input type="text" name="siteAddress" style={styles.settingsInput} value={formData.siteAddress} onChange={handleChange} disabled={isSubmitting}/></div>
                         <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Project Status</label>
                            <select name="status" style={styles.settingsInput} value={formData.status} onChange={handleChange} disabled={isSubmitting}>
                                <option value="Planning">Planning</option>
                                <option value="In Progress">In Progress</option>
                                <option value="On Hold">On Hold</option>
                                <option value="Completed">Completed</option>
                            </select>
                        </div>
                    </div>
                );
            case 'Timeline & Schedule':
                return (
                     <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        <div style={{ ...styles.formGrid, gridTemplateColumns: '1fr 1fr 1fr' }}>
                            <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Start Date</label><input type="date" name="startDate" style={styles.settingsInput} value={formData.startDate} onChange={handleChange} disabled={isSubmitting}/></div>
                            <div style={{...styles.settingsFormGroup, display: 'flex', flexDirection: 'row', alignItems: 'flex-end', gap: '0.5rem'}}>
                                <div style={{flexGrow: 1}}><label style={styles.settingsLabel}>Duration*</label><input type="number" name="duration" style={styles.settingsInput} value={formData.duration} onChange={handleChange} required disabled={isSubmitting}/></div>
                                <select name="durationUnit" style={{...styles.settingsInput, flexGrow: 0, width: '100px'}} value={formData.durationUnit} onChange={handleChange} disabled={isSubmitting}>
                                    <option value="Days">Days</option>
                                    <option value="Months">Months</option>
                                </select>
                            </div>
                            <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Calculated End Date</label><input type="text" style={styles.settingsInput} value={calculatedEndDate} readOnly disabled /></div>
                            <div style={styles.settingsFormGroup}>
                                <label style={styles.settingsLabel}>Schedule Calculation</label>
                                <div style={{...styles.zoomSelector, alignSelf: 'flex-start'}}>
                                    {(['Working Days', 'Calendar Days'] as const).map(method => (
                                        <button
                                            type="button"
                                            key={method}
                                            style={formData.scheduleCalculation === method ? {...styles.zoomButton, ...styles.zoomButtonActive} : styles.zoomButton}
                                            onClick={() => setFormData(prev => ({...prev, scheduleCalculation: method}))}
                                            disabled={isSubmitting}
                                        >
                                            {method}
                                        </button>
                                    ))}
                                </div>
                                <p style={{fontSize: '0.8rem', color: '#6c757d', margin: '0.5rem 0 0 0'}}>
                                    {formData.scheduleCalculation === 'Working Days'
                                        ? 'Calculates duration based on a 6-day work week (Sunday is off).'
                                        : 'Calculates duration based on all calendar days.'}
                                </p>
                            </div>
                            <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Standard Working Hours</label><input type="text" name="workingHours" placeholder="e.g., 09:00-17:00" style={styles.settingsInput} value={formData.workingHours} onChange={handleChange} disabled={isSubmitting}/></div>
                            <div style={{...styles.settingsFormGroup, ...styles.settingsCheckboxGroup, alignSelf: 'center'}}><input type="checkbox" name="allowOvertime" id="allowOvertime" checked={formData.allowOvertime} onChange={handleChange} disabled={isSubmitting}/><label htmlFor="allowOvertime">Allow Overtime</label></div>
                        </div>
                        <div style={{ ...styles.settingsFormGroup }}>
                             <label style={styles.settingsLabel}>Kanban Progress Breakdown</label>
                             <p style={{fontSize: '0.8rem', color: '#6c757d', margin: '0 0 0.5rem 0'}}>Set the column increments for the 'In Progress' view on the Kanban board (when filtered by this project).</p>
                             <div style={{...styles.zoomSelector, alignSelf: 'flex-start'}}>
                                 {[5, 10, 25].map(p => (
                                     <button
                                         type="button"
                                         key={p}
                                         style={formData.kanbanProgressIncrement === p ? {...styles.zoomButton, ...styles.zoomButtonActive} : styles.zoomButton}
                                         onClick={() => setFormData(prev => ({...prev, kanbanProgressIncrement: p as 5 | 10 | 25}))}
                                         disabled={isSubmitting}
                                     >
                                         {p}% columns
                                     </button>
                                 ))}
                             </div>
                         </div>
                         <div style={{...styles.settingsFormGroup}}>
                             <label style={styles.settingsLabel}>Non-Working Days (Holidays, Off-days)</label>
                             <div style={styles.holidayInputContainer}>
                                 <input type="date" style={styles.settingsInput} value={newHoliday} onChange={(e) => setNewHoliday(e.target.value)} disabled={isSubmitting} />
                                 <button type="button" onClick={addHoliday} style={styles.settingsPageButton} disabled={isSubmitting || !newHoliday}>Add</button>
                             </div>
                             {(formData.nonWorkingDays?.length || 0) > 0 && (
                                <ul style={styles.holidayList}>
                                     {formData.nonWorkingDays?.map(date => (
                                         <li key={date} style={styles.holidayListItem}>
                                             <span>{formatDate(date)}</span>
                                             <button type="button" style={{...styles.removeFileButton, position: 'static', transform: 'none'}} onClick={() => removeHoliday(date)} disabled={isSubmitting}>×</button>
                                         </li>
                                     ))}
                                 </ul>
                             )}
                         </div>
                    </div>
                );
            case 'Financials':
                return (
                     <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        <div style={{ ...styles.formGrid, gridTemplateColumns: '1fr' }}>
                            <div style={styles.settingsFormGroup}>
                                <label style={styles.settingsLabel}>Total Budget</label>
                                <input type="number" name="budget" style={styles.settingsInput} value={formData.budget} onChange={handleChange} disabled={isSubmitting}/>
                            </div>
                        </div>
                         <div style={styles.settingsFormGroup}>
                            <label style={styles.settingsLabel}>Payment Schedule Breakdown</label>
                            <div style={styles.zoomSelector}>
                                {[5, 10, 25].map(p => (
                                    <button
                                        type="button"
                                        key={p}
                                        style={breakdownPercentage === p ? {...styles.zoomButton, ...styles.zoomButtonActive} : styles.zoomButton}
                                        onClick={() => setBreakdownPercentage(p)}
                                    >
                                        {p}% columns
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div>
                            <label style={{...styles.settingsLabel, marginBottom: '1rem', display: 'block'}}>Payment Schedule</label>
                            {/* ADDED: Header row for payment schedule inputs */}
                            <div style={{display: 'grid', gridTemplateColumns: '2fr 1fr 1fr auto', gap: '1rem', alignItems: 'center', marginBottom: '0.5rem', paddingRight: '44px' /* Align with delete button */}}>
                                <label style={{...styles.settingsLabel, marginBottom: 0}}>Milestone</label>
                                <label style={{...styles.settingsLabel, marginBottom: 0}}>Percentage</label>
                                <label style={{...styles.settingsLabel, marginBottom: 0}}>Days</label>
                            </div>
                            <div style={{display: 'flex', flexDirection: 'column', gap: '1rem'}}>
                                {(formData.paymentSchedule || []).map((milestone, index) => (
                                    <div key={milestone.id} style={{display: 'grid', gridTemplateColumns: '2fr 1fr 1fr auto', gap: '1rem', alignItems: 'center'}}>
                                        <input type="text" placeholder="e.g., Advance Payment" style={styles.settingsInput} value={milestone.name} onChange={e => handleMilestoneChange(index, 'name', e.target.value)} disabled={isSubmitting}/>
                                        <input type="number" placeholder="%" style={styles.settingsInput} value={milestone.percentage} onChange={e => handleMilestoneChange(index, 'percentage', e.target.value)} disabled={isSubmitting}/>
                                        <input type="number" placeholder="e.g., 30" style={styles.settingsInput} value={milestone.intervalDays} onChange={e => handleMilestoneChange(index, 'intervalDays', e.target.value)} disabled={isSubmitting}/>
                                        <button type="button" style={styles.tableActionButton} onClick={() => removeMilestone(milestone.id)} disabled={isSubmitting}>
                                            <DeleteIcon />
                                        </button>
                                    </div>
                                ))}
                            </div>
                            <button type="button" onClick={addMilestone} style={{...styles.settingsPageButton, marginTop: '1rem'}} disabled={isSubmitting}>+ Add New Milestone</button>
                            <div style={{marginTop: '1rem', textAlign: 'right', fontWeight: 600, color: totalPercentage > 100 ? '#dc3545' : 'inherit'}}>
                                Total Percentage: {totalPercentage}%
                            </div>
                        </div>
                    </div>
                );
            case 'Team & Documents':
                return (
                     <div style={{ ...styles.formGrid, gridTemplateColumns: '1fr' }}>
                         <div style={{...styles.settingsFormGroup}}><label style={styles.settingsLabel}>Assign Team</label>
                            <select multiple name="team" style={{...styles.settingsInput, height: '150px'}} value={formData.team} onChange={handleTeamChange} disabled={isSubmitting}>
                                 {staff.map(s => <option key={s.id} value={s.id}>{s.name} ({s.role})</option>)}
                            </select>
                        </div>
                            <div style={styles.settingsFormGroup}>
                            <label style={styles.settingsLabel}>Attach Documents</label>
                            <input type="file" multiple id="doc-upload" style={{display: 'none'}} onChange={handleDocumentUpload} disabled={isSubmitting}/>
                            <label htmlFor="doc-upload" style={{...styles.fileInputLabel, alignSelf: 'flex-start'}}>+ Add Files</label>
                            <div style={{marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem'}}>
                                {formData.documents?.map(doc => (
                                    <div key={doc.id} style={{...styles.genericFilePreview, cursor: 'pointer'}} onClick={() => onDocumentClick?.(doc)}>
                                        <FileIcon />
                                        <span style={styles.fileNameText}>{doc.name}</span>
                                        <button type="button" onClick={(e) => { e.stopPropagation(); removeDocument(doc.id); }} style={{...styles.removeFileButton, position: 'static', transform: 'none', marginLeft: 'auto'}} disabled={isSubmitting}>×</button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                );
            case 'Activity Log':
                if (!isEditing || !initialData?.logs?.length) {
                    return <p>No activity recorded for this project yet.</p>;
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
        }
    };


    return (
        <div style={styles.modalBackdrop} onClick={isSubmitting ? undefined : onClose}>
            <form style={{...styles.formModal, width: '800px'}} onClick={e => e.stopPropagation()} onSubmit={handleSubmit}>
                <div style={styles.formHeader}>
                    <h2 style={styles.formTitle}>{isEditing ? 'Edit Project' : 'Add New Project'}</h2>
                    <button type="button" style={styles.closeButton} onClick={onClose} aria-label="Close form" disabled={isSubmitting}>×</button>
                </div>
                <div style={styles.formBody}>
                    <div style={styles.formTabs}>
                        {(['Project Bio', 'Timeline & Schedule', 'Financials', 'Team & Documents', 'Activity Log'] as Tab[]).map(tab => (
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
                    <button type="button" onClick={onClose} style={{...styles.settingsPageButton, ...styles.settingsButtonOutline}} disabled={isSubmitting}>Cancel</button>
                    <button 
                        type="submit" 
                        style={{
                            ...styles.settingsPageButton, 
                            ...(formState === 'success' ? styles.settingsButtonSuccess : styles.settingsButtonPrimary)
                        }} 
                        disabled={isSubmitting || totalPercentage > 100}
                        title={totalPercentage > 100 ? 'Total percentage cannot exceed 100%' : ''}
                    >
                        {formState === 'idle' && (isEditing ? 'Save Changes' : 'Save Project')}
                        {formState === 'saving' && 'Saving...'}
                        {formState === 'success' && '✓ Saved!'}
                    </button>
                </div>
            </form>
        </div>
    );
};