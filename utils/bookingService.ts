import { supabase } from './supabase';

export interface BookingData {
  userId: string;
  pickupLocation: {
    address: string;
    latitude: number;
    longitude: number;
  };
  dropoffLocation: {
    address: string;
    latitude: number;
    longitude: number;
  };
  estimatedPrice: number;
  vehicleType: string;
  distance: string;
  duration: string;
  driverId: string;
  paymentMethod: 'card' | 'opay' | 'cash';
  cardId?: string | null;
}

export interface Booking {
  id: string;
  user_id: string;
  driver_id: string | null;
  pickup_address: string;
  pickup_latitude: number;
  pickup_longitude: number;
  dropoff_address: string;
  dropoff_latitude: number;
  dropoff_longitude: number;
  estimated_price: number;
  final_price?: number | null;
  vehicle_type: string;
  distance: string;
  duration: string;
  status: string;
  payment_status?: string;
  payment_method?: string;
  card_id?: string | null;
  rating?: number | null;
  created_at: string;
  updated_at: string;
  driver?: Driver;
}

export interface Driver {
  id: string;
  full_name: string;
  rating: number;
  avatar_url: string;
  vehicle_type: string;
  vehicle_plate: string;
  is_available: boolean;
  current_latitude: number;
  current_longitude: number;
  total_rides: number;
}

export const BookingService = {
  createBooking: async (bookingData: BookingData) => {
    try {
      console.log('🔄 Creating booking with real data:', bookingData);

      const userId = bookingData.userId;
      
      if (!userId) {
        throw new Error('User ID is required');
      }

      // Create booking payload with real data
      const bookingPayload: any = {
        user_id: userId,
        driver_id: bookingData.driverId,
        pickup_address: bookingData.pickupLocation.address,
        pickup_latitude: bookingData.pickupLocation.latitude,
        pickup_longitude: bookingData.pickupLocation.longitude,
        dropoff_address: bookingData.dropoffLocation.address,
        dropoff_latitude: bookingData.dropoffLocation.latitude,
        dropoff_longitude: bookingData.dropoffLocation.longitude,
        estimated_price: bookingData.estimatedPrice,
        vehicle_type: bookingData.vehicleType,
        distance: bookingData.distance,
        duration: bookingData.duration,
        status: 'confirmed',
        payment_method: bookingData.paymentMethod,
        payment_status: bookingData.paymentMethod === 'cash' ? 'pending' : 'pending',
      };

      // Only include card_id for card payments
      if (bookingData.paymentMethod === 'card' && bookingData.cardId) {
        bookingPayload.card_id = bookingData.cardId;
      }

      console.log('📦 Booking payload:', bookingPayload);

      const { data, error } = await supabase
        .from('bookings')
        .insert([bookingPayload])
        .select(`
          *,
          driver:drivers(id, full_name, avatar_url, vehicle_plate, rating, vehicle_type)
        `)
        .single();

      if (error) {
        console.error('❌ Real booking creation error:', error);
        throw new Error(`Booking failed: ${error.message}`);
      }

      console.log('✅ Real booking created successfully:', data);
      return { data, error: null };

    } catch (error) {
      console.error('💥 Error creating real booking:', error);
      return { 
        data: null, 
        error: error instanceof Error ? error : new Error('Unknown booking error')
      };
    }
  },

  getAvailableDrivers: async (vehicleType?: string) => {
    try {
      let query = supabase
        .from('drivers')
        .select('*')
        .eq('is_available', true)
        .eq('is_online', true);

      if (vehicleType) {
        query = query.eq('vehicle_type', vehicleType);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error fetching real drivers:', error);
        return { data: null, error };
      }

      // Transform to match frontend interface
      const transformedDrivers = data?.map(driver => ({
        id: driver.id,
        name: driver.full_name,
        rating: driver.rating,
        avatar: driver.avatar_url,
        vehicleType: driver.vehicle_type,
        estimatedArrival: '5 min',
        distance: '1.2 km away',
        price: '₦2,500',
        totalRides: driver.total_rides || 0,
        vehiclePlate: driver.vehicle_plate,
        is_available: driver.is_available,
        current_latitude: driver.current_latitude,
        current_longitude: driver.current_longitude
      })) || [];

      return { data: transformedDrivers, error: null };
    } catch (error) {
      console.error('Unexpected error fetching drivers:', error);
      return { data: null, error };
    }
  },

  getUserBookings: async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('bookings')
        .select(`
          *,
          driver:drivers(id, full_name, avatar_url, vehicle_plate, rating)
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching user bookings:', error);
        return { data: null, error };
      }

      return { data, error: null };
    } catch (error) {
      console.error('Error fetching user bookings:', error);
      return { data: null, error };
    }
  },

  getBooking: async (bookingId: string) => {
    try {
      const { data, error } = await supabase
        .from('bookings')
        .select(`
          *,
          driver:drivers(id, full_name, avatar_url, vehicle_plate, rating, phone)
        `)
        .eq('id', bookingId)
        .single();

      if (error) {
        console.error('Error fetching booking:', error);
        return { data: null, error };
      }

      return { data, error: null };
    } catch (error) {
      console.error('Unexpected error fetching booking:', error);
      return { data: null, error };
    }
  },

  updateDriverAvailability: async (driverId: string, isAvailable: boolean) => {
    try {
      const { data, error } = await supabase
        .from('drivers')
        .update({ 
          is_available: isAvailable,
          is_online: isAvailable,
          updated_at: new Date().toISOString()
        })
        .eq('id', driverId)
        .select()
        .single();

      return { data, error };
    } catch (error) {
      console.error('Error updating driver availability:', error);
      return { data: null, error };
    }
  },

  getDriver: async (driverId: string) => {
    try {
      const { data, error } = await supabase
        .from('drivers')
        .select('*')
        .eq('id', driverId)
        .single();

      if (error) {
        console.error('Error fetching driver:', error);
        return { data: null, error };
      }

      return { data, error: null };
    } catch (error) {
      console.error('Unexpected error fetching driver:', error);
      return { data: null, error };
    }
  },

  updateBookingStatus: async (bookingId: string, status: string) => {
    try {
      const { data, error } = await supabase
        .from('bookings')
        .update({ 
          status: status,
          updated_at: new Date().toISOString()
        })
        .eq('id', bookingId)
        .select()
        .single();

      return { data, error };
    } catch (error) {
      console.error('Error updating booking status:', error);
      return { data: null, error };
    }
  },

  completeBooking: async (bookingId: string, finalPrice: number, rating?: number) => {
    try {
      const updateData: any = {
        final_price: finalPrice,
        status: 'completed',
        payment_status: 'completed',
        updated_at: new Date().toISOString()
      };

      if (rating !== undefined) {
        updateData.rating = rating;
      }

      const { data, error } = await supabase
        .from('bookings')
        .update(updateData)
        .eq('id', bookingId)
        .select()
        .single();

      return { data, error };
    } catch (error) {
      console.error('Error completing booking:', error);
      return { data: null, error };
    }
  },

  cancelBooking: async (bookingId: string) => {
    try {
      const { data, error } = await supabase
        .from('bookings')
        .update({ 
          status: 'cancelled',
          updated_at: new Date().toISOString()
        })
        .eq('id', bookingId)
        .select()
        .single();

      return { data, error };
    } catch (error) {
      console.error('Error cancelling booking:', error);
      return { data: null, error };
    }
  }
};