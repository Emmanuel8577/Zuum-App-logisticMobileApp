import { AuthChangeEvent, AuthError, Session } from "@supabase/supabase-js";
import * as WebBrowser from "expo-web-browser";
import React, { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../utils/supabase";

// Important for Expo to handle the browser popup properly
WebBrowser.maybeCompleteAuthSession();

export interface AppUser {
  id: string;
  full_name: string;
  email?: string;
  avatar_url?: string;
}

export interface AuthContextType {
  user: AppUser | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<any>;
  signUp: (email: string, password: string, fullName: string) => Promise<any>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<{ error: AuthError | null }>;
}

/**
 * Helper to extract tokens from the redirect URL hash
 */
const extractParam = (url: string, param: string): string => {
  const match = url.match(new RegExp(`${param}=([^&]*)`));
  return match ? match[1] : "";
};

// 1. Create the Context
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// 2. Create the Provider
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<AppUser | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for session on mount
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) fetchProfile(session.user.id);
      setLoading(false);
    });

    // Listen for changes (Login/Logout/OAuth redirect)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      async (_event: AuthChangeEvent, session: Session | null) => {
        setSession(session);
        if (session) {
          await fetchProfile(session.user.id);
        } else {
          setUser(null);
        }
        setLoading(false);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const fetchProfile = async (userId: string) => {
    try {
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();
      if (data) setUser(data as AppUser);
    } catch (err) {
      console.error("Profile fetch error:", err);
    }
  };

  const signInWithGoogle = async () => {
    try {
      // 1. This MUST match your app.json and Supabase Redirect URL exactly
      const redirectUri = "zuumapp://auth/callback";

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectUri,
          skipBrowserRedirect: true,
        },
      });

      if (error) throw error;

      if (data?.url) {
        // 2. Open the browser
        const result = await WebBrowser.openAuthSessionAsync(
          data.url,
          redirectUri
        );

        // 3. Handle the return
        if (result.type === "success" && result.url) {
          // Log the URL so you can see it in your terminal for debugging
          console.log("Returned URL: ", result.url);

          // Extract tokens from the URL (look for #access_token=...)
          const urlParts = result.url.split("#");
          if (urlParts.length > 1) {
            const params = new URLSearchParams(urlParts[1]);
            const access_token = params.get("access_token");
            const refresh_token = params.get("refresh_token");

            if (access_token && refresh_token) {
              const { error: sessionError } = await supabase.auth.setSession({
                access_token,
                refresh_token,
              });
              if (sessionError) throw sessionError;
              console.log("✅ Session successfully created!");
            }
          }
        }
      }
    } catch (error) {
      console.error("Google Sign-In Error:", error);
    }
  };

  const signUp = (email: string, password: string, fullName: string) =>
    supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });

  const signIn = (email: string, password: string) =>
    supabase.auth.signInWithPassword({ email, password });

  const signOut = () => supabase.auth.signOut();

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        signIn,
        signUp,
        signInWithGoogle,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// 3. THE MISSING PIECE: Export the custom hook
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
