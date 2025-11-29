export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          full_name: string | null
          phone: string | null
          avatar_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          phone?: string | null
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string | null
          phone?: string | null
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      bookings: {
        Row: {
          id: string
          user_id: string
          driver_id: string | null
          vehicle_type: string
          pickup_location: Json
          dropoff_location: Json
          estimated_price: number
          final_price: number | null
          status: 'pending' | 'ongoing' | 'completed' | 'cancelled'
          payment_status: 'pending' | 'paid' | 'failed'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          driver_id?: string | null
          vehicle_type: string
          pickup_location: Json
          dropoff_location: Json
          estimated_price: number
          final_price?: number | null
          status?: 'pending' | 'ongoing' | 'completed' | 'cancelled'
          payment_status?: 'pending' | 'paid' | 'failed'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          driver_id?: string | null
          vehicle_type?: string
          pickup_location?: Json
          dropoff_location?: Json
          estimated_price?: number
          final_price?: number | null
          status?: 'pending' | 'ongoing' | 'completed' | 'cancelled'
          payment_status?: 'pending' | 'paid' | 'failed'
          created_at?: string
          updated_at?: string
        }
      }
      payments: {
        Row: {
          id: string
          user_id: string
          booking_id: string
          amount: number
          method: 'card' | 'wallet' | 'cash' | 'transfer'
          status: 'pending' | 'completed' | 'failed'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          booking_id: string
          amount: number
          method: 'card' | 'wallet' | 'cash' | 'transfer'
          status?: 'pending' | 'completed' | 'failed'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          booking_id?: string
          amount?: number
          method?: 'card' | 'wallet' | 'cash' | 'transfer'
          status?: 'pending' | 'completed' | 'failed'
          created_at?: string
          updated_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}