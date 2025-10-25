import React, { useState } from 'react';
// FIX: Removed ApiConfig type import as it's no longer exported from ApiConfigContext.
import { useApiConfig } from '../../context/ApiConfigContext';

export const SetupPage = () => {
    // FIX: Removed saveConfig as it's no longer provided by useApiConfig. The app is now pre-configured.
    useApiConfig();
    // FIX: Removed geminiApiKey from state to align with guidelines.
    const [formData, setFormData] = useState({
        supabaseUrl: '',
        supabaseAnonKey: '',
    });
    const [error, setError] = useState('');

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        // FIX: Removed geminiApiKey from validation to align with guidelines.
        if (!formData.supabaseUrl || !formData.supabaseAnonKey) {
            setError('All fields are required.');
            return;
        }
        setError('');
        // FIX: Removed call to saveConfig as it no longer exists.
        // saveConfig(formData);
    };

    const pageStyles: { [key: string]: React.CSSProperties } = {
        container: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100vh',
            backgroundColor: 'var(--background-color)',
            fontFamily: 'var(--font-family, "Inter", sans-serif)',
        },
        setupBox: {
            padding: '2.5rem',
            width: '550px',
            maxWidth: '90vw',
            backgroundColor: 'var(--white)',
            borderRadius: '12px',
            boxShadow: 'var(--shadow)',
            border: '1px solid var(--light-grey)',
        },
        title: {
            textAlign: 'center',
            fontSize: '1.8rem',
            fontWeight: 600,
            marginBottom: '0.5rem',
            color: '#333',
        },
        subtitle: {
            textAlign: 'center',
            color: '#6c757d',
            marginBottom: '2rem',
        },
        form: {
            display: 'flex',
            flexDirection: 'column',
            gap: '1.25rem',
        },
        inputGroup: {
            display: 'flex',
            flexDirection: 'column',
        },
        label: {
            marginBottom: '0.5rem',
            fontWeight: 500,
            fontSize: '0.9rem',
        },
        input: {
            padding: '0.75rem',
            borderRadius: '8px',
            border: '1px solid var(--light-grey)',
            fontSize: '1rem',
        },
        button: {
            padding: '0.8rem',
            borderRadius: '8px',
            border: 'none',
            backgroundColor: 'var(--primary-color, #007bff)',
            color: 'var(--white)',
            fontSize: '1rem',
            fontWeight: 500,
            cursor: 'pointer',
            marginTop: '1rem',
        },
        error: {
            color: '#dc3545',
            textAlign: 'center',
            marginTop: '1rem',
            fontSize: '0.9rem',
        },
        disclaimer: {
            fontSize: '0.8rem',
            color: '#6c757d',
            textAlign: 'center',
            marginTop: '1.5rem',
            padding: '0.75rem',
            backgroundColor: '#f8f9fa',
            borderRadius: '8px',
        }
    };

    return (
        <div style={pageStyles.container}>
            <div style={pageStyles.setupBox}>
                <h1 style={pageStyles.title}>Welcome to Zenith ERP</h1>
                <p style={pageStyles.subtitle}>Let's connect to your backend services.</p>
                <form onSubmit={handleSubmit}>
                    <div style={pageStyles.inputGroup}>
                        <label htmlFor="supabaseUrl" style={pageStyles.label}>Supabase URL</label>
                        <input
                            type="url"
                            id="supabaseUrl"
                            name="supabaseUrl"
                            value={formData.supabaseUrl}
                            onChange={handleChange}
                            style={pageStyles.input}
                            placeholder="https://your-project-ref.supabase.co"
                            required
                        />
                    </div>
                    <div style={pageStyles.inputGroup}>
                        <label htmlFor="supabaseAnonKey" style={pageStyles.label}>Supabase Anon Key</label>
                        <input
                            type="text"
                            id="supabaseAnonKey"
                            name="supabaseAnonKey"
                            value={formData.supabaseAnonKey}
                            onChange={handleChange}
                            style={pageStyles.input}
                            placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                            required
                        />
                    </div>
                    {/* FIX: Removed Gemini API Key input to align with guidelines. */}
                    <button type="submit" style={pageStyles.button}>Save and Continue</button>
                    {error && <p style={pageStyles.error}>{error}</p>}
                </form>
                 <p style={pageStyles.disclaimer}>
                    <strong>Note:</strong> For this client-side demo, keys are stored in your browser's local storage. 
                    In a production environment, these should be managed securely via server-side environment variables.
                </p>
            </div>
        </div>
    );
};