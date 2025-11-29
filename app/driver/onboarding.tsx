import { supabase } from '../../utils/supabase';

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
          rating: 5.0, // Default rating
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

  // Update driver online status
  async updateDriverStatus(driverId: string, isOnline: boolean): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('drivers')
        .update({ is_online: isOnline })
        .eq('id', driverId);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error updating driver status:', error);
      return false;
    }
  }

  // Get nearby drivers within a radius (in kilometers)
  async getNearbyDrivers(
    location: { latitude: number; longitude: number },
    radiusKm: number = 10
  ): Promise<DatabaseDriver[]> {
    try {
      // For now, we'll return mock data since Supabase doesn't have native spatial queries
      // In production, you'd use PostGIS or similar for real spatial queries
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

      // Convert database drivers to our interface and add mock locations
      return drivers.map((driver, index) => ({
        id: driver.id,
        name: `Driver ${driver.id.slice(-4)}`, // Use part of ID as name
        rating: driver.rating || 4.5 + (Math.random() * 0.5), // Random rating between 4.5-5.0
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
    // Generate locations within ~2km radius
    const radius = 0.02; // ~2km in degrees
    const angle = (index * 72) * (Math.PI / 180); // Spread drivers in a circle
    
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
      {
        id: 'driver_3',
        name: 'Chinedu Okoro',
        rating: 4.7,
        location: this.generateNearbyLocation(center, 2),
        vehicle_type: 'standard',
        license_plate: 'BOR-GHI789',
        is_online: true,
        current_location: this.generateNearbyLocation(center, 2),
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