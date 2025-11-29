import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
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

interface Location {
  address: string;
  latitude: number;
  longitude: number;
}

interface Booking {
  id: string;
  userId: string;
  pickupLocation: Location;
  dropoffLocation: Location;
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
    };
  };
}

const TripTrackingScreen: React.FC<TripTrackingScreenProps> = ({ route }) => {
  const [booking, setBooking] = useState<Booking | null>(null);
  const [driver, setDriver] = useState<Driver | null>(null);
  const [driverLocation, setDriverLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [tripProgress, setTripProgress] = useState(0);
  const progressAnim = useRef(new Animated.Value(0)).current;

  const routeCoordinates = [
    { latitude: 11.8469, longitude: 13.1571 },
    { latitude: 11.8514, longitude: 13.1592 },
    { latitude: 11.8583, longitude: 13.1667 },
    { latitude: 11.8600, longitude: 13.1700 },
  ];

  const [region] = useState({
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

  const updateDriverLocation = async () => {
    if (!driver) return;
    
    try {
      // Simulate driver movement for demo purposes
      if (driverLocation) {
        const newLocation = {
          latitude: driverLocation.latitude + (Math.random() - 0.5) * 0.001,
          longitude: driverLocation.longitude + (Math.random() - 0.5) * 0.001,
        };
        setDriverLocation(newLocation);
        
        setDriver(prev => prev ? { 
          ...prev, 
          location: newLocation 
        } : null);
      }
    } catch (error) {
      console.error('Error updating driver location:', error);
    }
  };

  const loadTripData = async () => {
    try {
      setLoading(true);
      
      const mockBooking: Booking = {
        id: 'booking_123',
        userId: 'user_123', // Using mock user ID instead of useAuth
        pickupLocation: {
          address: 'Maiduguri Monday Market',
          latitude: 11.8469,
          longitude: 13.1571,
        },
        dropoffLocation: {
          address: 'University of Maiduguri',
          latitude: 11.8600,
          longitude: 13.1700,
        },
        estimatedPrice: 2500,
        finalPrice: 2500,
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
        driverId: 'driver_123',
        distance: '2.5',
        duration: '8',
      };

      const mockDriver: Driver = {
        id: 'driver_123',
        name: 'Gregory Smith',
        phone: '+2348012345678',
        email: 'gregory@zuum.com',
        vehicleType: 'standard',
        vehiclePlate: 'BOR-123-ZUM',
        rating: 4.8,
        totalRides: 342,
        location: {
          latitude: 11.8480,
          longitude: 13.1580,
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
    router.replace('/(tabs)/home'); // Replace with your actual home screen route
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
              // For demo purposes, just navigate back to home
              // In a real app, you would cancel the booking in your database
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
          initialRegion={region}
          showsUserLocation={true}
          showsMyLocationButton={false}
        >
          {/* Pickup Marker */}
          <Marker
            coordinate={routeCoordinates[0]}
            title="Pickup Location"
            description={booking?.pickupLocation?.address}
          >
            <View style={styles.pickupMarker}>
              <View style={styles.pickupDot} />
            </View>
          </Marker>

          {/* Dropoff Marker */}
          <Marker
            coordinate={routeCoordinates[3]}
            title="Dropoff Location"
            description={booking?.dropoffLocation?.address}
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

          {/* Route Polyline */}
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

        {/* Trip Details */}
        <View style={styles.tripDetails}>
          <View style={styles.locationInfo}>
            <View style={styles.routeIndicator}>
              <View style={styles.pickupIndicator} />
              <View style={styles.routeConnector} />
              <View style={styles.dropoffIndicator} />
            </View>
            <View style={styles.locationTexts}>
              <Text style={styles.locationText} numberOfLines={1}>
                {booking?.pickupLocation?.address || 'Pickup location'}
              </Text>
              <Text style={styles.locationText} numberOfLines={1}>
                {booking?.dropoffLocation?.address || 'Dropoff location'}
              </Text>
            </View>
          </View>

          {/* Trip Stats */}
          <View style={styles.tripStats}>
            <View style={styles.statItem}>
              <Ionicons name="time" size={20} color="#0282F8" />
              <Text style={styles.statLabel}>TIME</Text>
              <Text style={styles.statValue}>{booking?.duration || 8} min</Text>
            </View>
            <View style={styles.statItem}>
              <Ionicons name="location" size={20} color="#0282F8" />
              <Text style={styles.statLabel}>DISTANCE</Text>
              <Text style={styles.statValue}>{booking?.distance || 2.5} km</Text>
            </View>
            <View style={styles.statItem}>
              <Ionicons name="pricetag" size={20} color="#0282F8" />
              <Text style={styles.statLabel}>FARE</Text>
              <Text style={styles.statValue}>₦{(booking?.finalPrice || booking?.estimatedPrice || 2500).toLocaleString()}</Text>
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
    justifyContent: 'space-between',
  },
  locationText: {
    fontSize: 16,
    color: '#333',
    marginBottom: 12,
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