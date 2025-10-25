import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';

interface SignupPageProps {
    onSwitchToLogin: () => void;
}

export const SignupPage = ({ onSwitchToLogin }: SignupPageProps) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const { signup } = useAuth();
    const [apiStatus, setApiStatus] = useState<'idle' | 'pending' | 'success' | 'error'>('idle');
    const [signupSuccess, setSignupSuccess] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        if (password !== confirmPassword) {
            setError('Passwords do not match.');
            return;
        }
        setApiStatus('pending');
        try {
            const result = await signup({ email, password });
            if (!result.success) {
                setError(result.message);
                setApiStatus('error');
                setTimeout(() => setApiStatus('idle'), 2000);
            } else {
                setApiStatus('success');
                setSignupSuccess(true);
            }
        } catch (err) {
            setError('An unexpected error occurred during signup.');
            setApiStatus('error');
            setTimeout(() => setApiStatus('idle'), 2000);
        }
    };

    const pageStyles: { [key: string]: React.CSSProperties } = {
        container: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100vh',
            backgroundColor: 'var(--background-color)',
        },
        signupBox: {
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
        successMessage: {
            textAlign: 'center',
            color: '#155724',
            backgroundColor: '#d4edda',
            padding: '1rem',
            borderRadius: '8px',
            border: '1px solid #c3e6cb',
        }
    };

    return (
        <div style={pageStyles.container}>
            <div style={pageStyles.signupBox}>
                <div style={pageStyles.statusBulbWrapper} title={`API Status: ${apiStatus}`}>
                    <div style={{ ...pageStyles.statusBulb, ...pageStyles[`statusBulb_${apiStatus}`] }} />
                </div>
                <h1 style={pageStyles.title}>Create Account</h1>
                
                {signupSuccess ? (
                    <div>
                        <p style={pageStyles.subtitle}>Thank you for signing up!</p>
                        <div style={pageStyles.successMessage}>
                            Please check your email at <strong>{email}</strong> for a confirmation link to activate your account.
                        </div>
                    </div>
                ) : (
                    <>
                        <p style={pageStyles.subtitle}>Get started with Zenith ERP</p>
                        <form onSubmit={handleSubmit}>
                            <div style={pageStyles.inputGroup}>
                                <label htmlFor="email" style={pageStyles.label}>Email Address</label>
                                <input
                                    type="email"
                                    id="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    style={pageStyles.input}
                                    placeholder="your.email@company.com"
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
                            <div style={pageStyles.inputGroup}>
                                <label htmlFor="confirmPassword" style={pageStyles.label}>Confirm Password</label>
                                <input
                                    type="password"
                                    id="confirmPassword"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    style={pageStyles.input}
                                    placeholder="••••••••"
                                    required
                                />
                            </div>
                            <button type="submit" style={pageStyles.button} disabled={apiStatus === 'pending'}>
                                {apiStatus === 'pending' ? 'Creating Account...' : 'Sign Up'}
                            </button>
                            {error && <p style={pageStyles.error}>{error}</p>}
                        </form>
                    </>
                )}
                <p style={pageStyles.switchAuth}>
                    Already have an account?{' '}
                    <button style={pageStyles.switchAuthButton} onClick={onSwitchToLogin}>
                        Log In
                    </button>
                </p>
            </div>
        </div>
    );
};