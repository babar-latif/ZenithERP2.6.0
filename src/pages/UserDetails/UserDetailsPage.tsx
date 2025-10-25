import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';

interface UserDetailsPageProps {
    onSaveProfile: (details: { fullName: string; phoneNumber: string }) => Promise<{ success: boolean; message?: string }>;
}

export const UserDetailsPage = ({ onSaveProfile }: UserDetailsPageProps) => {
    const { user, logout } = useAuth();
    const [fullName, setFullName] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [apiStatus, setApiStatus] = useState<'idle' | 'pending' | 'success' | 'error'>('idle');
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        if (fullName.trim()) {
            setApiStatus('pending');
            const result = await onSaveProfile({ fullName: fullName.trim(), phoneNumber: phoneNumber.trim() });
            if (result.success) {
                setApiStatus('success');
                // Component will unmount, no need to reset status
            } else {
                setApiStatus('error');
                setError(result.message || 'An unknown error occurred. Please try again.');
                setTimeout(() => setApiStatus('idle'), 3000);
            }
        }
    };
    
    const pageStyles: { [key: string]: React.CSSProperties } = {
        container: {
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100vh',
            backgroundColor: 'var(--background-color)',
        },
        box: {
            padding: '2.5rem',
            width: '500px',
            maxWidth: '90vw',
            backgroundColor: 'var(--white)',
            borderRadius: '12px',
            boxShadow: 'var(--shadow)',
            border: '1px solid var(--light-grey)',
            textAlign: 'center',
            position: 'relative',
        },
        title: {
            fontSize: '1.8rem',
            fontWeight: 600,
            marginBottom: '0.5rem',
        },
        subtitle: {
            color: '#6c757d',
            marginBottom: '2rem',
        },
        form: {
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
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
            backgroundColor: 'var(--primary-color)',
            color: 'var(--white)',
            fontSize: '1rem',
            fontWeight: 500,
            cursor: 'pointer',
            marginTop: '1rem',
        },
        logoutButton: {
            background: 'none',
            border: 'none',
            color: '#6c757d',
            cursor: 'pointer',
            marginTop: '2rem',
            fontSize: '0.9rem',
        },
        statusBulbWrapper: {
            position: 'absolute',
            top: '1rem',
            right: '1rem',
            padding: '0.5rem',
        },
        statusBulb: {
            width: '12px',
            height: '12px',
            borderRadius: '50%',
            transition: 'background-color 0.3s ease, box-shadow 0.3s ease',
        },
        statusBulb_idle: {
            backgroundColor: '#28a745',
            boxShadow: '0 0 6px 1px rgba(40, 167, 69, 0.5)',
        },
        statusBulb_pending: {
            backgroundColor: '#ffc107',
            animation: 'pulse-status 1.5s infinite',
        },
        statusBulb_success: {
            backgroundColor: '#28a745',
            boxShadow: '0 0 10px 2px rgba(40, 167, 69, 0.7)',
        },
        statusBulb_error: {
            backgroundColor: '#dc3545',
            boxShadow: '0 0 6px 1px rgba(220, 53, 69, 0.5)',
        },
        error: {
            color: '#dc3545',
            textAlign: 'center',
            marginTop: '1rem',
            fontSize: '0.9rem',
        },
        inputGroup: {
            display: 'flex',
            flexDirection: 'column',
            textAlign: 'left',
        },
        label: {
            marginBottom: '0.5rem',
            fontWeight: 500,
            fontSize: '0.9rem',
        },
    };

    return (
        <div style={pageStyles.container}>
            <div style={pageStyles.box}>
                <div style={pageStyles.statusBulbWrapper} title={`API Status: ${apiStatus}`}>
                    <div style={{ ...pageStyles.statusBulb, ...pageStyles[`statusBulb_${apiStatus}`] }} />
                </div>
                <h1 style={pageStyles.title}>Welcome to Zenith ERP!</h1>
                <p style={pageStyles.subtitle}>
                    Let's get your profile set up. ({user?.email})
                </p>
                <form onSubmit={handleSubmit}>
                     <div style={pageStyles.inputGroup}>
                        <label htmlFor="fullName" style={pageStyles.label}>Full Name</label>
                        <input
                            type="text"
                            id="fullName"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            style={pageStyles.input}
                            placeholder="e.g., John Doe"
                            required
                            autoFocus
                        />
                    </div>
                     <div style={pageStyles.inputGroup}>
                        <label htmlFor="phoneNumber" style={pageStyles.label}>Phone Number (Optional)</label>
                        <input
                            type="tel"
                            id="phoneNumber"
                            value={phoneNumber}
                            onChange={(e) => setPhoneNumber(e.target.value)}
                            style={pageStyles.input}
                            placeholder="e.g., +1 555-123-4567"
                        />
                    </div>
                    <button type="submit" style={pageStyles.button} disabled={apiStatus === 'pending' || !fullName.trim()}>
                        {apiStatus === 'pending' ? 'Saving...' : 'Save and Continue'}
                    </button>
                    {error && <p style={pageStyles.error}>{error}</p>}
                </form>
            </div>
            <button onClick={logout} style={pageStyles.logoutButton}>Log Out</button>
        </div>
    );
};