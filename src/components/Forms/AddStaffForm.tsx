import React, { useState, useEffect } from 'react';
import { StaffMember } from '../../types';
import { styles } from '../../styles/componentStyles';
import { PersonIcon } from '../../assets/icons';

interface AddStaffFormProps {
    onClose: () => void;
    onSave: (staff: StaffMember | Omit<StaffMember, 'id'>, profilePictureFile?: File, cnicPictureFile?: File) => void;
    initialData?: StaffMember;
}

type Tab = 'Personal Info' | 'Employment Details' | 'Compensation';

const getInitialState = (initialData?: StaffMember): Omit<StaffMember, 'id' | 'skills'> & { skills: string[], isHubMember: boolean } => ({
    name: initialData?.name || '',
    staffId: initialData?.staffId || '',
    email: initialData?.email || '',
    phone: initialData?.phone || '',
    cnic: initialData?.cnic || '',
    emergencyContact: initialData?.emergencyContact || '',
    department: initialData?.department || '',
    role: initialData?.role || '',
    status: initialData?.status || 'Active',
    profilePictureUrl: initialData?.profilePictureUrl || '',
    cnicPictureUrl: initialData?.cnicPictureUrl || '',
    joinDate: initialData?.joinDate || '',
    wageType: initialData?.wageType || 'Monthly',
    wageRate: initialData?.wageRate,
    overtimeRate: initialData?.overtimeRate,
    contractAmount: initialData?.contractAmount,
    workHistory: initialData?.workHistory,
    address: initialData?.address || '',
    projectId: initialData?.projectId,
    bloodGroup: initialData?.bloodGroup || '',
    gender: initialData?.gender,
    skills: initialData?.skills || [],
    isHubMember: initialData?.isHubMember || false,
});


export const AddStaffForm = ({ onClose, onSave, initialData }: AddStaffFormProps) => {
    const [activeTab, setActiveTab] = useState<Tab>('Personal Info');
    const [formData, setFormData] = useState(getInitialState(initialData));
    const [formState, setFormState] = useState<'idle' | 'saving' | 'success'>('idle');
    const [profilePictureFile, setProfilePictureFile] = useState<File | null>(null);
    const [cnicPictureFile, setCnicPictureFile] = useState<File | null>(null);
    const [profilePicturePreview, setProfilePicturePreview] = useState<string | null>(initialData?.profilePictureUrl || null);
    const isEditing = !!initialData;

    useEffect(() => {
        setFormData(getInitialState(initialData));
        setProfilePicturePreview(initialData?.profilePictureUrl || null);
    }, [initialData]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        if (name === 'gender') {
            setFormData(prev => ({ ...prev, gender: value === '' ? undefined : value as 'Male' | 'Female' | 'Other' }));
        } else if (type === 'checkbox') {
            setFormData(prev => ({ ...prev, [name]: (e.target as HTMLInputElement).checked }));
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, field: 'profilePicture' | 'cnicPicture') => {
        const file = e.target.files?.[0];
        if (file) {
            if (field === 'profilePicture') {
                setProfilePictureFile(file);
                const reader = new FileReader();
                reader.onloadend = () => {
                    setProfilePicturePreview(reader.result as string);
                };
                reader.readAsDataURL(file);
            } else {
                setCnicPictureFile(file);
                // No preview for CNIC for now
            }
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setFormState('saving');
        
        setTimeout(() => {
            const dataToSave = isEditing ? { ...initialData, ...formData } : formData;
            onSave(dataToSave, profilePictureFile || undefined, cnicPictureFile || undefined);
            setFormState('success');

            setTimeout(() => {
                onClose();
            }, 1200);
        }, 500);
    };

    const isSubmitting = formState === 'saving' || formState === 'success';

    const renderTabContent = () => {
        switch (activeTab) {
            case 'Personal Info':
                return (
                    <div style={{ ...styles.formGrid, gridTemplateColumns: '150px 1fr 1fr' }}>
                         <div style={{ ...styles.settingsFormGroup, gridRow: 'span 3'}}>
                            <label style={styles.settingsLabel}>Profile Picture</label>
                            <div style={styles.addStaffFormImageContainer}>
                                {profilePicturePreview ? (
                                    <img src={profilePicturePreview} alt="Profile" style={styles.addStaffFormImagePreview} />
                                ) : (
                                    <div style={{...styles.addStaffFormImagePreview, ...styles.defaultAvatar}}>
                                        <PersonIcon size={48} />
                                    </div>
                                )}
                                <input 
                                    type="file" 
                                    id="profilePictureUpload" 
                                    style={{ display: 'none' }} 
                                    accept="image/*"
                                    onChange={(e) => handleFileChange(e, 'profilePicture')}
                                    disabled={isSubmitting}
                                />
                                <label htmlFor="profilePictureUpload" style={styles.fileInputLabel}>Upload</label>
                            </div>
                        </div>
                        <div style={{...styles.settingsFormGroup, gridColumn: 'span 2'}}><label style={styles.settingsLabel}>Full Name*</label><input type="text" name="name" style={styles.settingsInput} value={formData.name} onChange={handleChange} required disabled={isSubmitting}/></div>
                        <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Email</label><input type="email" name="email" style={styles.settingsInput} value={formData.email} onChange={handleChange} disabled={isSubmitting}/></div>
                        <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Phone</label><input type="tel" name="phone" style={styles.settingsInput} value={formData.phone} onChange={handleChange} disabled={isSubmitting}/></div>
                        <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>CNIC</label><input type="text" name="cnic" style={styles.settingsInput} value={formData.cnic} onChange={handleChange} disabled={isSubmitting}/></div>
                        <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Emergency Contact</label><input type="text" name="emergencyContact" style={styles.settingsInput} value={formData.emergencyContact} onChange={handleChange} disabled={isSubmitting}/></div>
                        <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Blood Group</label><input type="text" name="bloodGroup" style={styles.settingsInput} value={formData.bloodGroup} onChange={handleChange} disabled={isSubmitting}/></div>
                        <div style={styles.settingsFormGroup}>
                            <label style={styles.settingsLabel}>Gender</label>
                            <select name="gender" style={styles.settingsInput} value={formData.gender || ''} onChange={handleChange} disabled={isSubmitting}>
                                <option value="">Select Gender</option>
                                <option value="Male">Male</option>
                                <option value="Female">Female</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>
                        <div style={{...styles.settingsFormGroup, ...styles.formGridSpan3}}><label style={styles.settingsLabel}>Address</label><input type="text" name="address" style={styles.settingsInput} value={formData.address} onChange={handleChange} disabled={isSubmitting}/></div>
                        <div style={{ ...styles.settingsFormGroup, gridColumn: 'span 3' }}><label style={styles.settingsLabel}>CNIC Picture</label><input type="file" accept="image/*" style={styles.settingsInput} onChange={(e) => handleFileChange(e, 'cnicPicture')} disabled={isSubmitting}/></div>
                    </div>
                );
            case 'Employment Details':
                 return (
                    <div style={{ ...styles.formGrid, gridTemplateColumns: '1fr 1fr 1fr' }}>
                        <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Staff ID*</label><input type="text" name="staffId" style={styles.settingsInput} value={formData.staffId} onChange={handleChange} required disabled={isSubmitting}/></div>
                        <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Department</label><input type="text" name="department" style={styles.settingsInput} value={formData.department} onChange={handleChange} disabled={isSubmitting}/></div>
                        <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Role / Position</label><input type="text" name="role" style={styles.settingsInput} value={formData.role} onChange={handleChange} disabled={isSubmitting}/></div>
                        <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Status</label>
                            <select name="status" style={styles.settingsInput} value={formData.status} onChange={handleChange} disabled={isSubmitting}>
                                <option value="Active">Active</option>
                                <option value="Inactive">Inactive</option>
                                <option value="On Leave">On Leave</option>
                            </select>
                        </div>
                        <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Join Date</label><input type="date" name="joinDate" style={styles.settingsInput} value={formData.joinDate} onChange={handleChange} disabled={isSubmitting}/></div>
                        <div style={{...styles.settingsFormGroup, ...styles.settingsCheckboxGroup, alignSelf: 'center'}}>
                            <input 
                                type="checkbox" 
                                id="isHubMember" 
                                name="isHubMember"
                                checked={formData.isHubMember} 
                                onChange={handleChange}
                                disabled={isSubmitting}
                            />
                            <label htmlFor="isHubMember">My Hub Member Access</label>
                        </div>
                         <div style={{...styles.settingsFormGroup, ...styles.formGridSpan3}}><label style={styles.settingsLabel}>Work History (JSON)</label><textarea name="workHistory" style={styles.settingsInput} rows={4} onChange={handleChange} disabled={isSubmitting}></textarea></div>
                    </div>
                );
            case 'Compensation':
                 return (
                    <div style={{ ...styles.formGrid, gridTemplateColumns: '1fr 1fr 1fr' }}>
                         <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Wage Type</label>
                            <select name="wageType" style={styles.settingsInput} value={formData.wageType} onChange={handleChange} disabled={isSubmitting}>
                                <option value="Monthly">Monthly</option>
                                <option value="Hourly">Hourly</option>
                                <option value="Contract">Contract</option>
                            </select>
                        </div>
                        <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Wage Rate (per month/hr)</label><input type="number" name="wageRate" style={styles.settingsInput} value={formData.wageRate} onChange={handleChange} disabled={isSubmitting}/></div>
                        <div style={styles.settingsFormGroup}><label style={styles.settingsLabel}>Overtime Rate (per hr)</label><input type="number" name="overtimeRate" style={styles.settingsInput} value={formData.overtimeRate} onChange={handleChange} disabled={isSubmitting}/></div>
                        <div style={{...styles.settingsFormGroup, ...styles.formGridSpan3}}><label style={styles.settingsLabel}>Contract Amount</label><input type="number" name="contractAmount" style={styles.settingsInput} value={formData.contractAmount} onChange={handleChange} disabled={isSubmitting}/></div>
                    </div>
                );
        }
    };

    return (
        <div style={styles.modalBackdrop} onClick={isSubmitting ? undefined : onClose}>
            <form style={styles.formModal} onClick={e => e.stopPropagation()} onSubmit={handleSubmit}>
                <div style={styles.formHeader}>
                    <h2 style={styles.formTitle}>{isEditing ? 'Edit Staff Member' : 'Add New Staff Member'}</h2>
                    <button type="button" style={styles.closeButton} onClick={onClose} aria-label="Close form" disabled={isSubmitting}>×</button>
                </div>
                <div style={styles.formBody}>
                    <div style={styles.formTabs}>
                        {(['Personal Info', 'Employment Details', 'Compensation'] as Tab[]).map(tab => (
                            <button
                                type="button"
                                key={tab}
                                style={{ ...styles.formTab, ...(activeTab === tab ? styles.formTabActive : {}) }}
                                onClick={() => setActiveTab(tab)}
                                disabled={isSubmitting}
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
                        {formState === 'idle' && (isEditing ? 'Save Changes' : 'Save Staff Member')}
                        {formState === 'saving' && 'Saving...'}
                        {formState === 'success' && '✓ Saved!'}
                    </button>
                </div>
            </form>
        </div>
    );
};