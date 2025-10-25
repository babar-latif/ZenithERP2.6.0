import React from 'react';
import { styles } from '../styles/componentStyles';

interface ConfirmationModalProps {
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    onCancel: () => void;
}

export const ConfirmationModal = ({ isOpen, title, message, onConfirm, onCancel }: ConfirmationModalProps) => {
    if (!isOpen) return null;

    return (
        <div style={styles.modalBackdrop} onClick={onCancel}>
            <div style={styles.confirmationModal} onClick={e => e.stopPropagation()}>
                <h3 style={styles.confirmationModalTitle}>{title}</h3>
                <p style={styles.confirmationModalMessage}>{message}</p>
                <div style={styles.confirmationModalActions}>
                    <button onClick={onCancel} style={{...styles.settingsPageButton, ...styles.settingsButtonOutline}}>
                        Cancel
                    </button>
                    <button onClick={onConfirm} style={{...styles.settingsPageButton, ...styles.settingsButtonDanger}}>
                        Confirm
                    </button>
                </div>
            </div>
        </div>
    );
};
