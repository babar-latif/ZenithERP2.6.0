import React from 'react';
import { styles } from '../styles/componentStyles';
import { EditIcon, DeleteIcon, QrCodeIcon } from '../assets/icons';
import { useAuth } from '../context/AuthContext';

interface ActionButtonsProps {
    onEdit?: () => void;
    onDelete?: () => void;
    onQrCode?: () => void;
}

export const ActionButtons = ({ onEdit, onDelete, onQrCode }: ActionButtonsProps) => {
    const { user } = useAuth();

    if (user?.role !== 'Admin') {
        return null;
    }

    return (
        <div style={styles.actionButtonsContainer}>
            {onQrCode && (
                <button style={styles.actionButtonIcon} onClick={(e) => { e.stopPropagation(); onQrCode(); }} title="Generate QR Code">
                    <QrCodeIcon />
                </button>
            )}
            {onEdit && (
                <button style={styles.actionButtonIcon} onClick={(e) => { e.stopPropagation(); onEdit(); }} title="Edit">
                    <EditIcon size={12} />
                </button>
            )}
            {onDelete && (
                 <button style={styles.actionButtonIcon} onClick={(e) => { e.stopPropagation(); onDelete(); }} title="Delete">
                    <DeleteIcon size={12} />
                </button>
            )}
        </div>
    );
};
