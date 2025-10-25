import React, { useState } from 'react';
import { Task, StaffMember, Project } from '../types';
import { styles } from '../styles/componentStyles';

interface AssociateActivityModalProps {
    staffMember: StaffMember;
    project: Project;
    tasks: Task[];
    onConfirm: (selectedTaskIds: string[]) => void;
    onClose: () => void;
}

export const AssociateActivityModal = ({ staffMember, project, tasks, onConfirm, onClose }: AssociateActivityModalProps) => {
    const [selectedTaskIds, setSelectedTaskIds] = useState<Set<string>>(new Set());

    const handleToggleTask = (taskId: string) => {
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

    const handleConfirm = () => {
        onConfirm(Array.from(selectedTaskIds));
    };

    return (
        <div style={styles.modalBackdrop} onClick={onClose}>
            <div style={{ ...styles.formModal, width: '600px' }} onClick={e => e.stopPropagation()}>
                <div style={styles.formHeader}>
                    <div>
                        <h2 style={styles.formTitle}>Checked In!</h2>
                        <p style={{...styles.pageSubtitle, margin: 0}}>What are you working on today, {staffMember.name.split(' ')[0]}?</p>
                    </div>
                </div>
                <div style={styles.formBody}>
                    <div style={styles.formContent}>
                        <h3 style={{...styles.settingsCardTitle, fontSize: '1.1rem'}}>Your Open Tasks for "{project.name}"</h3>
                        <div style={{maxHeight: '40vh', overflowY: 'auto', border: '1px solid var(--light-grey)', borderRadius: '8px', padding: '0.5rem'}}>
                            {tasks.length > 0 ? (
                                tasks.map(task => (
                                    <label key={task.id} style={{...styles.dropdownMenuItemCheckbox, padding: '0.75rem'}}>
                                        <input
                                            type="checkbox"
                                            checked={selectedTaskIds.has(task.id)}
                                            onChange={() => handleToggleTask(task.id)}
                                        />
                                        <span>{task.name}</span>
                                    </label>
                                ))
                            ) : (
                                <p style={{padding: '1rem', color: '#6c757d'}}>You have no open tasks assigned for this project.</p>
                            )}
                        </div>
                    </div>
                </div>
                <div style={styles.formFooter}>
                    <button type="button" onClick={onClose} style={{...styles.settingsPageButton, ...styles.settingsButtonOutline}}>Skip for now</button>
                    <button onClick={handleConfirm} style={{...styles.settingsPageButton, ...styles.settingsButtonPrimary}}>
                        Confirm Work ({selectedTaskIds.size})
                    </button>
                </div>
            </div>
        </div>
    );
};
