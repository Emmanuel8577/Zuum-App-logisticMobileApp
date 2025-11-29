// utils/bookingService.ts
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
  paymentMethod?: 'card' | 'opay' | 'cash';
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
  
  // Driver relation
  driver?: {
    id: string;
    name: string;
    phone?: string;
    vehicle_plate?: string;
    rating?: number;
    avatar_url?: string;
  };
  
  // JSON location fields (for new schema)
  pickup_location?: {
    address: string;
    latitude?: number;
    longitude?: number;
  };
  dropoff_location?: {
    address: string;
    latitude?: number;
    longitude?: number;
  };
}

export interface Driver {
  id: string;
  name: string;
  rating: number;
  avatar: string;
  vehicle_type: string;
  estimated_arrival: string;
  distance: string;
  price: string;
  total_rides: number;
  vehicle_plate: string;
  is_available: boolean;
  current_latitude: number;
  current_longitude: number;
  phone?: string;
  email?: string;
}

// Helper method to create mock bookings
const createMockBooking = (bookingData: BookingData): Booking => {
  return {
    id: 'mock_booking_' + Date.now(),
    user_id: bookingData.userId,
    driver_id: bookingData.driverId,
    pickup_address: bookingData.pickupLocation.address,
    pickup_latitude: bookingData.pickupLocation.latitude,
    pickup_longitude: bookingData.pickupLocation.longitude,
    dropoff_address: bookingData.dropoffLocation.address,
    dropoff_latitude: bookingData.dropoffLocation.latitude,
    dropoff_longitude: bookingData.dropoffLocation.longitude,
    estimated_price: bookingData.estimatedPrice,
    final_price: null,
    vehicle_type: bookingData.vehicleType,
    distance: bookingData.distance,
    duration: bookingData.duration,
    status: 'confirmed',
    payment_status: 'pending',
    payment_method: bookingData.paymentMethod || 'cash',
    card_id: bookingData.cardId || null,
    rating: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    driver: {
      id: bookingData.driverId,
      name: 'Mock Driver',
      vehicle_plate: 'MOCK-123',
      rating: 4.5
    }
  };
};

// Helper to detect table schema and use appropriate insertion method
const detectTableSchema = async () => {
  try {
    // Check for new schema with JSON location fields
    const { error: jsonError } = await supabase
      .from('bookings')
      .select('pickup_location')
      .limit(1);

    if (!jsonError) {
      return 'json_schema'; // New schema with JSON location fields
    }

    // Check for old schema with separate address fields
    const { error: addressError } = await supabase
      .from('bookings')
      .select('pickup_address')
      .limit(1);

    if (!addressError) {
      return 'address_schema'; // Old schema with separate address fields
    }

    return 'unknown';
  } catch (error) {
    console.error('Error detecting table schema:', error);
    return 'unknown';
  }
};

export const BookingService = {
  createBooking: async (bookingData: BookingData) => {
    try {
      console.log('🔄 Creating booking with data:', bookingData);

      const userId = bookingData.userId;
      
      if (!userId) {
        throw new Error('User ID is required');
      }

      // Detect table schema
      const schemaType = await detectTableSchema();
      console.log('📋 Detected table schema:', schemaType);

      let bookingPayload: any;

      if (schemaType === 'json_schema') {
        // New schema with JSON location fields
        bookingPayload = {
          user_id: userId,
          driver_id: bookingData.driverId,
          pickup_location: {
            address: bookingData.pickupLocation.address,
            latitude: bookingData.pickupLocation.latitude,
            longitude: bookingData.pickupLocation.longitude,
          },
          dropoff_location: {
            address: bookingData.dropoffLocation.address,
            latitude: bookingData.dropoffLocation.latitude,
            longitude: bookingData.dropoffLocation.longitude,
          },
          estimated_price: bookingData.estimatedPrice,
          final_price: null,
          vehicle_type: bookingData.vehicleType,
          distance: bookingData.distance,
          duration: bookingData.duration,
          status: 'requested',
          payment_status: 'pending',
          payment_method: bookingData.paymentMethod || 'cash',
          card_id: bookingData.cardId || null,
          rating: null,
        };
      } else if (schemaType === 'address_schema') {
        // Old schema with separate address fields
        bookingPayload = {
          user_id: userId,
          driver_id: bookingData.driverId,
          pickup_address: bookingData.pickupLocation.address,
          pickup_latitude: bookingData.pickupLocation.latitude,
          pickup_longitude: bookingData.pickupLocation.longitude,
          dropoff_address: bookingData.dropoffLocation.address,
          dropoff_latitude: bookingData.dropoffLocation.latitude,
          dropoff_longitude: bookingData.dropoffLocation.longitude,
          estimated_price: bookingData.estimatedPrice,
          final_price: null,
          vehicle_type: bookingData.vehicleType,
          distance: bookingData.distance,
          duration: bookingData.duration,
          status: 'requested',
          payment_status: 'pending',
          payment_method: bookingData.paymentMethod || 'cash',
          card_id: bookingData.cardId || null,
          rating: null,
        };
      } else {
        // Schema detection failed, use mock data
        console.log('❌ Could not detect table schema, using mock data');
        const mockBooking = createMockBooking(bookingData);
        return { 
          data: mockBooking, 
          error: {
            code: 'SCHEMA_DETECTION_FAILED',
            message: 'Using mock data due to schema detection issues',
            details: 'Could not determine database schema'
          }
        };
      }

      console.log('📦 Booking payload:', bookingPayload);

      const { data, error } = await supabase
        .from('bookings')
        .insert([bookingPayload])
        .select(`
          *,
          driver:drivers(id, name, phone, vehicle_plate, rating, avatar_url)
        `)
        .single();

      if (error) {
        console.error('❌ Booking creation error:', error);
        
        // If there's a schema error, fall back to mock data
        if (error.code === 'PGRST204' || error.message?.includes('column')) {
          console.log('🔄 Schema mismatch, falling back to mock data');
          const mockBooking = createMockBooking(bookingData);
          return { 
            data: mockBooking, 
            error: {
              code: 'SCHEMA_MISMATCH',
              message: 'Using mock data due to schema mismatch',
              details: error
            }
          };
        }
        
        throw error;
      }

      console.log('✅ Booking created successfully:', data);
      return { data, error: null };

    } catch (error) {
      console.error('💥 Unexpected error creating booking:', error);
      
      // Fallback to mock data
      const mockBooking = createMockBooking(bookingData);
      console.log('🔄 Falling back to mock booking');
      
      return { 
        data: mockBooking, 
        error: {
          code: 'UNEXPECTED_ERROR',
          message: 'Using mock data due to unexpected error',
          details: error
        } 
      };
    }
  },

  // Get available drivers
  getAvailableDrivers: async (vehicleType?: string) => {
    try {
      let query = supabase
        .from('drivers')
        .select('*')
        .eq('is_available', true);

      if (vehicleType) {
        query = query.eq('vehicle_type', vehicleType);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error fetching available drivers:', error);
        
        // Return mock drivers if database fails
        const mockDrivers: Driver[] = [
          {
            id: 'mock_driver_1',
            name: 'John Smith',
            rating: 4.8,
            avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face',
            vehicle_type: vehicleType || 'standard',
            estimated_arrival: '5 min',
            distance: '1.2 km away',
            price: '₦2,500',
            total_rides: 1247,
            vehicle_plate: 'ABC123XYZ',
            is_available: true,
            current_latitude: 11.8469,
            current_longitude: 13.1571
          }
        ];
        
        return { data: mockDrivers, error: null };
      }

      return { data, error: null };
    } catch (error) {
      console.error('Unexpected error fetching drivers:', error);
      return { data: [], error: null }; // Return empty array instead of null for better UX
    }
  },

  // Create sample drivers (for initialization)
  createSampleDrivers: async () => {
    const sampleDrivers = [
      {
        id: 'driver_1',
        name: 'John Smith',
        rating: 4.8,
        avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face',
        vehicle_type: 'standard',
        estimated_arrival: '5 min',
        distance: '1.2 km away',
        price: '₦2,500',
        total_rides: 1247,
        vehicle_plate: 'ABC123XYZ',
        is_available: true,
        current_latitude: 11.8469,
        current_longitude: 13.1571
      },
      {
        id: 'driver_2',
        name: 'Sarah Johnson',
        rating: 4.9,
        avatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=150&h=150&fit=crop&crop=face',
        vehicle_type: 'premium',
        estimated_arrival: '7 min',
        distance: '2.1 km away',
        price: '₦3,800',
        total_rides: 892,
        vehicle_plate: 'DEF456XYZ',
        is_available: true,
        current_latitude: 11.8500,
        current_longitude: 13.1600
      },
      {
        id: 'driver_3',
        name: 'Mike Davis',
        rating: 4.7,
        avatar: 'https://images.unsplash.com/photo-1519244703995-f4e0f30006d5?w=150&h=150&fit=crop&crop=face',
        vehicle_type: 'standard',
        estimated_arrival: '3 min',
        distance: '0.8 km away',
        price: '₦2,300',
        total_rides: 1563,
        vehicle_plate: 'GHI789XYZ',
        is_available: true,
        current_latitude: 11.8450,
        current_longitude: 13.1550
      },
      {
        id: 'driver_4',
        name: 'Emily Wilson',
        rating: 4.9,
        avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face',
        vehicle_type: 'xl',
        estimated_arrival: '10 min',
        distance: '3.5 km away',
        price: '₦4,500',
        total_rides: 734,
        vehicle_plate: 'JKL012XYZ',
        is_available: true,
        current_latitude: 11.8550,
        current_longitude: 13.1650
      },
      {
        id: 'driver_5',
        name: 'David Brown',
        rating: 4.6,
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face',
        vehicle_type: 'standard',
        estimated_arrival: '6 min',
        distance: '1.8 km away',
        price: '₦2,700',
        total_rides: 1105,
        vehicle_plate: 'MNO345XYZ',
        is_available: true,
        current_latitude: 11.8480,
        current_longitude: 13.1580
      }
    ];

    try {
      // First, check if drivers already exist to avoid duplicates
      const { data: existingDrivers } = await supabase
        .from('drivers')
        .select('id')
        .in('id', sampleDrivers.map(d => d.id));

      const existingIds = existingDrivers?.map(d => d.id) || [];
      const driversToInsert = sampleDrivers.filter(driver => !existingIds.includes(driver.id));

      if (driversToInsert.length === 0) {
        console.log('✅ Sample drivers already exist');
        return { data: [], error: null };
      }

      const { data, error } = await supabase
        .from('drivers')
        .insert(driversToInsert)
        .select();

      if (error) {
        console.error('❌ Error creating sample drivers:', error);
        return { data: null, error };
      }

      console.log(`✅ Created ${driversToInsert.length} sample drivers`);
      return { data, error: null };

    } catch (error) {
      console.error('💥 Unexpected error creating sample drivers:', error);
      return { data: null, error };
    }
  },

  // Check table structure
  checkTableStructure: async () => {
    try {
      const requiredColumns = [
        'dropoff_address',
        'dropoff_latitude', 
        'dropoff_longitude',
        'estimated_price',
        'vehicle_type',
        'distance',
        'duration'
      ];

      const results = [];
      
      for (const column of requiredColumns) {
        const { error } = await supabase
          .from('bookings')
          .select(column)
          .limit(1);

        results.push({
          column,
          exists: !error,
          error: error?.message
        });
      }

      const missingColumns = results.filter(r => !r.exists).map(r => r.column);
      const isValid = missingColumns.length === 0;

      return {
        isValid,
        missingColumns,
        details: results
      };

    } catch (error) {
      console.error('Error checking table structure:', error);
      return {
        isValid: false,
        missingColumns: ['unknown'],
        details: [],
        error
      };
    }
  },

  // Get booking by ID
  getBooking: async (bookingId: string) => {
    try {
      const { data, error } = await supabase
        .from('bookings')
        .select(`
          *,
          driver:drivers(id, name, phone, vehicle_plate, rating, avatar_url)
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

  // Get user's bookings
  getUserBookings: async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('bookings')
        .select(`
          *,
          driver:drivers(id, name, phone, vehicle_plate, rating, avatar_url)
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching user bookings:', error);
        return { data: [], error: null }; // Return empty array for better UX
      }

      return { data, error: null };
    } catch (error) {
      console.error('Error fetching user bookings:', error);
      return { data: [], error: null }; // Return empty array for better UX
    }
  },

  // Update driver availability
  updateDriverAvailability: async (driverId: string, isAvailable: boolean) => {
    try {
      const { data, error } = await supabase
        .from('drivers')
        .update({ is_available: isAvailable })
        .eq('id', driverId)
        .select()
        .single();

      return { data, error };
    } catch (error) {
      console.error('Error updating driver availability:', error);
      return { data: null, error };
    }
  },

  // Get driver by ID
  getDriver: async (driverId: string) => {
    try {
      const { data, error } = await supabase
        .from('drivers')
        .select('*')
        .eq('id', driverId)
        .single();

      if (error) {
        console.error('Error fetching driver:', error);
        
        // Return mock driver if not found
        const mockDriver: Driver = {
          id: driverId,
          name: 'Available Driver',
          rating: 4.5,
          avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face',
          vehicle_type: 'standard',
          estimated_arrival: '5 min',
          distance: '1.5 km away',
          price: '₦2,500',
          total_rides: 1000,
          vehicle_plate: 'DRV-123',
          is_available: true,
          current_latitude: 11.8469,
          current_longitude: 13.1571
        };
        
        return { data: mockDriver, error: null };
      }

      return { data, error: null };
    } catch (error) {
      console.error('Unexpected error fetching driver:', error);
      return { data: null, error };
    }
  },

  // Update booking status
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

  // Complete booking with final price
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
  }
};