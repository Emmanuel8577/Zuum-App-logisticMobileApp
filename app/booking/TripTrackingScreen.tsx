import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Dimensions,
  Image,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';

const { width, height } = Dimensions.get('window');

interface Coordinate {
  latitude: number;
  longitude: number;
}

interface LocationData {
  coordinate: Coordinate;
  address: string;
}

interface Booking {
  id: string;
  userId: string;
  pickupLocation: LocationData;
  dropoffLocation: LocationData;
  estimatedPrice: number;
  finalPrice?: number;
  status: 'requested' | 'accepted' | 'ongoing' | 'completed' | 'cancelled';
  vehicleType: string;
  paymentStatus: 'pending' | 'completed' | 'failed';
  rating?: number;
  timeline: {
    requested: Date;
    confirmed?: Date;
    tripStarted?: Date;
    completed?: Date;
  };
  createdAt: Date;
  updatedAt: Date;
  driverId?: string;
  distance: string;
  duration: string;
}

interface Driver {
  id: string;
  name: string;
  phone: string;
  email: string;
  vehicleType: string;
  vehiclePlate: string;
  rating: number;
  totalRides: number;
  location?: {
    latitude: number;
    longitude: number;
  };
  isAvailable: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface TripTrackingScreenProps {
  route?: {
    params?: {
      bookingId?: string;
      pickupLocation?: string;
      dropoffLocation?: string;
      driverId?: string;
    };
  };
}

const TripTrackingScreen: React.FC<TripTrackingScreenProps> = ({ route }) => {
  const params = useLocalSearchParams();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [driver, setDriver] = useState<Driver | null>(null);
  const [driverLocation, setDriverLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [tripProgress, setTripProgress] = useState(0);
  const progressAnim = useRef(new Animated.Value(0)).current;

  // Parse real location data from params
  const pickupLocation = params.pickupLocation ? JSON.parse(params.pickupLocation as string) : null;
  const dropoffLocation = params.dropoffLocation ? JSON.parse(params.dropoffLocation as string) : null;

  // Create route coordinates based on actual locations
  const routeCoordinates = pickupLocation && dropoffLocation ? [
    pickupLocation.coordinate,
    dropoffLocation.coordinate,
  ] : [
    { latitude: 11.8469, longitude: 13.1571 },
    { latitude: 11.8600, longitude: 13.1700 },
  ];

  const [region, setRegion] = useState({
    latitude: 11.8469,
    longitude: 13.1571,
    latitudeDelta: 0.02,
    longitudeDelta: 0.02,
  });

  useEffect(() => {
    loadTripData();
    
    const locationInterval = setInterval(updateDriverLocation, 10000);
    
    const progressInterval = setInterval(() => {
      setTripProgress(prev => {
        const newProgress = Math.min(prev + 0.5, 100);
        Animated.timing(progressAnim, {
          toValue: newProgress,
          duration: 1000,
          useNativeDriver: false,
        }).start();
        return newProgress;
      });
    }, 1000);

    return () => {
      clearInterval(locationInterval);
      clearInterval(progressInterval);
    };
  }, []);

  // Update map region to include both pickup and dropoff locations
  useEffect(() => {
    if (pickupLocation && dropoffLocation) {
      const minLat = Math.min(pickupLocation.coordinate.latitude, dropoffLocation.coordinate.latitude);
      const maxLat = Math.max(pickupLocation.coordinate.latitude, dropoffLocation.coordinate.latitude);
      const minLng = Math.min(pickupLocation.coordinate.longitude, dropoffLocation.coordinate.longitude);
      const maxLng = Math.max(pickupLocation.coordinate.longitude, dropoffLocation.coordinate.longitude);

      const latDelta = (maxLat - minLat) * 1.5;
      const lngDelta = (maxLng - minLng) * 1.5;

      setRegion({
        latitude: (minLat + maxLat) / 2,
        longitude: (minLng + maxLng) / 2,
        latitudeDelta: Math.max(latDelta, 0.02),
        longitudeDelta: Math.max(lngDelta, 0.02),
      });
    }
  }, [pickupLocation, dropoffLocation]);

  const updateDriverLocation = async () => {
    if (!driver) return;
    
    try {
      // Simulate driver movement towards dropoff location
      if (driverLocation && dropoffLocation) {
        const targetLat = dropoffLocation.coordinate.latitude;
        const targetLng = dropoffLocation.coordinate.longitude;
        
        const latDiff = targetLat - driverLocation.latitude;
        const lngDiff = targetLng - driverLocation.longitude;
        
        const distance = Math.sqrt(latDiff * latDiff + lngDiff * lngDiff);
        
        if (distance > 0.001) { // If not too close to destination
          const moveFactor = 0.0005; // Small movement factor
          const newLocation = {
            latitude: driverLocation.latitude + (latDiff / distance) * moveFactor,
            longitude: driverLocation.longitude + (lngDiff / distance) * moveFactor,
          };
          setDriverLocation(newLocation);
          
          setDriver(prev => prev ? { 
            ...prev, 
            location: newLocation 
          } : null);
        }
      }
    } catch (error) {
      console.error('Error updating driver location:', error);
    }
  };

  const loadTripData = async () => {
    try {
      setLoading(true);
      
      // Use actual location data from params
      const actualPickupLocation = pickupLocation || {
        coordinate: { latitude: 11.8469, longitude: 13.1571 },
        address: 'Maiduguri Monday Market',
      };
      
      const actualDropoffLocation = dropoffLocation || {
        coordinate: { latitude: 11.8600, longitude: 13.1700 },
        address: 'University of Maiduguri',
      };

      // Calculate approximate distance and duration based on coordinates
      const latDiff = actualDropoffLocation.coordinate.latitude - actualPickupLocation.coordinate.latitude;
      const lngDiff = actualDropoffLocation.coordinate.longitude - actualPickupLocation.coordinate.longitude;
      const distanceKm = Math.sqrt(latDiff * latDiff + lngDiff * lngDiff) * 111; // Approximate km conversion
      const estimatedTime = Math.round(distanceKm * 4); // ~4 min per km

      const mockBooking: Booking = {
        id: params.bookingId as string || 'booking_123',
        userId: 'user_123',
        pickupLocation: {
          coordinate: actualPickupLocation.coordinate,
          address: actualPickupLocation.address,
        },
        dropoffLocation: {
          coordinate: actualDropoffLocation.coordinate,
          address: actualDropoffLocation.address,
        },
        estimatedPrice: Math.round(distanceKm * 1000), // ₦1000 per km
        finalPrice: Math.round(distanceKm * 1000),
        status: 'ongoing',
        vehicleType: 'standard',
        paymentStatus: 'completed',
        rating: undefined,
        timeline: {
          requested: new Date(),
          confirmed: new Date(),
          tripStarted: new Date(),
        },
        createdAt: new Date(),
        updatedAt: new Date(),
        driverId: params.driverId as string || 'driver_123',
        distance: distanceKm.toFixed(1),
        duration: estimatedTime.toString(),
      };

      const mockDriver: Driver = {
        id: params.driverId as string || 'driver_123',
        name: 'Gregory Smith',
        phone: '+2348012345678',
        email: 'gregory@zuum.com',
        vehicleType: 'standard',
        vehiclePlate: 'BOR-123-ZUM',
        rating: 4.8,
        totalRides: 342,
        location: {
          latitude: actualPickupLocation.coordinate.latitude + 0.001,
          longitude: actualPickupLocation.coordinate.longitude + 0.001,
        },
        isAvailable: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      setBooking(mockBooking);
      setDriver(mockDriver);
      if (mockDriver.location) {
        setDriverLocation(mockDriver.location);
      }
    } catch (error) {
      console.error('Error loading trip data:', error);
      Alert.alert('Error', 'Failed to load trip information');
    } finally {
      setLoading(false);
    }
  };

  const handleBackToHome = () => {
    router.replace('/(tabs)/home');
  };

  const handleCancelRequest = () => {
    Alert.alert(
      'Cancel Trip',
      'Are you sure you want to cancel this trip?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              handleBackToHome();
            } catch (error) {
              console.error('Error cancelling trip:', error);
              Alert.alert('Error', 'Failed to cancel trip');
            }
          },
        },
      ]
    );
  };

  const handleCallDriver = () => {
    if (driver?.phone) {
      Alert.alert('Calling Driver', `Calling ${driver.name}...`);
    }
  };

  const handleMessageDriver = () => {
    if (driver) {
      router.push({
        pathname: '/chat/chatScreen',
        params: { driverId: driver.id, driverName: driver.name },
      });
    }
  };

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="white" />
        <View style={styles.loadingContainer}>
          <Ionicons name="car-sport" size={40} color="#0282F8" />
          <Text style={styles.loadingText}>Loading trip details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Validate data
  if (!booking || !pickupLocation || !dropoffLocation) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="white" />
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Missing trip information</Text>
          <TouchableOpacity style={styles.backButton} onPress={handleBackToHome}>
            <Text style={styles.backButtonText}>Back to Home</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="white" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBackToHome} style={styles.backButton}>
          <Ionicons name="close" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Tracking Your Ride</Text>
        <View style={styles.headerPlaceholder} />
      </View>

      {/* Map */}
      <View style={styles.mapContainer}>
        <MapView
          style={styles.map}
          region={region}
          showsUserLocation={true}
          showsMyLocationButton={false}
        >
          {/* Pickup Marker */}
          <Marker
            coordinate={booking.pickupLocation.coordinate}
            title="Pickup Location"
            description={booking.pickupLocation.address}
          >
            <View style={styles.pickupMarker}>
              <View style={styles.pickupDot} />
            </View>
          </Marker>

          {/* Dropoff Marker - Using user's selected location */}
          <Marker
            coordinate={booking.dropoffLocation.coordinate}
            title="Dropoff Location"
            description={booking.dropoffLocation.address}
          >
            <View style={styles.dropoffMarker}>
              <Ionicons name="location" size={20} color="white" />
            </View>
          </Marker>

          {/* Driver Location */}
          {driverLocation && (
            <Marker
              coordinate={driverLocation}
              title={driver?.name || 'Your Driver'}
              description={`${driver?.vehiclePlate} - ${driver?.vehicleType}`}
            >
              <View style={styles.driverMarker}>
                <Ionicons name="car" size={20} color="white" />
              </View>
            </Marker>
          )}

          {/* Route Polyline connecting actual locations */}
          <Polyline
            coordinates={routeCoordinates}
            strokeColor="#0282F8"
            strokeWidth={4}
            lineDashPattern={[0]}
          />
        </MapView>
      </View>

      {/* Trip Progress Panel */}
      <View style={styles.tripPanel}>
        {/* Progress Bar */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBackground}>
            <Animated.View style={[styles.progressFill, { width: progressWidth }]} />
          </View>
          <View style={styles.progressLabels}>
            <Text style={styles.progressLabel}>Pickup</Text>
            <Text style={styles.progressLabel}>On the way</Text>
            <Text style={styles.progressLabel}>Arriving</Text>
            <Text style={styles.progressLabel}>Dropoff</Text>
          </View>
        </View>

        {/* Driver Info */}
        <View style={styles.driverSection}>
          <Image
            source={{ uri: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face' }}
            style={styles.driverAvatar}
          />
          <View style={styles.driverInfo}>
            <Text style={styles.driverName}>{driver?.name || 'Driver'}</Text>
            <View style={styles.vehicleInfo}>
              <Text style={styles.vehiclePlate}>{driver?.vehiclePlate}</Text>
              <Text style={styles.vehicleType}>• {driver?.vehicleType}</Text>
            </View>
            {driver && (
              <View style={styles.ratingContainer}>
                <View style={styles.ratingStars}>
                  <Ionicons name="star" size={16} color="#FFC107" />
                  <Text style={styles.rating}>{driver.rating.toFixed(1)}</Text>
                </View>
                <Text style={styles.totalRides}>({driver.totalRides} rides)</Text>
              </View>
            )}
          </View>
          <View style={styles.driverActions}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={handleMessageDriver}
            >
              <Ionicons name="chatbubble-ellipses" size={20} color="#0282F8" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={handleCallDriver}
            >
              <Ionicons name="call" size={20} color="#34C759" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Trip Details - Showing actual user-selected locations */}
        <View style={styles.tripDetails}>
          <View style={styles.locationInfo}>
            <View style={styles.routeIndicator}>
              <View style={styles.pickupIndicator} />
              <View style={styles.routeConnector} />
              <View style={styles.dropoffIndicator} />
            </View>
            <View style={styles.locationTexts}>
              <View style={styles.locationItem}>
                <Text style={styles.locationLabel}>FROM:</Text>
                <Text style={styles.locationText} numberOfLines={2}>
                  {booking.pickupLocation.address}
                </Text>
              </View>
              <View style={styles.locationItem}>
                <Text style={styles.locationLabel}>TO:</Text>
                <Text style={styles.locationText} numberOfLines={2}>
                  {booking.dropoffLocation.address}
                </Text>
              </View>
            </View>
          </View>

          {/* Trip Stats */}
          <View style={styles.tripStats}>
            <View style={styles.statItem}>
              <Ionicons name="time" size={20} color="#0282F8" />
              <Text style={styles.statLabel}>TIME</Text>
              <Text style={styles.statValue}>{booking.duration} min</Text>
            </View>
            <View style={styles.statItem}>
              <Ionicons name="location" size={20} color="#0282F8" />
              <Text style={styles.statLabel}>DISTANCE</Text>
              <Text style={styles.statValue}>{booking.distance} km</Text>
            </View>
            <View style={styles.statItem}>
              <Ionicons name="pricetag" size={20} color="#0282F8" />
              <Text style={styles.statLabel}>FARE</Text>
              <Text style={styles.statValue}>
                ₦{booking.finalPrice?.toLocaleString() || booking.estimatedPrice.toLocaleString()}
              </Text>
            </View>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionButtonsContainer}>
          <TouchableOpacity
            style={styles.backToHomeButton}
            onPress={handleBackToHome}
          >
            <Ionicons name="home-outline" size={20} color="#0282F8" />
            <Text style={styles.backToHomeButtonText}>Back to Home</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={handleCancelRequest}
          >
            <Text style={styles.cancelButtonText}>Cancel Trip</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 18,
    color: '#FF3B30',
    textAlign: 'center',
    marginBottom: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonText: {
    color: '#0282F8',
    fontSize: 16,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  headerPlaceholder: {
    width: 40,
  },
  mapContainer: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  pickupMarker: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickupDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#34C759',
    borderWidth: 3,
    borderColor: 'white',
  },
  dropoffMarker: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverMarker: {
    backgroundColor: '#333',
    borderRadius: 20,
    padding: 8,
    borderWidth: 2,
    borderColor: 'white',
  },
  tripPanel: {
    backgroundColor: 'white',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  progressContainer: {
    marginBottom: 24,
  },
  progressBackground: {
    height: 4,
    backgroundColor: '#E0E0E0',
    borderRadius: 2,
    marginBottom: 8,
  },
  progressFill: {
    height: 4,
    backgroundColor: '#0282F8',
    borderRadius: 2,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressLabel: {
    fontSize: 10,
    color: '#666',
    fontWeight: '500',
  },
  driverSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  driverAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 16,
  },
  driverInfo: {
    flex: 1,
  },
  driverName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    marginBottom: 4,
  },
  vehicleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  vehiclePlate: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0282F8',
    marginRight: 4,
  },
  vehicleType: {
    fontSize: 14,
    color: '#666',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingStars: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
  },
  rating: {
    fontSize: 14,
    color: '#666',
    marginLeft: 4,
    fontWeight: '600',
  },
  totalRides: {
    fontSize: 12,
    color: '#999',
  },
  driverActions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    backgroundColor: '#F5F5F5',
    borderRadius: 25,
    padding: 12,
  },
  tripDetails: {
    marginBottom: 20,
  },
  locationInfo: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  routeIndicator: {
    alignItems: 'center',
    marginRight: 16,
    paddingTop: 4,
  },
  pickupIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#34C759',
  },
  routeConnector: {
    width: 2,
    height: 40,
    backgroundColor: '#E0E0E0',
    marginVertical: 4,
  },
  dropoffIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#FF3B30',
  },
  locationTexts: {
    flex: 1,
  },
  locationItem: {
    marginBottom: 12,
  },
  locationLabel: {
    fontSize: 12,
    color: '#666',
    fontWeight: '600',
    marginBottom: 2,
  },
  locationText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  tripStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    padding: 20,
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
    marginTop: 8,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 16,
    color: '#333',
    fontWeight: '700',
  },
  actionButtonsContainer: {
    gap: 12,
  },
  backToHomeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  backToHomeButtonText: {
    color: '#0282F8',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  cancelButton: {
    backgroundColor: '#FF3B30',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
    marginTop: 12,
  },
});

export default TripTrackingScreen;