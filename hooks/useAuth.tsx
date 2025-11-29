import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { User } from '../types/auth';
import { supabase } from '../utils/supabase';

WebBrowser.maybeCompleteAuthSession();

interface AuthContextType {
  user: User | null;
  userType: 'passenger' | 'driver' | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, fullName: string, userType: 'passenger' | 'driver', phone?: string) => Promise<void>;
  signOut: () => Promise<void>;
  signInWithGoogle: (userType: 'passenger' | 'driver') => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [userType, setUserType] = useState<'passenger' | 'driver' | null>(null);
  const [loading, setLoading] = useState(true);

  // CORRECTED: Use 'clientId' instead of 'expoClientId'
  const [request, response, promptAsync] = Google.useAuthRequest({
    clientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    // No androidClientId or iosClientId needed for now
  });

  useEffect(() => {
    if (response?.type === 'success') {
      const { authentication } = response;
      handleGoogleAuth(authentication!);
    }
  }, [response]);

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }: any) => {
      if (session?.user) {
        fetchUserProfile(session.user.id);
      } else {
        setLoading(false);
      }
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event: any, session: any) => {
        if (session?.user) {
          await fetchUserProfile(session.user.id);
        } else {
          setUser(null);
          setUserType(null);
          setLoading(false);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const fetchUserProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) throw error;

      setUser(data);
      setUserType(data.user_type);
    } catch (error) {
      console.error('Error fetching user profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
  };

  const signUp = async (email: string, password: string, fullName: string, userType: 'passenger' | 'driver', phone?: string) => {
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (authError) throw authError;

    if (!authData.user) {
      throw new Error('Failed to create user account');
    }

    const { error: profileError } = await supabase
      .from('users')
      .insert([{ 
        id: authData.user.id,
        email, 
        full_name: fullName, 
        user_type: userType,
        phone: phone || null 
      }]);

    if (profileError) {
      await supabase.auth.signOut();
      throw profileError;
    }

    if (userType === 'driver') {
      const { error: driverError } = await supabase
        .from('drivers')
        .insert([{
          user_id: authData.user.id,
          vehicle_make: '',
          vehicle_model: '',
          license_plate: '',
          is_online: false,
        }]);

      if (driverError) {
        console.error('Error creating driver profile:', driverError);
      }
    }

    await signIn(email, password);
  };

  const handleGoogleAuth = async (authentication: any) => {
    try {
      if (!authentication?.accessToken) {
        throw new Error('No access token received');
      }

      // Get Google user info
      const response = await fetch('https://www.googleapis.com/userinfo/v2/me', {
        headers: { Authorization: `Bearer ${authentication.accessToken}` },
      });
      
      if (!response.ok) {
        throw new Error('Failed to fetch user info from Google');
      }
      
      const googleUser = await response.json();

      // Sign in with Supabase using Google OAuth
      const { data, error } = await supabase.auth.signInWithIdToken({
        provider: 'google',
        token: authentication.accessToken,
      });

      if (error) throw error;

      if (data.user) {
        // Check if user exists in our database
        const { data: existingUser, error: userError } = await supabase
          .from('users')
          .select('*')
          .eq('id', data.user.id)
          .single();

        if (userError && userError.code !== 'PGRST116') { // PGRST116 = not found
          throw userError;
        }

        if (!existingUser) {
          // Create new user profile for Google sign-in
          const { error: insertError } = await supabase
            .from('users')
            .insert([{
              id: data.user.id,
              email: googleUser.email,
              full_name: googleUser.name,
              user_type: 'passenger', // Default for Google sign-ups
              avatar_url: googleUser.picture,
            }]);

          if (insertError) throw insertError;
        }
      }
    } catch (error) {
      console.error('Google authentication error:', error);
      throw new Error('Failed to authenticate with Google');
    }
  };

  const signInWithGoogle = async (userType: 'passenger' | 'driver') => {
    try {
      await promptAsync();
    } catch (error) {
      console.error('Error prompting Google auth:', error);
      throw error;
    }
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        userType,
        loading,
        signIn,
        signUp,
        signOut,
        signInWithGoogle,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}