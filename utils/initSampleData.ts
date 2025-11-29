// utils/initSampleData.ts
import { BookingService } from './bookingService';

export const initializeSampleData = async () => {
  try {
    console.log('Initializing sample data...');
    
    // Create sample drivers
    const { data: drivers, error } = await BookingService.createSampleDrivers();
    
    if (error) {
      console.error('Error creating sample drivers:', error);
      return { success: false, error };
    }

    console.log('Sample drivers created successfully:', drivers?.length || 0);
    return { success: true, data: drivers };
    
  } catch (error) {
    console.error('Error initializing sample data:', error);
    return { success: false, error };
  }
};

// Optional: Function to check if sample data exists
export const checkSampleDataExists = async () => {
  try {
    const { data, error } = await BookingService.getAvailableDrivers();
    
    if (error) {
      console.error('Error checking sample data:', error);
      return false;
    }

    return data && data.length > 0;
  } catch (error) {
    console.error('Error checking sample data:', error);
    return false;
  }
};