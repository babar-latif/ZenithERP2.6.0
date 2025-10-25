import { useCallback } from 'react';
import { useStyle } from '../context/StyleContext';
import { DateFormat } from '../types';

const formatDateInternal = (dateString: string | undefined | null, format: DateFormat): string => {
    if (!dateString) {
        return 'N/A';
    }
    try {
        const date = new Date(dateString);
        // Adjust for timezone offset to prevent date from changing due to UTC conversion
        const userTimezoneOffset = date.getTimezoneOffset() * 60000;
        const adjustedDate = new Date(date.getTime() + userTimezoneOffset);

        const year = adjustedDate.getUTCFullYear();
        const month = String(adjustedDate.getUTCMonth() + 1).padStart(2, '0');
        const day = String(adjustedDate.getUTCDate()).padStart(2, '0');

        switch (format) {
            case 'MM/DD/YYYY':
                return `${month}/${day}/${year}`;
            case 'DD/MM/YYYY':
                return `${day}/${month}/${year}`;
            case 'YYYY-MM-DD':
            default:
                return `${year}-${month}-${day}`;
        }
    } catch (error) {
        console.error("Error formatting date:", dateString, error);
        return 'Invalid Date';
    }
};

export const useDateFormatter = () => {
    const { settings } = useStyle();
    
    const formatDate = useCallback((dateString: string | undefined | null) => {
        return formatDateInternal(dateString, settings.dateFormat);
    }, [settings.dateFormat]);

    return formatDate;
};
