import React, { useState, useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import { LoginPage } from './pages/Login/LoginPage';
import { AppLayout } from './components/Layout/AppLayout';
import { SignupPage } from './pages/Signup/SignupPage';
import { styles } from './styles/componentStyles';
import { APP_TITLE } from './data/config';
import { useApiConfig } from './context/ApiConfigContext';

const ConfigurationNeededPage = ({ missingKeys }: { missingKeys: string[] }) => (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', padding: '2rem' }}>
        <div style={{ maxWidth: '600px', padding: '2rem', border: '1px solid #dee2e6', borderRadius: '8px', backgroundColor: '#f8f9fa' }}>
            <h1 style={{ fontSize: '1.5rem', color: '#dc3545', borderBottom: '1px solid #dee2e6', paddingBottom: '1rem', marginBottom: '1rem' }}>
                Configuration Required
            </h1>
            <p>Please configure your API keys to run the application. Open the file:</p>
            <pre style={{ background: 'white', padding: '1rem', borderRadius: '4px', border: '1px solid #dee2e6', color: '#c7254e', }}>
                src/data/env.ts
            </pre>
            <p>Then, replace the placeholder values for the following keys:</p>
            <ul style={{ background: 'white', padding: '1rem', borderRadius: '4px', border: '1px solid #dee2e6' }}>
                {missingKeys.map(key => <li key={key}><code style={{ color: '#c7254e', backgroundColor: '#f9f2f4', padding: '2px 4px', borderRadius: '4px' }}>{key}</code></li>)}
            </ul>
        </div>
    </div>
);

export const App = () => {
    const { isAuthenticated, isLoading } = useAuth();
    const { isConfigured, missingKeys } = useApiConfig();
    const [authPage, setAuthPage] = useState<'login' | 'signup'>('login');

    useEffect(() => {
        document.title = APP_TITLE;
    }, []);

    if (!isConfigured) {
        return <ConfigurationNeededPage missingKeys={missingKeys} />;
    }
    
    if (isLoading) {
        return (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', flexDirection: 'column', gap: '1rem' }}>
                <div style={styles.settingsLogoSpinner} />
                <p>Loading Session...</p>
            </div>
        );
    }

    if (isAuthenticated) {
        return <AppLayout />;
    }
    
    return authPage === 'login'
        ? <LoginPage onSwitchToSignup={() => setAuthPage('signup')} />
        : <SignupPage onSwitchToLogin={() => setAuthPage('login')} />;
};
