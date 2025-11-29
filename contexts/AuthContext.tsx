import { Session, User as SupabaseUser } from "@supabase/supabase-js";
import { makeRedirectUri } from "expo-auth-session";
import * as WebBrowser from "expo-web-browser";
import React, {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";
import { supabase } from "../utils/supabase";

// Required for Expo Auth Session
WebBrowser.maybeCompleteAuthSession();

// Card interface
export interface Card {
  id: string;
  last4: string;
  brand: string;
  expiry_month: string;
  expiry_year: string;
  is_default: boolean;
  user_id: string;
  created_at: string;
  updated_at: string;
}

// Supabase User interface (for auth user)
export interface SupabaseAuthUser {
  id: string;
  email?: string;
  user_metadata?: {
    full_name?: string;
    name?: string;
    avatar_url?: string;
  };
}

// App User interface (for profiles table)
export interface AppUser {
  id: string;
  email: string;
  full_name?: string;
  phone?: string;
  avatar_url?: string;
  created_at: string;
}

// Update the Booking interface to match your existing table
export interface Booking {
  id: string;
  user_id: string;
  place_id: string;
  place_name: string;
  place_address: string;
  place_image?: string;
  check_in_date: string;
  check_out_date: string;
  total_price: number;
  guests: number;
  status: string;
  created_at: string;
  updated_at: string;
  // Add any additional fields you have in your existing table
  // For example:
  // check_in_time?: string;
  // check_out_time?: string;
  // room_type?: string;
  // booking_reference?: string;
}

export interface AuthResponse {
  error: any;
  success: boolean;
}

export interface AuthContextType {
  user: AppUser | null;
  authUser: SupabaseAuthUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<AuthResponse>;
  signUp: (
    email: string,
    password: string,
    fullName: string
  ) => Promise<AuthResponse>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<AuthResponse>;
  signInWithGoogle: () => Promise<AuthResponse>;
  signUpWithGoogle: () => Promise<AuthResponse>;
  updateProfile: (updates: Partial<AppUser>) => Promise<{ error: any }>;
  addCard: (
    cardData: Omit<Card, "id" | "user_id" | "created_at" | "updated_at">
  ) => Promise<{ error: any; data?: Card }>;
  getCards: () => Promise<{ error: any; data?: Card[] }>;
  setDefaultCard: (cardId: string) => Promise<{ error: any }>;
  removeCard: (cardId: string) => Promise<{ error: any }>;

  // Add these booking methods:
  createBooking: (
    bookingData: Omit<Booking, "id" | "user_id" | "created_at" | "updated_at">
  ) => Promise<{ error: any; data?: Booking }>;
  getUserBookings: () => Promise<{ error: any; data?: Booking[] }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<AppUser | null>(null);
  const [authUser, setAuthUser] = useState<SupabaseAuthUser | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [googleLoading, setGoogleLoading] = useState(false);

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      console.log(
        "📱 Initial session check:",
        session?.user?.email || "No session"
      );
      setSession(session);
      if (session?.user) {
        setAuthUser(transformSupabaseUser(session.user));
        fetchUserProfile(session.user.id);
      } else {
        setLoading(false);
      }
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log(
        "🔔 Auth state changed:",
        event,
        session?.user?.email || "No user"
      );
      setSession(session);
      if (session?.user) {
        setAuthUser(transformSupabaseUser(session.user));
        await fetchUserProfile(session.user.id);
      } else {
        setUser(null);
        setAuthUser(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Helper function to transform Supabase User to our SupabaseAuthUser interface
  const transformSupabaseUser = (
    supabaseUser: SupabaseUser
  ): SupabaseAuthUser => {
    return {
      id: supabaseUser.id,
      email: supabaseUser.email,
      user_metadata: supabaseUser.user_metadata || {},
    };
  };

  const fetchUserProfile = async (userId: string) => {
    try {
      console.log("🔄 Fetching user profile for:", userId);

      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();

      if (error) {
        if (error.code === "PGRST116") {
          console.log("📝 No profile found, creating one...");
          // If profile doesn't exist, create one
          const email = session?.user?.email || authUser?.email || "";
          await createUserProfile(userId, email);
        } else {
          console.error("❌ Error fetching user profile:", error);
        }
      } else if (data) {
        console.log("✅ User profile found:", data);
        setUser({
          id: data.id,
          email: data.email,
          full_name: data.full_name,
          phone: data.phone,
          avatar_url: data.avatar_url,
          created_at: data.created_at,
        });
      }
    } catch (error) {
      console.error("💥 Error fetching user profile:", error);
    } finally {
      setLoading(false);
    }
  };

  const createUserProfile = async (userId: string, email: string) => {
    try {
      console.log("🔄 Creating user profile for:", { userId, email });

      // First, try to fetch the profile to see if it already exists
      const { data: existingProfile, error: fetchError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();

      if (fetchError) {
        // Profile doesn't exist, create it
        if (fetchError.code === "PGRST116") {
          // No rows returned
          console.log("📝 Creating new profile...");
          const { data, error } = await supabase
            .from("profiles")
            .insert([
              {
                id: userId,
                email: email,
                created_at: new Date().toISOString(),
              },
            ])
            .select()
            .single();

          if (error) {
            console.error("❌ Error creating user profile:", error);
            throw error;
          }

          console.log("✅ User profile created successfully:", data);

          if (data) {
            setUser({
              id: data.id,
              email: data.email,
              full_name: data.full_name,
              phone: data.phone,
              avatar_url: data.avatar_url,
              created_at: data.created_at,
            });
          }
        } else {
          console.error("❌ Error fetching profile:", fetchError);
          throw fetchError;
        }
      } else {
        // Profile already exists, use it
        console.log("✅ Profile already exists, using it:", existingProfile);
        setUser({
          id: existingProfile.id,
          email: existingProfile.email,
          full_name: existingProfile.full_name,
          phone: existingProfile.phone,
          avatar_url: existingProfile.avatar_url,
          created_at: existingProfile.created_at,
        });
      }
    } catch (error) {
      console.error("💥 Error in createUserProfile:", error);
    }
  };

  const updateProfile = async (
    updates: Partial<AppUser>
  ): Promise<{ error: any }> => {
    try {
      console.log("🔄 updateProfile called with:", updates);
      console.log("🔄 Current user state:", user);
      console.log("🔄 Current authUser state:", authUser);
      console.log("🔄 Current session:", session);

      // Get the current user ID from multiple sources
      let userId: string | undefined;

      if (user?.id) {
        userId = user.id;
        console.log("✅ Using user ID from user object:", userId);
      } else if (authUser?.id) {
        userId = authUser.id;
        console.log("✅ Using user ID from authUser:", userId);
      } else if (session?.user?.id) {
        userId = session.user.id;
        console.log("✅ Using user ID from session:", userId);
      }

      if (!userId) {
        console.log("❌ No user ID found from any source");
        return { error: { message: "No user logged in" } };
      }

      console.log("🔄 Updating profile for user ID:", userId);

      // Update in Supabase profiles table
      const { data, error } = await supabase
        .from("profiles")
        .update(updates)
        .eq("id", userId)
        .select(); // Add select to get updated data

      if (error) {
        console.error("❌ Supabase update error:", error);
        return { error };
      }

      console.log("✅ Profile updated successfully in database:", data);

      // Update local state - CRITICAL for UI updates
      if (data && data.length > 0) {
        const updatedUser = data[0];
        setUser(updatedUser);
        console.log("✅ Local user state updated with:", updatedUser);
      } else {
        // If no data returned, update local state with the updates
        if (user) {
          const updatedUser = {
            ...user,
            ...updates,
          };
          setUser(updatedUser);
          console.log(
            "✅ Local user state updated with manual merge:",
            updatedUser
          );
        } else {
          // If we don't have a user object, fetch the updated profile
          console.log("🔄 No local user, fetching updated profile...");
          await fetchUserProfile(userId);
        }
      }

      return { error: null };
    } catch (error: any) {
      console.error("💥 Error in updateProfile:", error);
      return { error: { message: error.message } };
    }
  };

  // In your AuthContext addCard method, add better error handling
  const addCard = async (
    cardData: Omit<Card, "id" | "user_id" | "created_at" | "updated_at">
  ): Promise<{ error: any; data?: Card }> => {
    try {
      if (!user) {
        return { error: { message: "No user logged in" } };
      }

      // If this is the first card or marked as default, update other cards
      if (cardData.is_default) {
        await supabase
          .from("cards")
          .update({ is_default: false })
          .eq("user_id", user.id);
      }

      const { data, error } = await supabase
        .from("cards")
        .insert([
          {
            ...cardData,
            user_id: user.id,
          },
        ])
        .select()
        .single();

      if (error) {
        console.error("Supabase error adding card:", error);

        // Check if it's a table doesn't exist error
        if (error.code === "PGRST205" || error.message?.includes("cards")) {
          return {
            error: {
              message:
                "Payment system is not configured yet. Please try again later.",
            },
          };
        }

        return { error };
      }

      return { error: null, data: data as Card };
    } catch (error: any) {
      console.error("Unexpected error adding card:", error);
      return { error: { message: error.message } };
    }
  };
  const getCards = async (): Promise<{ error: any; data?: Card[] }> => {
    try {
      if (!user) {
        return { error: { message: "No user logged in" } };
      }

      const { data, error } = await supabase
        .from("cards")
        .select("*")
        .eq("user_id", user.id)
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: false });

      return { error, data: data as Card[] };
    } catch (error: any) {
      return { error: { message: error.message } };
    }
  };

  const setDefaultCard = async (cardId: string): Promise<{ error: any }> => {
    try {
      if (!user) {
        return { error: { message: "No user logged in" } };
      }

      // Start a transaction to update all cards
      const { error: updateError } = await supabase
        .from("cards")
        .update({ is_default: false })
        .eq("user_id", user.id);

      if (updateError) {
        return { error: updateError };
      }

      const { error } = await supabase
        .from("cards")
        .update({ is_default: true })
        .eq("id", cardId)
        .eq("user_id", user.id);

      return { error };
    } catch (error: any) {
      return { error: { message: error.message } };
    }
  };

  const removeCard = async (cardId: string): Promise<{ error: any }> => {
    try {
      if (!user) {
        return { error: { message: "No user logged in" } };
      }

      const { error } = await supabase
        .from("cards")
        .delete()
        .eq("id", cardId)
        .eq("user_id", user.id);

      return { error };
    } catch (error: any) {
      return { error: { message: error.message } };
    }
  };

  const getUserBookings = async (): Promise<{ error: any; data?: Booking[] }> => {
  try {
    if (!user) {
      return { error: { message: "No user logged in" } };
    }

    const { data, error } = await supabase
      .from('bookings')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching bookings:', error);
      return { error };
    }

    return { error: null, data: data as Booking[] };
  } catch (error: any) {
    console.error('Error in getUserBookings:', error);
    return { error: { message: error.message } };
  }
};

const createBooking = async (bookingData: Omit<Booking, 'id' | 'user_id' | 'created_at' | 'updated_at'>): Promise<{ error: any; data?: Booking }> => {
  try {
    if (!user) {
      return { error: { message: "No user logged in" } };
    }

    const { data, error } = await supabase
      .from('bookings')
      .insert([
        {
          ...bookingData,
          user_id: user.id,
        }
      ])
      .select()
      .single();

    if (error) {
      console.error('Error creating booking:', error);
      return { error };
    }

    return { error: null, data: data as Booking };
  } catch (error: any) {
    console.error('Error in createBooking:', error);
    return { error: { message: error.message } };
  }
};

  const signIn = async (
    email: string,
    password: string
  ): Promise<AuthResponse> => {
    try {
      setLoading(true);
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      return { error, success: !error };
    } catch (error: any) {
      return { error: { message: error.message }, success: false };
    } finally {
      setLoading(false);
    }
  };

  const signUp = async (
    email: string,
    password: string,
    fullName: string
  ): Promise<AuthResponse> => {
    try {
      setLoading(true);
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
          },
        },
      });

      if (error) {
        return { error, success: false };
      }

      return { error: null, success: true };
    } catch (error: any) {
      return { error: { message: error.message }, success: false };
    } finally {
      setLoading(false);
    }
  };

  const signOut = async (): Promise<void> => {
    try {
      setLoading(true);
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (error) {
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (email: string): Promise<AuthResponse> => {
    try {
      setLoading(true);
      const redirectTo = makeRedirectUri({
        path: "/auth/reset-password",
      });

      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo,
      });

      return { error, success: !error };
    } catch (error: any) {
      return { error: { message: error.message }, success: false };
    } finally {
      setLoading(false);
    }
  };

  const signInWithGoogle = async (): Promise<AuthResponse> => {
    try {
      setGoogleLoading(true);

      console.log("🚀 Starting Google OAuth...");

      // Generate redirect URL without useProxy
      const redirectUrl = makeRedirectUri({
        scheme: "zuumapp",
        path: "callback",
      });

      console.log("🎯 Generated redirect URL:", redirectUrl);

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectUrl,
          skipBrowserRedirect: true,
        },
      });

      if (error) {
        console.error("❌ OAuth setup error:", error);
        return { error, success: false };
      }

      if (data?.url) {
        console.log("🌐 Opening OAuth URL in browser...");

        // Use openAuthSessionAsync instead of openBrowserAsync for better OAuth handling
        const result = await WebBrowser.openAuthSessionAsync(
          data.url,
          redirectUrl,
          {
            showInRecents: true,
            preferEphemeralSession: false,
          }
        );

        console.log("📝 OAuth result type:", result.type);

        if (result.type === "success") {
          console.log("✅ OAuth flow completed successfully");

          // Wait for Supabase to process the session
          await new Promise((resolve) => setTimeout(resolve, 3000));

          // Manually check for session
          const {
            data: { session: currentSession },
            error: sessionError,
          } = await supabase.auth.getSession();

          console.log("🔍 Manual session check after OAuth:", {
            hasSession: !!currentSession,
            userEmail: currentSession?.user?.email,
            sessionError,
          });

          if (currentSession) {
            console.log("🎉 Session established successfully!");
            return { error: null, success: true };
          } else {
            console.log("❌ No session established after OAuth");
            return {
              error: {
                message: "Authentication completed but no session created",
              },
              success: false,
            };
          }
        } else {
          console.log("❌ OAuth cancelled or failed:", result.type);
          return {
            error: { message: "Google sign in was cancelled" },
            success: false,
          };
        }
      }

      return {
        error: { message: "Failed to generate OAuth URL" },
        success: false,
      };
    } catch (error: any) {
      console.error("💥 Google sign in error:", error);
      return { error: { message: error.message }, success: false };
    } finally {
      setGoogleLoading(false);
    }
  };

  const signUpWithGoogle = async (): Promise<AuthResponse> => {
    return await signInWithGoogle();
  };

  const value: AuthContextType = {
    user,
    authUser,
    loading: loading || googleLoading,
    signIn,
    signUp,
    signOut,
    resetPassword,
    signInWithGoogle,
    signUpWithGoogle,
    updateProfile,
    addCard,
    getCards,
    setDefaultCard,
    removeCard,
    // Add these:
    createBooking,
    getUserBookings,
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
