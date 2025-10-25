import React, { useState } from 'react';
import { useStyle } from '../../context/StyleContext';
import { DateFormat, FontFamily, Page, StyleSettings } from '../../types';
import { styles } from '../../styles/componentStyles';

interface StyleSettingsPageProps {
    onNavigateBack: () => void;
}

export const StyleSettingsPage = ({ onNavigateBack }: StyleSettingsPageProps) => {
    const { settings, saveSettings } = useStyle();
    const [tempSettings, setTempSettings] = useState<StyleSettings>(settings);

    const handleApply = () => {
        saveSettings(tempSettings);
        onNavigateBack();
    };
    
    const fonts: FontFamily[] = ['Inter', 'Roboto', 'Lato', 'Open Sans', 'Montserrat'];
    const dateFormats: DateFormat[] = ['YYYY-MM-DD', 'MM/DD/YYYY', 'DD/MM/YYYY'];

    return (
        <div style={styles.settingsPage}>
            <header style={styles.settingsHeader}>
                <div>
                    <h1 style={styles.settingsTitle}>Style Settings</h1>
                    <p style={styles.settingsSubtitle}>Customize the application's appearance and date formats.</p>
                </div>
            </header>
            <div style={styles.settingsContent}>
                <div style={styles.settingsCard}>
                    <h2 style={styles.settingsCardTitle}>Appearance</h2>
                    <div style={{ ...styles.settingsFormGrid, gridTemplateColumns: '1fr' }}>
                        <div style={styles.settingsFormGroup}>
                            <label style={styles.settingsLabel}>Font Selection</label>
                            <select
                                style={styles.settingsInput}
                                value={tempSettings.fontFamily}
                                onChange={(e) => setTempSettings(s => ({ ...s, fontFamily: e.target.value as FontFamily }))}
                            >
                                {fonts.map(font => (
                                    <option key={font} value={font} style={{ fontFamily: `'${font}', sans-serif` }}>{font}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>

                <div style={styles.settingsCard}>
                    <h2 style={styles.settingsCardTitle}>Formatting</h2>
                     <div style={{ ...styles.settingsFormGrid, gridTemplateColumns: '1fr' }}>
                         <div style={styles.settingsFormGroup}>
                            <label style={styles.settingsLabel}>Date Format</label>
                            <select
                                style={styles.settingsInput}
                                value={tempSettings.dateFormat}
                                onChange={(e) => setTempSettings(s => ({ ...s, dateFormat: e.target.value as DateFormat }))}
                            >
                                {dateFormats.map(format => (
                                    <option key={format} value={format}>{format}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>

                <div style={styles.settingsActions}>
                    <button onClick={handleApply} style={{...styles.settingsPageButton, ...styles.settingsButtonPrimary}}>
                        Apply
                    </button>
                </div>
            </div>
        </div>
    );
};
