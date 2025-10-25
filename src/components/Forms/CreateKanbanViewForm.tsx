import React, { useState } from 'react';
import { KanbanView } from '../../types';
import { styles } from '../../styles/componentStyles';

interface CreateKanbanViewFormProps {
    onClose: () => void;
    onSave: (view: Omit<KanbanView, 'id'>) => void;
    onToggleCopilot: (prompt: string) => void;
}

const KANBAN_SUGGESTION_PROMPT = `Based on the Task schema, suggest some useful ways to group tasks for a Kanban board. For each suggestion, provide the exact field name from the schema that I can use (e.g., 'priority', 'assignedTo').`;

type GroupableField = 'status' | 'priority' | 'projectId' | 'assignedTo' | 'section';

export const CreateKanbanViewForm = ({ onClose, onSave, onToggleCopilot }: CreateKanbanViewFormProps) => {
    const [name, setName] = useState('');
    const [groupBy, setGroupBy] = useState<GroupableField>('status');
    const [formState, setFormState] = useState<'idle' | 'saving'>('idle');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setFormState('saving');
        onSave({ name, groupBy });
        // No need to close here, parent component will do it
    };

    const isSubmitting = formState === 'saving';

    return (
        <div style={styles.modalBackdrop} onClick={onClose}>
            <form style={{ ...styles.formModal, width: '500px' }} onClick={e => e.stopPropagation()} onSubmit={handleSubmit}>
                <div style={styles.formHeader}>
                    <h2 style={styles.formTitle}>Create New Kanban View</h2>
                    <button type="button" style={styles.closeButton} onClick={onClose} aria-label="Close form">×</button>
                </div>
                <div style={styles.formBody}>
                    <div style={{...styles.formContent, display: 'flex', flexDirection: 'column', gap: '1.5rem'}}>
                        <div style={styles.settingsFormGroup}>
                            <label style={styles.settingsLabel}>View Name*</label>
                            <input
                                type="text"
                                style={styles.settingsInput}
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="e.g., Assignee Tasks"
                                required
                                autoFocus
                            />
                        </div>
                        <div style={styles.settingsFormGroup}>
                            <label style={styles.settingsLabel}>Group Tasks By*</label>
                            <select
                                style={styles.settingsInput}
                                value={groupBy}
                                onChange={(e) => setGroupBy(e.target.value as GroupableField)}
                                required
                            >
                                <option value="status">Status</option>
                                <option value="priority">Priority</option>
                                <option value="projectId">Project</option>
                                <option value="assignedTo">Assignee</option>
                                <option value="section">Section</option>
                            </select>
                        </div>
                         <div>
                            <button
                                type="button"
                                style={{ ...styles.controlButton, ...styles.controlButtonPrimary, border: 'none', background: 'transparent', padding: '0.2rem', color: 'var(--primary-color)'}}
                                onClick={() => onToggleCopilot(KANBAN_SUGGESTION_PROMPT)}
                            >
                                Ask AI for Suggestions
                            </button>
                        </div>
                    </div>
                </div>
                <div style={styles.formFooter}>
                    <button type="button" onClick={onClose} style={{ ...styles.settingsPageButton, ...styles.settingsButtonOutline }} disabled={isSubmitting}>
                        Cancel
                    </button>
                    <button type="submit" style={{ ...styles.settingsPageButton, ...styles.settingsButtonPrimary }} disabled={isSubmitting || !name}>
                        {isSubmitting ? 'Saving...' : 'Create View'}
                    </button>
                </div>
            </form>
        </div>
    );
};