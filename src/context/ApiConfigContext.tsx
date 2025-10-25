import React, { createContext, useContext, ReactNode, useMemo } from 'react';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../data/env';

interface ApiConfigContextType {
    isConfigured: boolean;
    missingKeys: string[];
    supabase: SupabaseClient | null;
}

const ApiConfigContext = createContext<ApiConfigContextType | undefined>(undefined);

export const ApiConfigProvider = ({ children }: { children: ReactNode }) => {
    const value = useMemo(() => {
        const { SUPABASE_URL, SUPABASE_ANON_KEY, API_KEY } = environment;

        const missingKeys: string[] = [];
        if (!SUPABASE_URL || SUPABASE_URL.includes('YOUR_SUPABASE_URL_HERE')) {
            missingKeys.push('SUPABASE_URL');
        }
        if (!SUPABASE_ANON_KEY || SUPABASE_ANON_KEY.includes('YOUR_SUPABASE_ANON_KEY_HERE')) {
            missingKeys.push('SUPABASE_ANON_KEY');
        }
        if (!API_KEY || API_KEY.includes('YOUR_GEMINI_API_KEY_HERE')) {
            missingKeys.push('API_KEY (for Gemini)');
        }

        const isConfigured = missingKeys.length === 0;

        const supabase = isConfigured
            ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
            : null;

        return {
            isConfigured,
            missingKeys,
            supabase,
        };
    }, []);

    return (
        <ApiConfigContext.Provider value={value}>
            {children}
        </ApiConfigContext.Provider>
    );
};

export const useApiConfig = (): ApiConfigContextType => {
    const context = useContext(ApiConfigContext);
    if (context === undefined) {
        throw new Error('useApiConfig must be used within an ApiConfigProvider');
    }
    return context;
};
