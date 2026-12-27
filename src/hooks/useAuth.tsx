import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import i18n from '@/i18n/config';
import { User, Session } from '@supabase/supabase-js';
import { endDuty } from '@/lib/duty';
import { supabase } from '@/integrations/supabase/client';
import { toast } from "sonner";

const AUTH_TOKEN_KEY = 'sb-calegudnfdbeznyiebbh-auth-token';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  /** True when auth is resolved and a user is signed in. Convenience alias for `!loading && !!user`. */
  isAuthenticated: boolean;
  signUp: (email: string, password: string, firstName: string, lastName: string, phoneNumber: string, nationalIdType: string, nationalId: string, dateOfBirth: string, nationality: string, preferredLanguage: string) => Promise<{ error: any }>;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  signInWithGoogle: () => Promise<{ error: any }>;
  resetPassword: (email: string) => Promise<{ error: any }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false);
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const signUp = async (
    email: string, 
    password: string, 
    firstName: string,
    lastName: string,
    phoneNumber: string,
    nationalIdType: string,
    nationalId: string,
    dateOfBirth: string,
    nationality: string,
    preferredLanguage: string
  ) => {
    const redirectUrl = `${window.location.origin}/`;
    
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          first_name: firstName,
          last_name: lastName,
          full_name: `${firstName} ${lastName}`,
          phone: phoneNumber,
          national_id_type: nationalIdType,
          national_id: nationalId,
          date_of_birth: dateOfBirth,
          nationality: nationality,
          preferred_language: preferredLanguage
        }
      }
    });

    if (error) {
      toast.error(i18n.t('common:notices.signUpFailed', { reason: error.message }));
    } else {
      toast.success(i18n.t('common:notices.checkEmail'));
    }

    return { error };
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      // Provide more specific error messages
      if (error.message.includes('Invalid login credentials')) {
        toast.error(i18n.t('common:notices.badLogin'));
      } else if (error.message.includes('Email not confirmed')) {
        toast.error(i18n.t('common:notices.confirmEmailFirst'));
      } else if (error.message.includes('User not found')) {
        toast.error(i18n.t('common:notices.noAccount'));
      } else {
        toast.error(i18n.t('common:notices.signInFailed', { reason: error.message }));
      }
    } else {
      toast.success(i18n.t('common:notices.signedIn'));
    }

    return { error };
  };

  const signOut = async () => {
    try {
      await endDuty();
      // Revoke refresh token and clear current session
      await supabase.auth.signOut({ scope: 'global' });
    } catch (error: any) {
      if (!/auth session missing/i.test(error?.message) && !/session_not_found/i.test(error?.message)) {
        toast.error(i18n.t('common:notices.signOutFailed', { reason: error?.message ?? '' }));
      }
    } finally {
      // Hard clear local token to prevent auto re-login
      try { localStorage.removeItem(AUTH_TOKEN_KEY); } catch {}
      window.location.href = '/';
    }
  };

  const signInWithGoogle = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth`
      }
    });

    if (error) {
      toast.error(i18n.t('common:notices.googleFailed', { reason: error.message }));
    }

    return { error };
  };

  const resetPassword = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth?reset=true`
    });

    if (error) {
      toast.error(i18n.t('common:notices.resetFailed', { reason: error.message }));
    } else {
      toast.success(i18n.t('common:notices.resetSent'));
    }

    return { error };
  };
  return (
    <AuthContext.Provider value={{
      user,
      session,
      loading,
      isAuthenticated: !loading && !!user,
      signUp,
      signIn,
      signOut,
      signInWithGoogle,
      resetPassword
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};