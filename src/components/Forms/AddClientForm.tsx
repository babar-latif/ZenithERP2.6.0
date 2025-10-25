import React, { useState, useEffect } from 'react';
import { Client } from '../../types';
import { styles } from '../../styles/componentStyles';

interface AddClientFormProps {
    onClose: () => void;
    onSave: (client: Client | Omit<Client, 'id'>) => void;
    initialData?: Client;
}

const getInitialState = (initialData?: Client): Omit<Client, 'id' | 'logs'> => ({
    name: initialData?.name || '',
    contactPerson: initialData?.contactPerson || '',
    email: initialData?.email || '',
    phone: initialData?.phone || '',
    address: initialData?.address || '',
    status: initialData?.status || 'Active',
});

type Tab = 'Client Details' | 'Activity Log';

export const AddClientForm = ({ onClose, onSave, initialData }: AddClientFormProps) => {
    const [formData, setFormData] = useState(getInitialState(initialData));
    const [formState, setFormState] = useState<'idle' | 'saving' | 'success'>('idle');
    const [activeTab, setActiveTab] = useState<Tab>('Client Details');
    const isEditing = !!initialData;

    useEffect(() => {
        setFormData(getInitialState(initialData));
    }, [initialData]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setFormState('saving');
        
        // Simulate async operation for better UX feedback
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

    const renderTabContent = () => {
        switch (activeTab) {
            case 'Activity Log':
                if (!isEditing || !initialData?.logs?.length) {
                    return <p>No activity recorded for this client yet.</p>;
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
            case 'Client Details':
            default:
                return (
                    <div style={{ ...styles.formGrid, gridTemplateColumns: '1fr 1fr' }}>
                        <div style={{...styles.settingsFormGroup, ...styles.formGridSpan2}}><label style={styles.settingsLabel}>Client Name*</label><input type="text" name="name" style={styles.settingsInput} value={formData.name} onChange={handleChange} required disabled={isSubmitting}/></div>
                        <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Contact Person</label><input type="text" name="contactPerson" style={styles.settingsInput} value={formData.contactPerson} onChange={handleChange} disabled={isSubmitting}/></div>
                        <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Status</label>
                            <select name="status" style={styles.settingsInput} value={formData.status} onChange={handleChange} disabled={isSubmitting}>
                                <option value="Active">Active</option>
                                <option value="Prospect">Prospect</option>
                                <option value="Inactive">Inactive</option>
                            </select>
                        </div>
                            <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Email</label><input type="email" name="email" style={styles.settingsInput} value={formData.email} onChange={handleChange} disabled={isSubmitting}/></div>
                        <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Phone</label><input type="tel" name="phone" style={styles.settingsInput} value={formData.phone} onChange={handleChange} disabled={isSubmitting}/></div>
                        <div style={{...styles.settingsFormGroup, ...styles.formGridSpan2}}><label style={styles.settingsLabel}>Address</label><input type="text" name="address" style={styles.settingsInput} value={formData.address} onChange={handleChange} disabled={isSubmitting}/></div>
                    </div>
                );
        }
    };

    return (
        <div style={styles.modalBackdrop} onClick={isSubmitting ? undefined : onClose}>
            <form style={{...styles.formModal, width: '600px'}} onClick={e => e.stopPropagation()} onSubmit={handleSubmit}>
                <div style={styles.formHeader}>
                    <h2 style={styles.formTitle}>{isEditing ? 'Edit Client' : 'Add New Client'}</h2>
                    <button type="button" style={styles.closeButton} onClick={onClose} aria-label="Close form" disabled={isSubmitting}>×</button>
                </div>
                <div style={styles.formBody}>
                    <div style={styles.formTabs}>
                        {(['Client Details', 'Activity Log'] as Tab[]).map(tab => (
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
                        {formState === 'idle' && (isEditing ? 'Save Changes' : 'Save Client')}
                        {formState === 'saving' && 'Saving...'}
                        {formState === 'success' && '✓ Saved!'}
                    </button>
                </div>
            </form>
        </div>
    );
};