import React, { createContext, useState, useContext, ReactNode, useEffect } from 'react';
import { User as AppUser, Credentials } from '../types';
import { useApiConfig } from './ApiConfigContext';
import { User as SupabaseUser } from '@supabase/supabase-js';

interface AuthContextType {
    user: AppUser | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    login: (credentials: Credentials) => Promise<{ success: boolean, message: string }>;
    logout: () => void;
    signup: (credentials: Credentials) => Promise<{ success: boolean, message: string }>;
    updateUser: (updates: Partial<AppUser>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const { supabase } = useApiConfig();
    const [user, setUser] = useState<AppUser | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!supabase) {
            setIsLoading(false);
            return;
        }

        const fetchUserProfile = async (supabaseUser: SupabaseUser): Promise<AppUser | null> => {
            if (!supabaseUser || !supabaseUser.id) {
                console.warn("fetchUserProfile called without a valid user.");
                return null;
            }

            // Try to get from localStorage first
            const cachedUser = localStorage.getItem('zenith_user_data');
            if (cachedUser) {
                try {
                    const parsedUser = JSON.parse(cachedUser);
                    if (parsedUser.id === supabaseUser.id) {
                        return parsedUser;
                    }
                } catch (e) {
                    console.warn("Failed to parse cached user data", e);
                }
            }

            let attempt = 0;
            while (attempt < 4) { // Retry up to 3 times (total 4 attempts)
                const { data: profile, error } = await supabase
                    .from('profiles')
                    .select('*')
                    .eq('id', supabaseUser.id)
                    .single();

                if (error && error.code === 'PGRST116') {
                    // Profile not found. This is expected right after signup due to trigger delay.
                    // We'll wait and retry a few times.
                    attempt++;
                    if (attempt < 4) {
                        // Exponential backoff: wait 200ms, then 400ms, then 800ms
                        await new Promise(resolve => setTimeout(resolve, 200 * Math.pow(2, attempt - 1)));
                        continue; // Go to the next iteration of the while loop
                    } else {
                        // We've retried and still can't find the profile.
                        console.error(`User profile not found for id ${supabaseUser.id} after multiple attempts. The 'handle_new_user' trigger might have failed.`);
                        return null;
                    }
                }

                if (error) {
                    // A different, unexpected error occurred. Log it and fail.
                    console.error("Unexpected error fetching user profile:", error);
                    return null;
                }

                if (profile) {
                    // Success!
                    const appUser = {
                        id: profile.id,
                        email: profile.email,
                        role: profile.role,
                        fullName: profile.full_name,
                        phoneNumber: profile.phone_number,
                        companyIds: [],
                        subscription: 'Free' as 'Free' | 'Single' | 'Multi-2' | 'Enterprise',
                    };
                    // Cache the user data
                    localStorage.setItem('zenith_user_data', JSON.stringify(appUser));
                    return appUser;
                }
            }
            
            // Should be unreachable, but as a fallback
            return null;
        };


        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
            setIsLoading(true);
            if (event === 'SIGNED_IN' && session) {
                const appUser = await fetchUserProfile(session.user);
                setUser(appUser);
            } else if (event === 'SIGNED_OUT') {
                setUser(null);
                localStorage.removeItem('zenith_user_data');
            }
            setIsLoading(false);
        });
        
        const checkSession = async () => {
            try {
                const { data: { session }, error } = await supabase.auth.getSession();
                if (error) throw error;
                if (session) {
                    const appUser = await fetchUserProfile(session.user);
                    setUser(appUser);
                } else {
                    // Try to restore from cache if no session but cached data exists
                    const cachedUser = localStorage.getItem('zenith_user_data');
                    if (cachedUser) {
                        try {
                            const parsedUser = JSON.parse(cachedUser);
                            setUser(parsedUser);
                        } catch (e) {
                            console.warn("Failed to parse cached user data", e);
                        }
                    }
                }
            } catch (e) {
                console.error("Failed to get session, possibly due to invalid API keys or network issues.", e);
                setUser(null);
            } finally {
                setIsLoading(false);
            }
        };
        checkSession();


        return () => {
            subscription.unsubscribe();
        };
    }, [supabase]);


    const login = async (credentials: Credentials): Promise<{ success: boolean, message: string }> => {
        if (!supabase) return { success: false, message: "API not configured." };
        const { error } = await supabase.auth.signInWithPassword({
            email: credentials.email,
            password: credentials.password!,
        });

        if (error) {
            return { success: false, message: error.message };
        }
        return { success: true, message: 'Login successful!' };
    };

    const logout = async () => {
        if (!supabase) return;
        await supabase.auth.signOut();
        setUser(null);
    };

    const signup = async (credentials: Credentials): Promise<{ success: boolean, message: string }> => {
        if (!supabase) return { success: false, message: "API not configured." };
        const { data, error } = await supabase.auth.signUp({
            email: credentials.email,
            password: credentials.password!,
        });

        if (error) {
            return { success: false, message: error.message };
        }
        
        if (data.user && data.user.identities && data.user.identities.length === 0) {
            return { success: false, message: "User already exists. Please try logging in." };
        }

        return { success: true, message: 'Signup successful! Check your email for confirmation.' };
    };

    const updateUser = (updates: Partial<AppUser>) => {
        setUser(prevUser => (prevUser ? { ...prevUser, ...updates } : null));
    };

    const value = {
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        signup,
        updateUser,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = (): AuthContextType => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};