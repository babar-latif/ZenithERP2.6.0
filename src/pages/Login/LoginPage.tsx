import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { styles } from '../../styles/componentStyles';
import { APP_NAME } from '../../data/config';

interface LoginPageProps {
    onSwitchToSignup: () => void;
}

export const LoginPage = ({ onSwitchToSignup }: LoginPageProps) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const { login } = useAuth();
    const [apiStatus, setApiStatus] = useState<'idle' | 'pending' | 'success' | 'error'>('idle');


    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setApiStatus('pending');
        try {
            const success = await login({ email, password });
            if (!success) {
                setError('Invalid email or password. (Hint: try admin@zenith.com or member@zenith.com)');
                setApiStatus('error');
                setTimeout(() => setApiStatus('idle'), 2000); // Reset after 2s
            } else {
                setApiStatus('success');
                // Component will unmount, no need to reset to idle
            }
        } catch (err) {
            setError('An unexpected error occurred during login.');
            setApiStatus('error');
            setTimeout(() => setApiStatus('idle'), 2000);
        }
    };

    // Inline styles for the login page specifically
    const pageStyles: { [key: string]: React.CSSProperties } = {
        container: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100vh',
            backgroundColor: 'var(--background-color)',
        },
        loginBox: {
            padding: '2.5rem',
            width: '400px',
            backgroundColor: 'var(--white)',
            borderRadius: '12px',
            boxShadow: 'var(--shadow)',
            border: '1px solid var(--light-grey)',
            position: 'relative',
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
            gap: '1rem',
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
            backgroundColor: 'var(--primary-color)',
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
        switchAuth: {
            textAlign: 'center',
            marginTop: '1.5rem',
            color: '#6c757d',
            fontSize: '0.9rem',
        },
        switchAuthButton: {
            background: 'none',
            border: 'none',
            color: 'var(--primary-color)',
            fontWeight: 500,
            cursor: 'pointer',
            padding: 0,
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
    };

    return (
        <div style={pageStyles.container}>
            <div style={pageStyles.loginBox}>
                <div style={pageStyles.statusBulbWrapper} title={`API Status: ${apiStatus}`}>
                    <div style={{ ...pageStyles.statusBulb, ...pageStyles[`statusBulb_${apiStatus}`] }} />
                </div>
                <h1 style={pageStyles.title}>{APP_NAME}</h1>
                <p style={pageStyles.subtitle}>Sign in to your account</p>
                <form onSubmit={handleSubmit}>
                    <div style={pageStyles.inputGroup}>
                        <label htmlFor="email" style={pageStyles.label}>Email Address</label>
                        <input
                            type="email"
                            id="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            style={pageStyles.input}
                            placeholder="admin@zenith.com"
                            required
                        />
                    </div>
                    <div style={pageStyles.inputGroup}>
                        <label htmlFor="password" style={pageStyles.label}>Password</label>
                        <input
                            type="password"
                            id="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            style={pageStyles.input}
                            placeholder="••••••••"
                            required
                        />
                    </div>
                    <button type="submit" style={pageStyles.button} disabled={apiStatus === 'pending'}>
                        {apiStatus === 'pending' ? 'Logging in...' : 'Login'}
                    </button>
                    {error && <p style={pageStyles.error}>{error}</p>}
                </form>
                <p style={pageStyles.switchAuth}>
                    Don't have an account?{' '}
                    <button style={pageStyles.switchAuthButton} onClick={onSwitchToSignup}>
                        Sign Up
                    </button>
                </p>
            </div>
        </div>
    );
};