import React from 'react';
import { User } from '../../../types';
import { styles } from '../../../styles/componentStyles';
import { AiCopilotIcon } from '../../../assets/icons';

interface WelcomeBannerProps {
    user: User;
    onToggleCopilot: (prompt?: string) => void;
}

export const WelcomeBanner = React.memo(({ user, onToggleCopilot }: WelcomeBannerProps) => {
    return (
        <div style={{ ...styles.dashboardCard, ...styles.welcomeBanner }}>
            <div>
                <h1 style={{...styles.pageTitle, fontSize: '1.8rem', margin: 0}}>Welcome back, {user.email.split('@')[0]}!</h1>
                <p style={{...styles.pageSubtitle, fontSize: '1rem', marginTop: '0.5rem'}}>
                    Here's your business at a glance. Ask the AI Copilot to analyze data, plan projects, or perform bulk updates.
                </p>
            </div>
            <button 
                style={{ ...styles.controlButton, ...styles.controlButtonPrimary, padding: '0.8rem 1.5rem', fontSize: '1rem' }}
                onClick={() => onToggleCopilot()}
            >
                <AiCopilotIcon />
                <span>Ask AI Copilot</span>
            </button>
        </div>
    );
});