import React, { useEffect } from 'react';
import { styles } from '../styles/componentStyles';

interface SuccessMessageProps {
    message: string;
    onClose: () => void;
}

export const SuccessMessage = ({ message, onClose }: SuccessMessageProps) => {
    useEffect(() => {
        const timer = setTimeout(onClose, 3000); // Duration matches animation
        return () => clearTimeout(timer);
    }, [onClose]);

    return (
        <div style={styles.successMessage}>
            <span>✅ {message}</span>
        </div>
    );
};