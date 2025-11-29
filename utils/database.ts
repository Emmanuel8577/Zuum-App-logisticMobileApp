import { supabase } from './supabase';

// Add these interfaces to your existing database.ts file
export interface Driver {
  id: string;
  name: string;
  email: string;
  phone: string;
  rating: number;
  totalRides: number;
  isAvailable: boolean;
  vehicleType: string;
  vehicleModel: string;
  vehiclePlate: string;
  licenseNumber: string;
  location?: {
    latitude: number;
    longitude: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface Booking {
  id: string;
  userId: string;
  driverId?: string;
  pickupLocation: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  dropoffLocation: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  status: 'pending' | 'accepted' | 'ongoing' | 'completed' | 'cancelled';
  estimatedPrice: number;
  finalPrice?: number;
  vehicleType: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Payment {
  id: string;
  userId: string;
  bookingId: string;
  amount: number;
  method: 'cash' | 'card' | 'wallet' | 'transfer';
  status: 'pending' | 'completed' | 'failed';
  createdAt: Date;
}

export interface DatabaseDriver {
  id: string;
  name: string;
  rating: number;
  location?: {
    latitude: number;
    longitude: number;
  };
  vehicle_type: string;
  license_plate: string;
  is_online: boolean;
  current_location?: {
    latitude: number;
    longitude: number;
  };
}

export interface CreateDriverData {
  user_id: string;
  vehicle_make: string;
  vehicle_model: string;
  license_plate: string;
  vehicle_type?: string;
}

export class DatabaseService {
  private static instance: DatabaseService;

  public static getInstance(): DatabaseService {
    if (!DatabaseService.instance) {
      DatabaseService.instance = new DatabaseService();
    }
    return DatabaseService.instance;
  }

  // Create a new driver profile
  async createDriver(driverData: CreateDriverData): Promise<DatabaseDriver | null> {
    try {
      const { data, error } = await supabase
        .from('drivers')
        .insert([{
          user_id: driverData.user_id,
          vehicle_make: driverData.vehicle_make,
          vehicle_model: driverData.vehicle_model,
          license_plate: driverData.license_plate,
          vehicle_type: driverData.vehicle_type || 'standard',
          is_online: false,
          rating: 5.0,
        }])
        .select()
        .single();

      if (error) {
        console.error('Supabase error creating driver:', error);
        throw error;
      }

      if (data) {
        return {
          id: data.id,
          name: `Driver ${data.id.slice(-4)}`,
          rating: data.rating,
          vehicle_type: data.vehicle_type,
          license_plate: data.license_plate,
          is_online: data.is_online,
          current_location: data.current_location,
        };
      }

      return null;
    } catch (error) {
      console.error('Error creating driver:', error);
      return null;
    }
  }

  // Get driver by user ID
  async getDriverByUserId(userId: string): Promise<DatabaseDriver | null> {
    try {
      const { data, error } = await supabase
        .from('drivers')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error) throw error;

      return data ? {
        id: data.id,
        name: `Driver ${data.id.slice(-4)}`,
        rating: data.rating,
        location: data.current_location,
        vehicle_type: data.vehicle_type,
        license_plate: data.license_plate,
        is_online: data.is_online,
        current_location: data.current_location,
      } : null;
    } catch (error) {
      console.error('Error getting driver by user ID:', error);
      return null;
    }
  }

  // Update driver availability
  async updateDriverAvailability(driverId: string, isAvailable: boolean): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('drivers')
        .update({ is_online: isAvailable })
        .eq('id', driverId);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error updating driver availability:', error);
      return false;
    }
  }

  // Get user bookings
  async getUserBookings(userId: string): Promise<Booking[]> {
    try {
      // For now, return mock data since we don't have the actual bookings table
      // In production, you would query your Supabase bookings table
      const mockBookings: Booking[] = [
        {
          id: '1',
          userId: userId,
          driverId: 'driver_1',
          pickupLocation: {
            latitude: 11.8469,
            longitude: 13.1571,
            address: 'Maiduguri Central Market'
          },
          dropoffLocation: {
            latitude: 11.8569,
            longitude: 13.1671,
            address: 'University of Maiduguri'
          },
          status: 'completed',
          estimatedPrice: 1500,
          finalPrice: 1500,
          vehicleType: 'sedan',
          createdAt: new Date('2024-01-15'),
          updatedAt: new Date('2024-01-15')
        },
        {
          id: '2',
          userId: userId,
          driverId: 'driver_2',
          pickupLocation: {
            latitude: 11.8369,
            longitude: 13.1471,
            address: 'Maiduguri International Airport'
          },
          dropoffLocation: {
            latitude: 11.8469,
            longitude: 13.1571,
            address: 'Maiduguri Central Market'
          },
          status: 'ongoing',
          estimatedPrice: 2500,
          vehicleType: 'suv',
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];
      
      return mockBookings;
    } catch (error) {
      console.error('Error getting user bookings:', error);
      return [];
    }
  }

  // Get payment history
  async getPaymentHistory(userId: string): Promise<Payment[]> {
    try {
      // For now, return mock data
      const mockPayments: Payment[] = [
        {
          id: '1',
          userId: userId,
          bookingId: '1',
          amount: 1500,
          method: 'cash',
          status: 'completed',
          createdAt: new Date('2024-01-15')
        },
        {
          id: '2',
          userId: userId,
          bookingId: '2',
          amount: 2500,
          method: 'transfer',
          status: 'pending',
          createdAt: new Date()
        }
      ];
      
      return mockPayments;
    } catch (error) {
      console.error('Error getting payment history:', error);
      return [];
    }
  }

  // Get nearby drivers
  async getNearbyDrivers(
    location: { latitude: number; longitude: number },
    radiusKm: number = 10
  ): Promise<DatabaseDriver[]> {
    try {
      const { data: drivers, error } = await supabase
        .from('drivers')
        .select('*')
        .eq('is_online', true);

      if (error) {
        console.error('Error fetching drivers:', error);
        return this.getMockDrivers(location);
      }

      if (!drivers || drivers.length === 0) {
        return this.getMockDrivers(location);
      }

      return drivers.map((driver, index) => ({
        id: driver.id,
        name: `Driver ${driver.id.slice(-4)}`,
        rating: driver.rating || 4.5 + (Math.random() * 0.5),
        location: driver.current_location || this.generateNearbyLocation(location, index),
        vehicle_type: driver.vehicle_type || 'standard',
        license_plate: driver.license_plate || `BOR-${Math.random().toString(36).substr(2, 6).toUpperCase()}`,
        is_online: driver.is_online,
        current_location: driver.current_location || this.generateNearbyLocation(location, index),
      }));
    } catch (error) {
      console.error('Error in getNearbyDrivers:', error);
      return this.getMockDrivers(location);
    }
  }

  // Generate a nearby location for mock drivers
  private generateNearbyLocation(center: { latitude: number; longitude: number }, index: number) {
    const radius = 0.02;
    const angle = (index * 72) * (Math.PI / 180);
    
    return {
      latitude: center.latitude + (radius * Math.cos(angle)),
      longitude: center.longitude + (radius * Math.sin(angle)),
    };
  }

  // Mock drivers for development
  private getMockDrivers(center: { latitude: number; longitude: number }): DatabaseDriver[] {
    const mockDrivers: DatabaseDriver[] = [
      {
        id: 'driver_1',
        name: 'Musa Ibrahim',
        rating: 4.8,
        location: this.generateNearbyLocation(center, 0),
        vehicle_type: 'standard',
        license_plate: 'BOR-ABC123',
        is_online: true,
        current_location: this.generateNearbyLocation(center, 0),
      },
      {
        id: 'driver_2',
        name: 'Ahmed Mohammed',
        rating: 4.9,
        location: this.generateNearbyLocation(center, 1),
        vehicle_type: 'comfort',
        license_plate: 'BOR-DEF456',
        is_online: true,
        current_location: this.generateNearbyLocation(center, 1),
      },
    ];

    return mockDrivers;
  }

  // Update driver location
  async updateDriverLocation(driverId: string, location: { latitude: number; longitude: number }) {
    try {
      const { error } = await supabase
        .from('drivers')
        .update({ current_location: location })
        .eq('id', driverId);

      if (error) throw error;
    } catch (error) {
      console.error('Error updating driver location:', error);
    }
  }

  // Get driver by ID
  async getDriverById(driverId: string): Promise<DatabaseDriver | null> {
    try {
      const { data, error } = await supabase
        .from('drivers')
        .select('*')
        .eq('id', driverId)
        .single();

      if (error) throw error;

      return data ? {
        id: data.id,
        name: `Driver ${data.id.slice(-4)}`,
        rating: data.rating || 4.5,
        location: data.current_location,
        vehicle_type: data.vehicle_type,
        license_plate: data.license_plate,
        is_online: data.is_online,
        current_location: data.current_location,
      } : null;
    } catch (error) {
      console.error('Error getting driver:', error);
      return null;
    }
  }

  // Delete driver (for cleanup)
  async deleteDriver(driverId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('drivers')
        .delete()
        .eq('id', driverId);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error deleting driver:', error);
      return false;
    }
  }
}