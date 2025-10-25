import React, { createContext, useState, useContext, ReactNode, useEffect, useMemo } from 'react';
import { StyleSettings, DateFormat, FontFamily } from '../types';

interface StyleContextType {
    settings: StyleSettings;
    saveSettings: (newSettings: StyleSettings) => void;
}

const StyleContext = createContext<StyleContextType | undefined>(undefined);

const storageKey = 'zenith_erp_style_settings';

const defaultSettings: StyleSettings = {
    dateFormat: 'YYYY-MM-DD',
    fontFamily: 'Inter',
};

export const StyleProvider = ({ children }: { children: ReactNode }) => {
    const [settings, setSettings] = useState<StyleSettings>(() => {
        try {
            const stored = localStorage.getItem(storageKey);
            if (stored) {
                // Add a simple validation check
                const parsed = JSON.parse(stored);
                if (parsed.dateFormat && parsed.fontFamily) {
                    return parsed;
                }
            }
        } catch (error) {
            console.error("Could not parse style settings from localStorage", error);
        }
        return defaultSettings;
    });

    const saveSettings = (newSettings: StyleSettings) => {
        try {
            localStorage.setItem(storageKey, JSON.stringify(newSettings));
            setSettings(newSettings);
        } catch (error) {
            console.error("Could not save style settings to localStorage", error);
        }
    };

    const value = useMemo(() => ({
        settings,
        saveSettings
    }), [settings]);

    return (
        <StyleContext.Provider value={value}>
            {children}
        </StyleContext.Provider>
    );
};

export const useStyle = (): StyleContextType => {
    const context = useContext(StyleContext);
    if (context === undefined) {
        throw new Error('useStyle must be used within a StyleProvider');
    }
    return context;
};
