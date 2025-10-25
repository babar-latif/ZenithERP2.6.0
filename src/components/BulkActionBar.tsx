import React from 'react';
import { styles } from '../styles/componentStyles';
import { EditIcon, DeleteIcon } from '../assets/icons';

interface BulkActionBarProps {
    count: number;
    onEdit: () => void;
    onDelete: () => void;
    onClear: () => void;
}

export const BulkActionBar = ({ count, onEdit, onDelete, onClear }: BulkActionBarProps) => {
    return (
        <div style={styles.bulkActionBar}>
            <span style={styles.bulkActionText}>{count} item(s) selected</span>
            <div style={styles.bulkActionButtons}>
                <button style={styles.bulkActionButton} onClick={onEdit}><EditIcon size={12}/> Edit</button>
                <button style={styles.bulkActionButton} onClick={onDelete}><DeleteIcon size={12}/> Delete</button>
                <button style={{...styles.bulkActionButton, ...styles.bulkActionClearButton}} onClick={onClear}>Clear Selection</button>
            </div>
        </div>
    );
};
