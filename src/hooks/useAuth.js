import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

/**
 * Supabase Auth hook'u
 * Kullanıcı adı + şifre ile giriş (virtual email ile)
 */
export function useAuth() {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Mevcut oturumu al
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user || null);
      setLoading(false);
    });

    // Auth durumu değiştiğinde dinle
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user || null);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Kullanıcı adı + şifre ile giriş (virtual email)
  const signIn = async (username, password) => {
    const cleanUsername = username.trim().toLowerCase();
    const virtualEmail = `${cleanUsername}@edupulse.local`;

    const { data, error } = await supabase.auth.signInWithPassword({
      email: virtualEmail,
      password: password,
    });

    if (error) {
      return { data: null, error };
    }

    return { data, error: null };
  };

  // Çıkış
  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      return { error };
    }
    setUser(null);
    setSession(null);
    return { error: null };
  };

  // Yeni kullanıcı oluştur (yönetici tarafından)
  const signUp = async (username, password) => {
    const cleanUsername = username.trim().toLowerCase();
    const virtualEmail = `${cleanUsername}@edupulse.local`;

    const { data, error } = await supabase.auth.signUp({
      email: virtualEmail,
      password: password,
    });

    if (error) {
      return { data: null, error };
    }

    return { data, error: null };
  };

  return {
    user,
    session,
    loading,
    signIn,
    signOut,
    signUp,
    isAuthenticated: !!user,
  };
}