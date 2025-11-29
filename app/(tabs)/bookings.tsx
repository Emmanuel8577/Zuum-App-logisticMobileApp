import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  RefreshControl,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../utils/supabase';

const { width } = Dimensions.get('window');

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
  driver?: {
    id?: string;
    name?: string;
    phone?: string;
    vehicle_plate?: string;
    rating?: number;
  };
}

const BookingsScreen: React.FC = () => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'ongoing' | 'completed' | 'cancelled'>('all');
  const { user } = useAuth();
  const fadeAnim = useState(new Animated.Value(0))[0];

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
      return;
    }
    
    try {
      setLoading(true);
      console.log('Loading bookings for user:', user.id);
      
      const { data, error } = await supabase
        .from('bookings')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Supabase error:', error);
        throw error;
      }

      console.log('Bookings data received:', data);
      setBookings(data || []);
    } catch (error) {
      console.error('Error loading bookings:', error);
      Alert.alert('Error', 'Failed to load bookings');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadBookings();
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
        return 'On Trip';
      case 'accepted':
        return 'Driver Accepted';
      case 'requested':
      case 'pending':
        return 'Requested';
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

  const filteredBookings = bookings.filter(booking => {
    if (selectedFilter === 'all') return true;
    return booking.status === selectedFilter;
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

  const formatAddress = (location: any) => {
    if (!location) return 'Location not specified';
    
    if (typeof location === 'string') {
      if (location.length > 35) {
        return location.substring(0, 35) + '...';
      }
      return location;
    }
    
    if (location.address) {
      const address = location.address;
      if (address.length > 35) {
        return address.substring(0, 35) + '...';
      }
      return address;
    }
    
    return 'Location not specified';
  };

  const getDriverInfo = (booking: Booking) => {
    if (booking.driver && booking.driver.name) {
      return {
        name: booking.driver.name,
        plate: booking.driver.vehicle_plate || 'Not assigned',
        rating: booking.driver.rating || null
      };
    }
    
    if (booking.driver_id) {
      return {
        name: 'Driver assigned',
        plate: 'Check app for details',
        rating: null
      };
    }
    
    return {
      name: 'Awaiting driver',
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

  const handleBookingPress = (booking: Booking) => {
    const pickupAddress = formatAddress(booking.pickup_location);
    const dropoffAddress = formatAddress(booking.dropoff_location);
    
    Alert.alert(
      'Booking Details',
      `Status: ${getStatusText(booking.status)}\n\nFrom: ${pickupAddress}\nTo: ${dropoffAddress}`,
      [{ text: 'OK', style: 'default' }]
    );
  };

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

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#0282F8" />
          <Text style={styles.debugText}>Loading bookings...</Text>
          <Text style={styles.debugText}>User: {user?.id || 'No user'}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Bookings</Text>
        <Text style={styles.headerSubtitle}>
          {filteredBookings.length} {filteredBookings.length === 1 ? 'booking' : 'bookings'} found
        </Text>
      </View>

      <View style={styles.filterContainer}>
        <FilterButton status="all" text="All Trips" />
        <FilterButton status="ongoing" text="Active Trips" />
        <FilterButton status="completed" text="Completed Trips" />
        <FilterButton status="cancelled" text="Cancelled Trips" />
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
          />
        }
      >
        {filteredBookings.length > 0 ? (
          filteredBookings.map((booking) => {
            const driverInfo = getDriverInfo(booking);
            const price = getPrice(booking);
            const vehicleType = getVehicleType(booking);
            const paymentStatus = getPaymentStatus(booking);
            const duration = getDuration(booking);
            const distance = getDistance(booking);
            
            return (
              <TouchableOpacity 
                key={booking.id} 
                style={styles.bookingCard}
                onPress={() => handleBookingPress(booking)}
                activeOpacity={0.7}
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
                    <Text style={styles.routeText} numberOfLines={1}>
                      {formatAddress(booking.pickup_location)}
                    </Text>
                  </View>
                  <View style={styles.routeLine} />
                  <View style={styles.routeItem}>
                    <View style={[styles.locationDot, { backgroundColor: '#EF4444' }]} />
                    <Text style={styles.routeText} numberOfLines={1}>
                      {formatAddress(booking.dropoff_location)}
                    </Text>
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
                  </View>
                  <Text style={styles.price}>
                    ₦{price.toLocaleString()}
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
                : `No ${selectedFilter} trips found`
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
      </Animated.ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
  },
  filterButtonActive: {
    backgroundColor: '#0282F8',
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  filterButtonTextActive: {
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  bookingCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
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
    color: '#1F2937',
    marginLeft: 8,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 4,
  },
  statusText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  routeContainer: {
    marginBottom: 16,
  },
  routeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  locationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 12,
  },
  routeText: {
    fontSize: 14,
    color: '#374151',
    flex: 1,
    fontWeight: '500',
  },
  routeLine: {
    width: 1,
    height: 12,
    backgroundColor: '#E5E7EB',
    marginLeft: 4,
    marginBottom: 8,
  },
  driverContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
  },
  driverInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  driverText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  ratingText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  plateText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
    backgroundColor: '#E5E7EB',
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
    gap: 4,
  },
  detailText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  paymentInfo: {
    flex: 1,
  },
  paymentStatus: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  price: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0282F8',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  debugText: {
    marginTop: 8,
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1F2937',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  bookRideButton: {
    backgroundColor: '#0282F8',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  bookRideText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default BookingsScreen;