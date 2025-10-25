import React from 'react';
import { styles } from '../../../styles/componentStyles';

interface AiSuggestionsProps {
    onToggleCopilot: (prompt?: string) => void;
}

const suggestions = [
    "Summarize the status of all 'In Progress' projects.",
    "List all tasks that are due this week.",
    "Show me all staff members with 'Structural' skills.",
    "Draft a project plan for a 'New Website Launch'.",
];

export const AiSuggestions = React.memo(({ onToggleCopilot }: AiSuggestionsProps) => {
    return (
        <div style={{ ...styles.dashboardCard, ...styles.aiSuggestionsCard }}>
            <h3 style={styles.cardTitle}>AI Suggestions</h3>
            <div style={styles.aiSuggestionList}>
                {suggestions.map((prompt, index) => (
                    <button 
                        key={index}
                        style={styles.aiSuggestionItem}
                        onClick={() => onToggleCopilot(prompt)}
                    >
                        {prompt}
                    </button>
                ))}
            </div>
        </div>
    );
});