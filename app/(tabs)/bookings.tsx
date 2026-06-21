import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  Linking,
  Modal,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../utils/supabase';

const { width, height } = Dimensions.get('window');

// Enhanced location structure
interface LocationData {
  address?: string;
  name?: string;
  description?: string;
  formatted_address?: string;
  street?: string;
  title?: string;
  coordinate?: {
    latitude: number;
    longitude: number;
  };
  latitude?: number;
  longitude?: number;
  location?: {
    latitude: number;
    longitude: number;
  };
  additionalInfo?: string;
  landmark?: string;
  city?: string;
  state?: string;
  country?: string;
  postal_code?: string;
  user_address?: string; // User-friendly address from booking confirmation
}

interface Booking {
  id: string;
  user_id: string;
  driver_id?: string | null;
  pickup_location?: any;
  dropoff_location?: any;
  estimated_price?: number;
  final_price?: number | null;
  status?: string;
  vehicle_type?: string;
  payment_status?: string;
  rating?: number | null;
  distance?: string;
  duration?: string;
  created_at: string;
  updated_at: string;
  driver_name?: string;
  driver_phone?: string;
  driver_vehicle_plate?: string;
  driver_rating?: number;
  pickup_address?: string; // Direct address field from booking confirmation
  dropoff_address?: string; // Direct address field from booking confirmation
  pickup_city?: string;
  dropoff_city?: string;
  user_pickup_address?: string; // User-friendly pickup address
  user_dropoff_address?: string; // User-friendly dropoff address
}

const BookingsScreen: React.FC = () => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const { user } = useAuth();
  const fadeAnim = useState(new Animated.Value(0))[0];
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [bookingToDelete, setBookingToDelete] = useState<Booking | null>(null);
  const [deleteReason, setDeleteReason] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedBookingDetails, setSelectedBookingDetails] = useState<{
    booking: Booking;
    driverInfo: any;
    pickupAddress: string;
    dropoffAddress: string;
    pickupDetails: LocationData | null;
    dropoffDetails: LocationData | null;
    price: number;
    vehicleType: string;
    paymentStatus: string;
    duration: string;
    distance: string;
    fullPickupAddress: string;
    fullDropoffAddress: string;
  } | null>(null);
  
  const [deletingBookings, setDeletingBookings] = useState<Record<string, boolean>>({});

  useEffect(() => {
    loadBookings();
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, [user]);

  const loadBookings = async () => {
    if (!user) {
      console.log('No user found');
      setLoading(false);
      setRefreshing(false);
      return;
    }
    
    try {
      setLoading(true);
      
      // Add a timeout for slow connections
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Request timeout')), 15000)
      );
      
      const bookingsPromise = supabase
        .from('bookings')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      const { data: bookingsData, error: bookingsError } = await Promise.race([
        bookingsPromise,
        timeoutPromise
      ]) as any;

      if (bookingsError) {
        console.error('Supabase error:', bookingsError);
        Alert.alert('Error', 'Failed to load bookings. Please check your connection.');
        return;
      }

      console.log('Bookings loaded:', bookingsData?.length || 0);
      
      // If we have driver_ids, we need to fetch driver details separately
      const bookingsWithDriverInfo = [...(bookingsData || [])];
      
      // Check if any bookings have driver_id
      const bookingsWithDriverIds = bookingsData?.filter((b: Booking) => b.driver_id) || [];
      
      if (bookingsWithDriverIds.length > 0) {
        console.log(`Found ${bookingsWithDriverIds.length} bookings with driver_id`);
        
        // Try to fetch drivers in batches if there are many
       const driverIds = [...new Set(bookingsWithDriverIds.map((b: Booking) => b.driver_id).filter((id: string | null | undefined): id is string => !!id))];
        
        if (driverIds.length > 0) {
          try {
            // FIXED: Use license_plate instead of vehicle_plate
            const { data: driversData, error: driversError } = await supabase
              .from('drivers')
              .select('id, name, phone, license_plate, rating')
              .in('id', driverIds);

            if (!driversError && driversData) {
              console.log('Drivers data loaded:', driversData.length);
              
              // Create a map for quick lookup
              const driversMap = new Map();
              driversData.forEach((driver: any) => {
                driversMap.set(driver.id, driver);
              });
              
              // Enrich bookings with driver info
              bookingsWithDriverInfo.forEach((booking: Booking) => {
                if (booking.driver_id) {
                  const driver = driversMap.get(booking.driver_id);
                  if (driver) {
                    // Add driver info to booking
                    booking.driver_name = driver.name || booking.driver_name;
                    booking.driver_phone = driver.phone || booking.driver_phone;
                    // FIXED: Use license_plate instead of vehicle_plate
                    booking.driver_vehicle_plate = driver.license_plate || booking.driver_vehicle_plate;
                    booking.driver_rating = driver.rating || booking.driver_rating;
                  }
                }
              });
            } else {
              console.log('Could not fetch drivers table, using existing booking data:', driversError?.message);
            }
          } catch (driverFetchError) {
            console.log('Error fetching drivers, using existing data:', driverFetchError);
          }
        }
      }
      
      setBookings(bookingsWithDriverInfo);
    } catch (error: any) {
      console.error('Error loading bookings:', error);
      if (error.message === 'Request timeout') {
        Alert.alert('Connection Timeout', 'Please check your internet connection and try again.');
      } else {
        Alert.alert('Error', 'Failed to load bookings');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Add the missing onRefresh function
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadBookings();
  }, []);

  // Enhanced function to parse location data
  const parseLocation = (location: any): LocationData | null => {
    if (!location || location === 'null' || location === 'undefined' || location === '') {
      return null;
    }
    
    try {
      // If it's a string, try to parse it as JSON
      if (typeof location === 'string') {
        try {
          return JSON.parse(location);
        } catch (e) {
          // If parsing fails, treat it as a plain address
          return { address: location };
        }
      }
      
      // If it's already an object, return it
      if (typeof location === 'object') {
        return location;
      }
      
      return null;
    } catch (error) {
      console.error('Error parsing location:', error);
      return null;
    }
  };

  // Get short address (first line only) - optimized for card display
  const getShortAddress = (location: any, directAddress?: string): string => {
    // First check direct address fields
    if (directAddress && directAddress.trim() !== '') {
      // Take only first line of address
      return directAddress.split('\n')[0];
    }
    
    // Then check user-friendly address in location object
    if (location?.user_address) {
      return location.user_address.split('\n')[0];
    }
    
    const parsed = parseLocation(location);
    
    if (!parsed) {
      return 'Location not specified';
    }
    
    if (parsed.address) {
      // Take only first line of address
      return parsed.address.split('\n')[0];
    }
    if (parsed.name) return parsed.name;
    if (parsed.formatted_address) {
      return parsed.formatted_address.split(',')[0];
    }
    if (parsed.street) return parsed.street;
    if (parsed.title) return parsed.title;
    
    // Fallback to detailed address but truncated
    const detailed = getDetailedAddress(location);
    return detailed.split('\n')[0].substring(0, 50) + (detailed.split('\n')[0].length > 50 ? '...' : '');
  };

  // Get detailed address information for modal view
  const getDetailedAddress = (location: any, directAddress?: string): string => {
    // First check direct address fields
    if (directAddress && directAddress.trim() !== '') {
      return directAddress;
    }
    
    const parsed = parseLocation(location);
    
    if (!parsed) {
      return 'Location not specified';
    }
    
    let details = '';
    
    // Build address from components
    if (parsed.address) details = parsed.address;
    else if (parsed.name) details = parsed.name;
    else if (parsed.formatted_address) details = parsed.formatted_address;
    else if (parsed.street) details = parsed.street;
    
    // Add city, state, country if available
    const cityStateCountry = [];
    if (parsed.city) cityStateCountry.push(parsed.city);
    if (parsed.state) cityStateCountry.push(parsed.state);
    if (parsed.country) cityStateCountry.push(parsed.country);
    
    if (cityStateCountry.length > 0) {
      if (details) details += '\n';
      details += cityStateCountry.join(', ');
    }
    
    // Add postal code if available
    if (parsed.postal_code) {
      if (details) details += '\n';
      details += `Postal Code: ${parsed.postal_code}`;
    }
    
    // Add landmark if available
    if (parsed.landmark) {
      if (details) details += '\n';
      details += `Near: ${parsed.landmark}`;
    }
    
    // Add additional info if available
    if (parsed.additionalInfo) {
      if (details) details += '\n';
      details += `Additional Info: ${parsed.additionalInfo}`;
    }
    
    // Add coordinates if available
    const lat = parsed.latitude || parsed.coordinate?.latitude || parsed.location?.latitude;
    const lng = parsed.longitude || parsed.coordinate?.longitude || parsed.location?.longitude;
    
    if (lat !== undefined && lng !== undefined) {
      if (details) details += '\n';
      details += `Coordinates: ${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    }
    
    return details || 'Location not specified';
  };

  // Get full address with all details for modal
  const getFullAddress = (location: any, directAddress?: string): string => {
    // First check direct address fields
    if (directAddress && directAddress.trim() !== '') {
      let fullAddress = directAddress;
      
      // Add coordinates if available
      const parsed = parseLocation(location);
      if (parsed) {
        const lat = parsed.latitude || parsed.coordinate?.latitude || parsed.location?.latitude;
        const lng = parsed.longitude || parsed.coordinate?.longitude || parsed.location?.longitude;
        
        if (lat !== undefined && lng !== undefined) {
          fullAddress += `\n\n📍 Coordinates: ${lat.toFixed(6)}, ${lng.toFixed(6)}`;
          fullAddress += `\n📍 Open in Google Maps: https://maps.google.com/?q=${lat},${lng}`;
        }
      }
      
      return fullAddress;
    }
    
    const parsed = parseLocation(location);
    
    if (!parsed) {
      return 'Location not specified';
    }
    
    let fullAddress = '';
    
    // Street address
    if (parsed.address) fullAddress = parsed.address;
    else if (parsed.street) fullAddress = parsed.street;
    
    // City, State, Country
    const locationParts = [];
    if (parsed.city) locationParts.push(parsed.city);
    if (parsed.state) locationParts.push(parsed.state);
    if (parsed.country) locationParts.push(parsed.country);
    
    if (locationParts.length > 0) {
      if (fullAddress) fullAddress += '\n';
      fullAddress += locationParts.join(', ');
    }
    
    // Postal code
    if (parsed.postal_code) {
      if (fullAddress) fullAddress += '\n';
      fullAddress += `Postal Code: ${parsed.postal_code}`;
    }
    
    // Coordinates
    const lat = parsed.latitude || parsed.coordinate?.latitude || parsed.location?.latitude;
    const lng = parsed.longitude || parsed.coordinate?.longitude || parsed.location?.longitude;
    
    if (lat !== undefined && lng !== undefined) {
      if (fullAddress) fullAddress += '\n\n';
      fullAddress += `📍 Coordinates: ${lat.toFixed(6)}, ${lng.toFixed(6)}`;
      fullAddress += `\n📍 Open in Google Maps: https://maps.google.com/?q=${lat},${lng}`;
    }
    
    // Additional information
    if (parsed.landmark) {
      if (fullAddress) fullAddress += '\n\n';
      fullAddress += `📍 Landmark: ${parsed.landmark}`;
    }
    
    if (parsed.additionalInfo) {
      if (fullAddress) fullAddress += '\n\n';
      fullAddress += `📝 Additional Info: ${parsed.additionalInfo}`;
    }
    
    return fullAddress || 'Location not specified';
  };

  // Get city name from location
  const getCityFromLocation = (location: any): string => {
    const parsed = parseLocation(location);
    
    if (!parsed) return '';
    
    if (parsed.city) return parsed.city;
    
    // Try to extract city from address
    if (parsed.address) {
      const addressParts = parsed.address.split(',');
      if (addressParts.length >= 2) {
        return addressParts[addressParts.length - 2].trim();
      }
    }
    
    if (parsed.formatted_address) {
      const addressParts = parsed.formatted_address.split(',');
      if (addressParts.length >= 2) {
        return addressParts[addressParts.length - 2].trim();
      }
    }
    
    return '';
  };

  const getStatusColor = (status?: string) => {
    if (!status) return '#6B7280';
    
    switch (status.toLowerCase()) {
      case 'completed':
        return '#10B981';
      case 'ongoing':
      case 'active':
        return '#3B82F6';
      case 'accepted':
        return '#F59E0B';
      case 'requested':
      case 'pending':
        return '#6B7280';
      case 'cancelled':
        return '#EF4444';
      default:
        return '#6B7280';
    }
  };

  const getStatusIcon = (status?: string) => {
    if (!status) return 'help-circle';
    
    switch (status.toLowerCase()) {
      case 'completed':
        return 'checkmark-circle';
      case 'ongoing':
      case 'active':
        return 'car-sport';
      case 'accepted':
        return 'time';
      case 'requested':
      case 'pending':
        return 'hourglass';
      case 'cancelled':
        return 'close-circle';
      default:
        return 'help-circle';
    }
  };

  const getStatusText = (status?: string) => {
    if (!status) return 'Unknown';
    
    switch (status.toLowerCase()) {
      case 'completed':
        return 'Completed';
      case 'ongoing':
      case 'active':
        return 'Active';
      case 'accepted':
        return 'Accepted';
      case 'requested':
      case 'pending':
        return 'Pending';
      case 'cancelled':
        return 'Cancelled';
      default:
        return status.charAt(0).toUpperCase() + status.slice(1);
    }
  };

  const getVehicleIcon = (vehicleType?: string) => {
    if (!vehicleType) return 'car';
    
    switch (vehicleType.toLowerCase()) {
      case 'premium':
        return 'diamond';
      case 'suv':
        return 'car';
      case 'bike':
        return 'bicycle';
      default:
        return 'car';
    }
  };

  const isActiveTrip = (booking: Booking): boolean => {
    const status = booking.status?.toLowerCase();
    return status === 'ongoing' || status === 'active' || status === 'accepted' || status === 'requested' || status === 'pending';
  };

  const filteredBookings = bookings.filter(booking => {
    if (selectedFilter === 'all') return true;
    if (selectedFilter === 'active') return isActiveTrip(booking);
    if (selectedFilter === 'inactive') return !isActiveTrip(booking);
    return true;
  });

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const month = months[date.getMonth()];
      const day = date.getDate();
      const year = date.getFullYear();
      
      let hours = date.getHours();
      const minutes = date.getMinutes().toString().padStart(2, '0');
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12;
      hours = hours ? hours : 12;
      
      return `${month} ${day}, ${year} • ${hours}:${minutes} ${ampm}`;
    } catch (error) {
      return 'Invalid date';
    }
  };

  const openInMaps = (location: any) => {
    const parsed = parseLocation(location);
    
    if (!parsed) {
      Alert.alert('Error', 'Location data not available');
      return;
    }
    
    let latitude = 0;
    let longitude = 0;
    let address = 'Location';
    
    // Extract coordinates
    latitude = parsed.latitude || parsed.coordinate?.latitude || parsed.location?.latitude || 0;
    longitude = parsed.longitude || parsed.coordinate?.longitude || parsed.location?.longitude || 0;
    
    // Extract address for label
    if (parsed.address) address = parsed.address;
    else if (parsed.name) address = parsed.name;
    else if (parsed.formatted_address) address = parsed.formatted_address;
    
    if (latitude === 0 && longitude === 0) {
      Alert.alert('Error', 'Location coordinates not available');
      return;
    }

    const url = Platform.select({
      ios: `maps://?q=${latitude},${longitude}`,
      android: `geo:${latitude},${longitude}?q=${latitude},${longitude}(${encodeURIComponent(address)})`,
      default: `https://maps.google.com/?q=${latitude},${longitude}`
    });

    if (url) {
      Linking.openURL(url).catch(err => {
        console.error('Error opening maps:', err);
        Alert.alert('Error', 'Could not open maps app');
      });
    }
  };

  const getDriverInfo = (booking: Booking) => {
    // Priority: driver_name from booking, then from drivers table
    if (booking.driver_name) {
      return {
        name: booking.driver_name,
        phone: booking.driver_phone || 'Not available',
        plate: booking.driver_vehicle_plate || 'Not assigned',
        rating: booking.driver_rating || null
      };
    }
    
    if (booking.driver_id) {
      return {
        name: 'Driver assigned',
        phone: 'Check app for details',
        plate: 'Not assigned',
        rating: null
      };
    }
    
    return {
      name: 'Awaiting driver',
      phone: 'Not available',
      plate: 'Not assigned',
      rating: null
    };
  };

  const getPrice = (booking: Booking) => {
    return booking.final_price || booking.estimated_price || 0;
  };

  const getVehicleType = (booking: Booking) => {
    return booking.vehicle_type || 'Standard';
  };

  const getPaymentStatus = (booking: Booking) => {
    return booking.payment_status || 'pending';
  };

  const getDuration = (booking: Booking) => {
    return booking.duration || 'N/A';
  };

  const getDistance = (booking: Booking) => {
    return booking.distance || 'N/A';
  };

  const canCancelBooking = (booking: Booking) => {
    const status = booking.status?.toLowerCase();
    return status === 'requested' || status === 'pending' || status === 'accepted';
  };

  const cancelBooking = async (booking: Booking) => {
    if (!canCancelBooking(booking)) {
      Alert.alert('Cannot Cancel', 'This trip cannot be cancelled at this stage.');
      return;
    }

    Alert.alert(
      'Cancel Trip',
      'Are you sure you want to cancel this trip?',
      [
        {
          text: 'No',
          style: 'cancel',
        },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('bookings')
                .update({ 
                  status: 'cancelled',
                  updated_at: new Date().toISOString()
                })
                .eq('id', booking.id);

              if (error) throw error;

              Alert.alert('Success', 'Trip cancelled successfully.');
              loadBookings();
            } catch (error) {
              console.error('Error cancelling booking:', error);
              Alert.alert('Error', 'Failed to cancel trip. Please try again.');
            }
          },
        },
      ]
    );
  };

  const handleDeleteBooking = (booking: Booking) => {
    setBookingToDelete(booking);
    setDeleteReason('');
    setShowDeleteModal(true);
  };

  const confirmDeleteBooking = async () => {
    if (!bookingToDelete) {
      return;
    }

    const bookingId = bookingToDelete.id;
    console.log(`Attempting to delete booking ID: ${bookingId}`);
    
    setDeleteLoading(true);
    setDeletingBookings(prev => ({ ...prev, [bookingId]: true }));
    
    try {
      // First, get a reference to the booking we're deleting for logging
      console.log('Booking to delete:', bookingToDelete);
      
      // Delete from database FIRST
      console.log('Deleting from database...');
      const { data, error } = await supabase
        .from('bookings')
        .delete()
        .eq('id', bookingId)
        .select(); // Add select to see what was deleted

      console.log('Database delete response:', { data, error });

      if (error) {
        console.error('Database delete error details:', {
          message: error.message,
          code: error.code,
          details: error.details,
          hint: error.hint
        });
        throw error;
      }

      if (data && data.length > 0) {
        console.log(`Successfully deleted ${data.length} booking(s) from database`);
      } else {
        console.log('No data returned from delete operation');
      }

      // Then remove from UI state
      console.log('Removing from UI state...');
      setBookings(prevBookings => {
        const newBookings = prevBookings.filter(booking => booking.id !== bookingId);
        console.log(`UI state updated: ${prevBookings.length} -> ${newBookings.length} bookings`);
        return newBookings;
      });

      Alert.alert('Success', 'Booking deleted successfully.');
      
      setShowDeleteModal(false);
      setBookingToDelete(null);
      setDeleteReason('');
      
    } catch (error: any) {
      console.error('Complete error deleting booking:', error);
      
      if (error.code === '23503') {
        Alert.alert(
          'Cannot Delete', 
          'This booking has related records in other tables. Please contact support.'
        );
      } else if (error.code === 'PGRST116') {
        Alert.alert('Error', 'Booking not found in database.');
      } else {
        Alert.alert('Error', `Failed to delete booking: ${error.message || 'Unknown error'}`);
      }
      
      // Reload from server to restore correct state
      console.log('Reloading bookings after error...');
      loadBookings();
    } finally {
      setDeleteLoading(false);
      setTimeout(() => {
        setDeletingBookings(prev => {
          const newState = { ...prev };
          delete newState[bookingId];
          console.log(`Cleaned up deleting state for booking ${bookingId}`);
          return newState;
        });
      }, 500);
    }
  };

  const hasCoordinates = (location: any): boolean => {
    const parsed = parseLocation(location);
    
    if (!parsed) return false;
    
    const lat = parsed.latitude || parsed.coordinate?.latitude || parsed.location?.latitude;
    const lng = parsed.longitude || parsed.coordinate?.longitude || parsed.location?.longitude;
    
    return lat !== undefined && lng !== undefined;
  };

  const showBookingDetails = (booking: Booking) => {
    const driverInfo = getDriverInfo(booking);
    const pickupLocation = parseLocation(booking.pickup_location);
    const dropoffLocation = parseLocation(booking.dropoff_location);
    
    // Use direct address fields if available, otherwise fall back to location parsing
    const pickupAddress = getShortAddress(booking.pickup_location, booking.pickup_address || booking.user_pickup_address);
    const dropoffAddress = getShortAddress(booking.dropoff_location, booking.dropoff_address || booking.user_dropoff_address);
    
    const fullPickupAddress = getFullAddress(booking.pickup_location, booking.pickup_address || booking.user_pickup_address);
    const fullDropoffAddress = getFullAddress(booking.dropoff_location, booking.dropoff_address || booking.user_dropoff_address);
    
    const pickupCity = getCityFromLocation(booking.pickup_location);
    const dropoffCity = getCityFromLocation(booking.dropoff_location);

    const price = getPrice(booking);
    const vehicleType = getVehicleType(booking);
    const paymentStatus = getPaymentStatus(booking);
    const duration = getDuration(booking);
    const distance = getDistance(booking);

    setSelectedBookingDetails({
      booking,
      driverInfo,
      pickupAddress,
      dropoffAddress,
      pickupDetails: pickupLocation,
      dropoffDetails: dropoffLocation,
      price,
      vehicleType,
      paymentStatus,
      duration,
      distance,
      fullPickupAddress,
      fullDropoffAddress
    });
    setShowDetailsModal(true);
  };

  const handleBookingPress = (booking: Booking) => {
    showBookingDetails(booking);
  };

  const DetailRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}:</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );

  const FilterButton = ({ status, text }: { status: typeof selectedFilter, text: string }) => (
    <TouchableOpacity
      style={[
        styles.filterButton,
        selectedFilter === status && styles.filterButtonActive
      ]}
      onPress={() => setSelectedFilter(status)}
    >
      <Text style={[
        styles.filterButtonText,
        selectedFilter === status && styles.filterButtonTextActive
      ]}>
        {text}
      </Text>
    </TouchableOpacity>
  );

  const renderDeleteButton = (booking: Booking) => {
    if (deletingBookings[booking.id]) {
      return (
        <View style={styles.deleteButton}>
          <ActivityIndicator size="small" color="#EF4444" />
          <Text style={[styles.deleteButtonText, { marginLeft: 4 }]}>Deleting...</Text>
        </View>
      );
    }
    
    return (
      <TouchableOpacity 
        style={styles.deleteButton}
        onPress={() => handleDeleteBooking(booking)}
        disabled={deletingBookings[booking.id]}
      >
        <Ionicons name="trash-outline" size={14} color="#EF4444" />
        <Text style={styles.deleteButtonText}>Delete</Text>
      </TouchableOpacity>
    );
  };

  // Add price formatting helper
  const formatPrice = (price: number) => {
    return `₦${price.toLocaleString('en-NG', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  // Add loading skeleton for better UX
  const BookingSkeleton = () => (
    <View style={styles.skeletonCard}>
      <View style={styles.skeletonHeader}>
        <View style={[styles.skeletonBox, { width: 100, height: 20 }]} />
        <View style={[styles.skeletonBox, { width: 80, height: 30 }]} />
      </View>
      <View style={styles.skeletonRoute}>
        <View style={[styles.skeletonBox, { width: '80%', height: 16 }]} />
        <View style={[styles.skeletonBox, { width: '70%', height: 16, marginTop: 8 }]} />
      </View>
      <View style={[styles.skeletonBox, { width: '60%', height: 16, marginTop: 16 }]} />
      <View style={[styles.skeletonBox, { width: '40%', height: 16, marginTop: 8 }]} />
    </View>
  );

  if (loading && bookings.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <View style={styles.header}>
          <Text style={styles.headerTitle}>My Bookings</Text>
          <Text style={styles.headerSubtitle}>Loading your trips...</Text>
        </View>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {[1, 2, 3].map((i) => (
            <BookingSkeleton key={i} />
          ))}
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#0282F8" />
          <Text style={styles.loadingText}>Loading bookings...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      
      {/* Add top margin to account for bottom tabs */}
      <View style={styles.topSpacer} />
      
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Bookings</Text>
        <Text style={styles.headerSubtitle}>
          {filteredBookings.length} {filteredBookings.length === 1 ? 'booking' : 'bookings'} found
        </Text>
      </View>

      <View style={styles.filterContainer}>
        <FilterButton status="all" text="All Trips" />
        <FilterButton status="active" text="Active Trips" />
        <FilterButton status="inactive" text="Inactive Trips" />
      </View>

      <Animated.ScrollView 
        style={[styles.content, { opacity: fadeAnim }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#0282F8']}
            tintColor="#0282F8"
            progressBackgroundColor="#FFFFFF"
            title="Pull to refresh"
            titleColor="#6B7280"
          />
        }
        contentContainerStyle={styles.scrollContent}
      >
        {filteredBookings.length > 0 ? (
          filteredBookings.map((booking) => {
            const driverInfo = getDriverInfo(booking);
            const price = getPrice(booking);
            const vehicleType = getVehicleType(booking);
            const paymentStatus = getPaymentStatus(booking);
            const duration = getDuration(booking);
            const distance = getDistance(booking);
            const isActive = isActiveTrip(booking);
            
            const pickupCity = getCityFromLocation(booking.pickup_location);
            const dropoffCity = getCityFromLocation(booking.dropoff_location);
            
            // Use direct address fields if available
            const pickupAddress = getShortAddress(
              booking.pickup_location, 
              booking.pickup_address || booking.user_pickup_address
            );
            const dropoffAddress = getShortAddress(
              booking.dropoff_location, 
              booking.dropoff_address || booking.user_dropoff_address
            );
            
            return (
              <TouchableOpacity 
                key={booking.id} 
                style={styles.bookingCard}
                onPress={() => handleBookingPress(booking)}
                activeOpacity={0.7}
                disabled={deletingBookings[booking.id]}
              >
                <View style={styles.cardHeader}>
                  <View style={styles.vehicleInfo}>
                    <Ionicons 
                      name={getVehicleIcon(vehicleType) as any} 
                      size={20} 
                      color="#0282F8" 
                    />
                    <Text style={styles.vehicleType}>
                      {vehicleType.charAt(0).toUpperCase() + vehicleType.slice(1)}
                    </Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(booking.status) }]}>
                    <Ionicons 
                      name={getStatusIcon(booking.status) as any} 
                      size={14} 
                      color="white" 
                    />
                    <Text style={styles.statusText}>
                      {getStatusText(booking.status)}
                    </Text>
                  </View>
                </View>

                <View style={styles.routeContainer}>
                  <View style={styles.routeItem}>
                    <View style={[styles.locationDot, { backgroundColor: '#10B981' }]} />
                    <View style={styles.locationTextContainer}>
                      <Text style={styles.routeLabel}>From:</Text>
                      <Text style={styles.routeText} numberOfLines={2}>
                        {pickupAddress}
                      </Text>
                      {pickupCity ? (
                        <Text style={styles.cityText}>{pickupCity}</Text>
                      ) : null}
                    </View>
                  </View>
                  <View style={styles.routeLine} />
                  <View style={styles.routeItem}>
                    <View style={[styles.locationDot, { backgroundColor: '#EF4444' }]} />
                    <View style={styles.locationTextContainer}>
                      <Text style={styles.routeLabel}>To:</Text>
                      <Text style={styles.routeText} numberOfLines={2}>
                        {dropoffAddress}
                      </Text>
                      {dropoffCity ? (
                        <Text style={styles.cityText}>{dropoffCity}</Text>
                      ) : null}
                    </View>
                  </View>
                </View>

                <View style={styles.driverContainer}>
                  <View style={styles.driverInfo}>
                    <Ionicons name="person" size={16} color="#6B7280" />
                    <Text style={styles.driverText}>{driverInfo.name}</Text>
                    {driverInfo.rating && (
                      <View style={styles.ratingContainer}>
                        <Ionicons name="star" size={12} color="#F59E0B" />
                        <Text style={styles.ratingText}>{driverInfo.rating.toFixed(1)}</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.plateText}>{driverInfo.plate}</Text>
                </View>

                <View style={styles.tripDetails}>
                  <View style={styles.detailItem}>
                    <Ionicons name="time" size={14} color="#6B7280" />
                    <Text style={styles.detailText}>{duration} min</Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Ionicons name="location" size={14} color="#6B7280" />
                    <Text style={styles.detailText}>{distance} km</Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Ionicons name="calendar" size={14} color="#6B7280" />
                    <Text style={styles.detailText}>
                      {formatDate(booking.created_at)}
                    </Text>
                  </View>
                </View>

                <View style={styles.cardFooter}>
                  <View style={styles.paymentInfo}>
                    <Text style={styles.paymentStatus}>
                      Payment: {paymentStatus}
                    </Text>
                    <View style={styles.actionButtons}>
                      {isActive && canCancelBooking(booking) && (
                        <TouchableOpacity 
                          style={styles.cancelButton}
                          onPress={() => cancelBooking(booking)}
                          disabled={deletingBookings[booking.id]}
                        >
                          <Ionicons name="close-circle" size={14} color="#EF4444" />
                          <Text style={styles.cancelButtonText}>Cancel Trip</Text>
                        </TouchableOpacity>
                      )}
                      {renderDeleteButton(booking)}
                    </View>
                  </View>
                  <Text style={styles.price}>
                    {formatPrice(price)}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })
        ) : (
          <View style={styles.emptyContainer}>
            <Ionicons name="receipt-outline" size={80} color="#D1D5DB" />
            <Text style={styles.emptyTitle}>No bookings found</Text>
            <Text style={styles.emptySubtitle}>
              {selectedFilter === 'all' 
                ? "You haven't made any bookings yet"
                : `No ${selectedFilter === 'active' ? 'active' : 'inactive'} trips found`
              }
            </Text>
            <TouchableOpacity 
              style={styles.bookRideButton} 
              onPress={() => router.push('/(tabs)/home')}
            >
              <Text style={styles.bookRideText}>Book Your First Ride</Text>
            </TouchableOpacity>
          </View>
        )}
        
        {/* Add bottom padding to account for bottom tabs */}
        <View style={styles.bottomSpacer} />
      </Animated.ScrollView>

      {/* Custom Booking Details Modal */}
      <Modal
        visible={showDetailsModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowDetailsModal(false)}
      >
        <View style={styles.detailsModalOverlay}>
          <View style={styles.detailsModalContent}>
            <View style={styles.detailsModalHeader}>
              <Text style={styles.detailsModalTitle}>Booking Details</Text>
              <TouchableOpacity 
                style={styles.closeModalButton}
                onPress={() => setShowDetailsModal(false)}
              >
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.detailsScrollView}>
              {selectedBookingDetails && (
                <>
                  <View style={styles.detailsSection}>
                    <Text style={styles.detailsSectionTitle}>Trip Information</Text>
                    <DetailRow label="Status" value={getStatusText(selectedBookingDetails.booking.status)} />
                    <DetailRow label="Vehicle Type" value={selectedBookingDetails.vehicleType} />
                    <DetailRow label="Distance" value={`${selectedBookingDetails.distance} km`} />
                    <DetailRow label="Duration" value={`${selectedBookingDetails.duration} min`} />
                    <DetailRow label="Price" value={formatPrice(selectedBookingDetails.price)} />
                    <DetailRow label="Payment" value={selectedBookingDetails.paymentStatus} />
                    <DetailRow label="Booked On" value={formatDate(selectedBookingDetails.booking.created_at)} />
                  </View>

                  <View style={styles.detailsSection}>
                    <Text style={styles.detailsSectionTitle}>Pickup Location</Text>
                    <View style={styles.locationDetailContainer}>
                      <View style={styles.locationHeader}>
                        <Ionicons name="location" size={20} color="#10B981" />
                        <Text style={styles.locationTitle}>Pickup Address</Text>
                      </View>
                      <Text style={styles.locationFullText}>
                        {selectedBookingDetails.fullPickupAddress}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.detailsSection}>
                    <Text style={styles.detailsSectionTitle}>Dropoff Location</Text>
                    <View style={styles.locationDetailContainer}>
                      <View style={styles.locationHeader}>
                        <Ionicons name="location" size={20} color="#EF4444" />
                        <Text style={styles.locationTitle}>Destination Address</Text>
                      </View>
                      <Text style={styles.locationFullText}>
                        {selectedBookingDetails.fullDropoffAddress}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.detailsSection}>
                    <Text style={styles.detailsSectionTitle}>Driver Information</Text>
                    <DetailRow label="Driver" value={selectedBookingDetails.driverInfo.name} />
                    <DetailRow label="Phone" value={selectedBookingDetails.driverInfo.phone} />
                    <DetailRow label="Vehicle Plate" value={selectedBookingDetails.driverInfo.plate} />
                    {selectedBookingDetails.driverInfo.rating && (
                      <DetailRow label="Rating" value={`${selectedBookingDetails.driverInfo.rating.toFixed(1)} ⭐`} />
                    )}
                  </View>
                </>
              )}
            </ScrollView>

            <View style={styles.detailsModalActions}>
              {selectedBookingDetails && (
                <>
                  {/* Open in Maps Buttons */}
                  {(selectedBookingDetails.pickupDetails && hasCoordinates(selectedBookingDetails.pickupDetails)) && (
                    <TouchableOpacity 
                      style={styles.mapButton}
                      onPress={() => {
                        setShowDetailsModal(false);
                        setTimeout(() => openInMaps(selectedBookingDetails.pickupDetails), 300);
                      }}
                    >
                      <Ionicons name="map-outline" size={20} color="#0282F8" />
                      <Text style={styles.mapButtonText}>Open Pickup in Maps</Text>
                    </TouchableOpacity>
                  )}
                  
                  {(selectedBookingDetails.dropoffDetails && hasCoordinates(selectedBookingDetails.dropoffDetails)) && (
                    <TouchableOpacity 
                      style={styles.mapButton}
                      onPress={() => {
                        setShowDetailsModal(false);
                        setTimeout(() => openInMaps(selectedBookingDetails.dropoffDetails), 300);
                      }}
                    >
                      <Ionicons name="map-outline" size={20} color="#0282F8" />
                      <Text style={styles.mapButtonText}>Open Destination in Maps</Text>
                    </TouchableOpacity>
                  )}
                  
                  {/* Call Driver Button */}
                  {selectedBookingDetails.driverInfo.phone && selectedBookingDetails.driverInfo.phone !== 'Not available' && (
                    <TouchableOpacity 
                      style={styles.callButton}
                      onPress={() => {
                        setShowDetailsModal(false);
                        setTimeout(() => {
                          Alert.alert('Call Driver', `Call ${selectedBookingDetails.driverInfo.name} at ${selectedBookingDetails.driverInfo.phone}?`, [
                            { text: 'Cancel', style: 'cancel' },
                            { text: 'Call', style: 'default', onPress: () => {
                              Linking.openURL(`tel:${selectedBookingDetails.driverInfo.phone}`).catch(err => {
                                console.error('Error calling:', err);
                                Alert.alert('Error', 'Could not make phone call');
                              });
                            }}
                          ]);
                        }, 300);
                      }}
                    >
                      <Ionicons name="call-outline" size={20} color="#34C759" />
                      <Text style={styles.callButtonText}>Call Driver</Text>
                    </TouchableOpacity>
                  )}
                  
                  {/* Delete Button */}
                  <TouchableOpacity 
                    style={styles.deleteTripButton}
                    onPress={() => {
                      setShowDetailsModal(false);
                      setTimeout(() => handleDeleteBooking(selectedBookingDetails.booking), 300);
                    }}
                    disabled={deletingBookings[selectedBookingDetails.booking.id]}
                  >
                    {deletingBookings[selectedBookingDetails.booking.id] ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <>
                        <Ionicons name="trash-outline" size={20} color="#FFFFFF" />
                        <Text style={styles.deleteTripButtonText}>Delete This Trip</Text>
                      </>
                    )}
                  </TouchableOpacity>
                  
                  {/* Action Buttons */}
                  <View style={styles.actionButtonsRow}>
                    {canCancelBooking(selectedBookingDetails.booking) && (
                      <TouchableOpacity 
                        style={styles.cancelActionButton}
                        onPress={() => {
                          setShowDetailsModal(false);
                          setTimeout(() => cancelBooking(selectedBookingDetails.booking), 300);
                        }}
                        disabled={deletingBookings[selectedBookingDetails.booking.id]}
                      >
                        <Text style={styles.cancelActionButtonText}>Cancel Trip</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                  
                  <TouchableOpacity 
                    style={styles.closeDetailsButton}
                    onPress={() => setShowDetailsModal(false)}
                  >
                    <Text style={styles.closeDetailsButtonText}>Close</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        visible={showDeleteModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => {
          setShowDeleteModal(false);
          setBookingToDelete(null);
          setDeleteReason('');
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Delete Booking</Text>
            <Text style={styles.modalSubtitle}>
              Are you sure you want to delete this booking? This action cannot be undone.
            </Text>
            
            <Text style={styles.reasonLabel}>Reason for deletion (optional):</Text>
            <TextInput
              style={styles.reasonInput}
              placeholder="Enter reason..."
              value={deleteReason}
              onChangeText={setDeleteReason}
              multiline
              numberOfLines={3}
            />
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelModalButton]}
                onPress={() => {
                  setShowDeleteModal(false);
                  setBookingToDelete(null);
                  setDeleteReason('');
                }}
                disabled={deleteLoading}
              >
                <Text style={styles.cancelModalButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, styles.deleteModalButton]}
                onPress={confirmDeleteBooking}
                disabled={deleteLoading}
              >
                {deleteLoading ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <Text style={styles.deleteModalButtonText}>Delete</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  topSpacer: {
    height: 10, // Add top margin
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 15,
    paddingBottom: 10,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: '#6B7280',
    fontSize: 14,
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    backgroundColor: '#F3F4F6',
  },
  filterButtonActive: {
    backgroundColor: '#0282F8',
  },
  filterButtonText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  filterButtonTextActive: {
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 100, // Add extra padding at bottom for tabs
  },
  bookingCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20, // Increased margin between cards
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  vehicleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  vehicleType: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  routeContainer: {
    marginBottom: 16,
  },
  routeItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  locationDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 4,
    marginRight: 12,
  },
  locationTextContainer: {
    flex: 1,
  },
  routeLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 2,
    fontWeight: '500',
  },
  routeText: {
    fontSize: 14,
    color: '#111827',
    lineHeight: 20,
    fontWeight: '500',
  },
  cityText: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
    fontStyle: 'italic',
  },
  routeLine: {
    width: 2,
    height: 16,
    backgroundColor: '#E5E7EB',
    marginLeft: 5,
    marginVertical: 2,
  },
  driverContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#F3F4F6',
  },
  driverInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  driverText: {
    fontSize: 14,
    color: '#111827',
    marginLeft: 6,
    marginRight: 8,
    fontWeight: '500',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 12,
  },
  ratingText: {
    fontSize: 12,
    color: '#92400E',
    marginLeft: 2,
    fontWeight: '600',
  },
  plateText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  tripDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  detailText: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 6,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderColor: '#F3F4F6',
    paddingTop: 16,
  },
  paymentInfo: {
    flex: 1,
  },
  paymentStatus: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  actionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cancelButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
  },
  cancelButtonText: {
    fontSize: 12,
    color: '#EF4444',
    marginLeft: 4,
    fontWeight: '500',
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  deleteButtonText: {
    fontSize: 12,
    color: '#EF4444',
    marginLeft: 4,
    fontWeight: '500',
  },
  price: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 80,
    minHeight: height * 0.6,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginTop: 20,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 40,
    lineHeight: 24,
  },
  bookRideButton: {
    backgroundColor: '#0282F8',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 24,
  },
  bookRideText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  bottomSpacer: {
    height: 100, // Extra space at bottom for tabs
  },
  // Skeleton styles
  skeletonCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  skeletonHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  skeletonRoute: {
    marginBottom: 16,
  },
  skeletonBox: {
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
  },
  // Delete Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    width: '85%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 20,
  },
  reasonLabel: {
    fontSize: 14,
    color: '#374151',
    marginBottom: 8,
    fontWeight: '500',
  },
  reasonInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#111827',
    textAlignVertical: 'top',
    minHeight: 80,
    marginBottom: 24,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelModalButton: {
    backgroundColor: '#F3F4F6',
    marginRight: 12,
  },
  cancelModalButtonText: {
    color: '#374151',
    fontSize: 16,
    fontWeight: '600',
  },
  deleteModalButton: {
    backgroundColor: '#EF4444',
    marginLeft: 12,
  },
  deleteModalButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  // Details Modal Styles
  detailsModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  detailsModalContent: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    marginTop: 60,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  detailsModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  detailsModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  closeModalButton: {
    padding: 4,
  },
  detailsScrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  detailsSection: {
    marginTop: 24,
  },
  detailsSectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  detailLabel: {
    fontSize: 14,
    color: '#6B7280',
    flex: 1,
  },
  detailValue: {
    fontSize: 14,
    color: '#111827',
    fontWeight: '500',
    textAlign: 'right',
    flex: 1,
  },
  locationDetailContainer: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  locationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  locationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
  },
  locationFullText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  detailsModalActions: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  mapButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F0F9FF',
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E0F2FE',
  },
  mapButtonText: {
    color: '#0282F8',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  callButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F0FDF4',
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#DCFCE7',
  },
  callButtonText: {
    color: '#34C759',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  deleteTripButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: '#EF4444',
    borderRadius: 8,
    marginBottom: 12,
  },
  deleteTripButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  actionButtonsRow: {
    marginBottom: 12,
  },
  cancelActionButton: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FEE2E2',
    alignItems: 'center',
  },
  cancelActionButtonText: {
    color: '#EF4444',
    fontSize: 14,
    fontWeight: '600',
  },
  closeDetailsButton: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    alignItems: 'center',
  },
  closeDetailsButtonText: {
    color: '#374151',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default BookingsScreen;