export interface User {
  id: string;
  email: string;
  full_name?: string;
  phone?: string;
  avatar_url?: string;
  bio?: string;
  created_at: string;
}

export interface Driver {
  id: string;
  user_id: string;
  vehicle_make: string;
  vehicle_model: string;
  license_plate: string;
  is_online: boolean;
  current_location?: {
    latitude: number;
    longitude: number;
  };
  rating: number;
  created_at: string;
}

export interface AuthContextType {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<User>) => Promise<{ error: any }>;
}