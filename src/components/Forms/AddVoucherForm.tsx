import React, { useState, useEffect } from 'react';
import { Voucher, Project, ActivityLog } from '../../types';
import { styles } from '../../styles/componentStyles';

interface AddVoucherFormProps {
    onClose: () => void;
    onSave: (voucher: Voucher | Omit<Voucher, 'id'>) => void;
    initialData?: Voucher;
    projects: Project[];
}

const getInitialState = (initialData?: Voucher): Omit<Voucher, 'id' | 'logs'> => ({
    voucherNumber: initialData?.voucherNumber || '',
    projectId: initialData?.projectId || '',
    payeeName: initialData?.payeeName || '',
    amount: initialData?.amount || 0,
    date: initialData?.date || new Date().toISOString().split('T')[0],
    description: initialData?.description || '',
    status: initialData?.status || 'Pending',
});

type Tab = 'Voucher Details' | 'Activity Log';

export const AddVoucherForm = ({ onClose, onSave, initialData, projects }: AddVoucherFormProps) => {
    const [formData, setFormData] = useState(getInitialState(initialData));
    const [formState, setFormState] = useState<'idle' | 'saving' | 'success'>('idle');
    const [activeTab, setActiveTab] = useState<Tab>('Voucher Details');
    const isEditing = !!initialData;

    useEffect(() => {
        setFormData(getInitialState(initialData));
    }, [initialData]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        setFormData(prev => ({ 
            ...prev, 
            [name]: type === 'number' ? Number(value) : value 
        }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setFormState('saving');
        
        setTimeout(() => {
            const dataToSave = isEditing ? { ...initialData, ...formData } : formData;
            onSave(dataToSave);
            setFormState('success');
            
            setTimeout(onClose, 1200);
        }, 500);
    };
    
    const isSubmitting = formState === 'saving' || formState === 'success';

    const renderTabContent = () => {
        switch (activeTab) {
            case 'Activity Log':
                if (!isEditing || !initialData?.logs?.length) {
                    return <p>No activity recorded for this voucher yet.</p>;
                }
                const sortedLogs = [...initialData.logs].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
                return (
                    <div style={styles.activityLogContainer}>
                        {sortedLogs.map((log: ActivityLog, index: number) => (
                            <div key={index} style={styles.activityLogItem}>
                                <span style={styles.activityLogTimestamp}>
                                    {new Date(log.timestamp).toLocaleString()} by <strong>{log.actor}</strong>
                                </span>
                                <p style={styles.activityLogChange}>{log.change}</p>
                            </div>
                        ))}
                    </div>
                );
            case 'Voucher Details':
            default:
                return (
                    <div style={{ ...styles.formGrid, gridTemplateColumns: '1fr 1fr' }}>
                        <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Voucher Number*</label><input type="text" name="voucherNumber" style={styles.settingsInput} value={formData.voucherNumber} onChange={handleChange} required disabled={isSubmitting}/></div>
                        <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Date*</label><input type="date" name="date" style={styles.settingsInput} value={formData.date} onChange={handleChange} required disabled={isSubmitting}/></div>
                        <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Payee*</label><input type="text" name="payeeName" style={styles.settingsInput} value={formData.payeeName} onChange={handleChange} required disabled={isSubmitting}/></div>
                        <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Amount*</label><input type="number" name="amount" style={styles.settingsInput} value={formData.amount} onChange={handleChange} required disabled={isSubmitting}/></div>
                        <div style={{...styles.settingsFormGroup, ...styles.formGridSpan2}}><label style={styles.settingsLabel}>Project</label>
                            <select name="projectId" style={styles.settingsInput} value={formData.projectId} onChange={handleChange} disabled={isSubmitting}>
                                <option value="">-- Select Project --</option>
                                {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                            </select>
                        </div>
                        <div style={{...styles.settingsFormGroup, ...styles.formGridSpan2}}><label style={styles.settingsLabel}>Description</label><textarea name="description" style={styles.settingsInput} rows={3} value={formData.description} onChange={handleChange} disabled={isSubmitting}></textarea></div>
                        <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Status</label>
                            <select name="status" style={styles.settingsInput} value={formData.status} onChange={handleChange} disabled={isSubmitting}>
                                <option value="Pending">Pending</option>
                                <option value="Approved">Approved</option>
                                <option value="Paid">Paid</option>
                                <option value="Cancelled">Cancelled</option>
                            </select>
                        </div>
                    </div>
                );
        }
    };

    return (
        <div style={styles.modalBackdrop} onClick={isSubmitting ? undefined : onClose}>
            <form style={{...styles.formModal, width: '700px'}} onClick={e => e.stopPropagation()} onSubmit={handleSubmit}>
                <div style={styles.formHeader}>
                    <h2 style={styles.formTitle}>{isEditing ? 'Edit Voucher' : 'Add New Voucher'}</h2>
                    <button type="button" style={styles.closeButton} onClick={onClose} aria-label="Close form" disabled={isSubmitting}>×</button>
                </div>
                <div style={styles.formBody}>
                    <div style={styles.formTabs}>
                        {(['Voucher Details', 'Activity Log'] as Tab[]).map(tab => (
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
                        disabled={isSubmitting}
                    >
                        {formState === 'idle' && (isEditing ? 'Save Changes' : 'Save Voucher')}
                        {formState === 'saving' && 'Saving...'}
                        {formState === 'success' && '✓ Saved!'}
                    </button>
                </div>
            </form>
        </div>
    );
};
