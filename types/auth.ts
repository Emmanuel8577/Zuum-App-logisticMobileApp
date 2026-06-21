// utils/auth.ts
import { makeRedirectUri } from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { supabase } from '../utils/supabase';

WebBrowser.maybeCompleteAuthSession();



export interface User {
  id: string;
  email: string;
  full_name: string;
  user_type: 'passenger' | 'driver';
  phone?: string;
  avatar_url?: string;
  created_at?: string;
  updated_at?: string;
}

export const googleAuth = {
  // Get correct redirect URI
  getRedirectUri: () => {
    return makeRedirectUri({
      scheme: 'zuumapp',  // ← CHANGE THIS from 'zuumrevamp' to 'zuumapp'
      path: 'auth/callback',
    });
  },

  // Sign in with Google using Supabase OAuth
  signInWithGoogle: async () => {
    const redirectUri = googleAuth.getRedirectUri();
    
    console.log('🔄 OAuth Redirect URI:', redirectUri);
    
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: redirectUri,
        queryParams: {
          access_type: 'offline',
          prompt: 'consent',
        },
        skipBrowserRedirect: false, // Ensure browser opens
      },
    });

    if (error) {
      console.error('❌ Google OAuth error:', error);
      throw error;
    }

    console.log('✅ OAuth URL generated:', data?.url);
    return data;
  },
};