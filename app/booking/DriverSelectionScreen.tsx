import { Ionicons } from '@expo/vector-icons';
import { NavigationProp, RouteProp, useNavigation } from '@react-navigation/native';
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
import MapView, { Marker, PROVIDER_GOOGLE, Polyline } from 'react-native-maps';
import { DatabaseService } from '../../utils/database';
import { getDirections } from '../../utils/directionsService';
import { EnhancedDirectionsService } from '../../utils/enhancedDirectionsService';

const { height } = Dimensions.get('window');

interface Coordinate {
  latitude: number;
  longitude: number;
}

interface VehicleType {
  id: string;
  name: string;
  description: string;
  price: string;
  estimatedTime: string;
  icon: string;
}

interface Driver {
  id: string;
  name: string;
  rating: number;
  avatar: string;
  vehicleType: string;
  estimatedArrival: string;
  distance: string;
  price: string;
  location?: {
    latitude: number;
    longitude: number;
  };
  totalRides: number;
  vehiclePlate: string;
}

type RootStackParamList = {
  'booking/BookingConfirmationScreen': {
    pickupLocation: { coordinate: Coordinate; address: string };
    dropoffLocation: { coordinate: Coordinate; address: string };
    selectedVehicle: VehicleType;
    selectedDriver: Driver;
  };
};

type DriverSelectionScreenRouteProp = RouteProp<{
  'booking/DriverSelectionScreen': {
    pickupLocation: { coordinate: Coordinate; address: string };
    dropoffLocation: { coordinate: Coordinate; address: string };
    selectedVehicle: VehicleType;
  };
}, 'booking/DriverSelectionScreen'>;

type NavigationProps = NavigationProp<RootStackParamList>;

const DriverSelectionScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProps>();
  const params = useLocalSearchParams();
  const mapRef = useRef<MapView>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Parse the params from Expo Router
  const pickupLocation = JSON.parse(params.pickupLocation as string);
  const dropoffLocation = JSON.parse(params.dropoffLocation as string);
  const selectedVehicle = JSON.parse(params.selectedVehicle as string);

  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);
  const [nearbyDrivers, setNearbyDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [routeCoordinates, setRouteCoordinates] = useState<Coordinate[]>([]);
  const [isLoadingRoute, setIsLoadingRoute] = useState<boolean>(false);
  
  const databaseService = DatabaseService.getInstance();
  const enhancedDirectionsService = EnhancedDirectionsService.getInstance();

  useEffect(() => {
    loadAvailableDrivers();
    calculateRoute();
    const interval = setInterval(loadAvailableDrivers, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, []);

  const calculateRoute = async () => {
    setIsLoadingRoute(true);
    try {
      const routeData = await enhancedDirectionsService.getDirections(
        pickupLocation.coordinate,
        dropoffLocation.coordinate,
        { mode: 'driving' }
      );
      
      if (routeData) {
        setRouteCoordinates(routeData.coordinates);
      } else {
        const fallbackData = await getDirections(pickupLocation.coordinate, dropoffLocation.coordinate);
        if (fallbackData) {
          setRouteCoordinates(fallbackData.coordinates);
        } else {
          setRouteCoordinates([pickupLocation.coordinate, dropoffLocation.coordinate]);
        }
      }
    } catch (error) {
      console.error('Route calculation failed:', error);
      setRouteCoordinates([pickupLocation.coordinate, dropoffLocation.coordinate]);
    } finally {
      setIsLoadingRoute(false);
    }
  };

  const loadAvailableDrivers = async () => {
    try {
      setLoading(true);
      
      const dbDrivers = await databaseService.getNearbyDrivers(
        pickupLocation.coordinate,
        10
      );
      
      const drivers: Driver[] = dbDrivers.map(dbDriver => ({
        id: dbDriver.id,
        name: dbDriver.name,
        rating: dbDriver.rating,
        avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face',
        vehicleType: selectedVehicle.name,
        estimatedArrival: `${Math.floor(Math.random() * 5) + 2} min`,
        distance: `${(Math.random() * 2 + 0.5).toFixed(1)} km`,
        price: selectedVehicle.price,
        location: dbDriver.location,
        totalRides: Math.floor(Math.random() * 500) + 100,
        vehiclePlate: `BOR-${Math.floor(Math.random() * 900) + 100}ZU`,
      }));
      
      setNearbyDrivers(drivers);
      
      if (drivers.length > 0) {
        const bestDriver = drivers.sort((a, b) => {
          if (b.rating !== a.rating) {
            return b.rating - a.rating;
          }
          const distanceA = Math.abs((a.location?.latitude || 0) - pickupLocation.coordinate.latitude) +
                           Math.abs((a.location?.longitude || 0) - pickupLocation.coordinate.longitude);
          const distanceB = Math.abs((b.location?.latitude || 0) - pickupLocation.coordinate.latitude) +
                           Math.abs((b.location?.longitude || 0) - pickupLocation.coordinate.longitude);
          return distanceA - distanceB;
        })[0];
        
        setSelectedDriver(bestDriver);
      } else {
        const mockDriver: Driver = {
          id: '1',
          name: 'Musa Ibrahim',
          rating: 4.8,
          avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face',
          vehicleType: selectedVehicle.name,
          estimatedArrival: '2 min',
          distance: '0.8 km',
          price: selectedVehicle.price,
          totalRides: 342,
          vehiclePlate: 'BOR-123-ZU',
        };
        setSelectedDriver(mockDriver);
      }
    } catch (error) {
      console.error('Error loading drivers:', error);
      const mockDriver: Driver = {
        id: '1',
        name: 'Musa Ibrahim',
        rating: 4.8,
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face',
        vehicleType: selectedVehicle.name,
        estimatedArrival: '2 min',
        distance: '0.8 km',
        price: selectedVehicle.price,
        totalRides: 342,
        vehiclePlate: 'BOR-123-ZU',
      };
      setSelectedDriver(mockDriver);
    } finally {
      setLoading(false);
    }
  };

  const getMapRegion = () => {
    const minLat = Math.min(pickupLocation.coordinate.latitude, dropoffLocation.coordinate.latitude);
    const maxLat = Math.max(pickupLocation.coordinate.latitude, dropoffLocation.coordinate.latitude);
    const minLng = Math.min(pickupLocation.coordinate.longitude, dropoffLocation.coordinate.longitude);
    const maxLng = Math.max(pickupLocation.coordinate.longitude, dropoffLocation.coordinate.longitude);

    const latDelta = (maxLat - minLat) * 1.5;
    const lngDelta = (maxLng - minLng) * 1.5;

    return {
      latitude: (minLat + maxLat) / 2,
      longitude: (minLng + maxLng) / 2,
      latitudeDelta: Math.max(latDelta, 0.01),
      longitudeDelta: Math.max(lngDelta, 0.01),
    };
  };

  const handleConfirm = () => {
    router.push({
      pathname: '/booking/BookingConfirmationScreen',
      params: {
        pickupLocation: JSON.stringify(pickupLocation),
        dropoffLocation: JSON.stringify(dropoffLocation),
        selectedVehicle: JSON.stringify(selectedVehicle),
        selectedDriver: JSON.stringify(selectedDriver),
      },
    });
  };

  const handleCall = () => {
    if (selectedDriver) {
      Alert.alert('Call Driver', `Calling ${selectedDriver.name}...`);
    }
  };

  const handleMessage = () => {
    if (selectedDriver) {
      router.push({
        pathname: '/chat/chatScreen',
        params: {
          driverId: selectedDriver.id,
          driverName: selectedDriver.name,
          driverAvatar: selectedDriver.avatar,
        },
      });
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="white" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Select Driver</Text>
        <View style={styles.headerPlaceholder} />
      </View>

      {/* Map */}
      <View style={styles.mapContainer}>
        <MapView
          ref={mapRef}
          provider={PROVIDER_GOOGLE}
          style={styles.map}
          initialRegion={getMapRegion()}
          showsUserLocation={false}
          showsMyLocationButton={false}
          showsCompass={true}
          zoomEnabled={true}
          scrollEnabled={true}
        >
          {/* Pickup Marker */}
          <Marker
            coordinate={pickupLocation.coordinate}
            title="Pickup Location"
            description={pickupLocation.address}
          >
            <View style={styles.pickupMarker}>
              <View style={styles.pickupDot} />
            </View>
          </Marker>

          {/* Dropoff Marker */}
          <Marker
            coordinate={dropoffLocation.coordinate}
            title="Drop-off Location"
            description={dropoffLocation.address}
          >
            <View style={styles.dropoffMarker}>
              <Ionicons name="location" size={20} color="white" />
            </View>
          </Marker>

          {/* Available Drivers Markers */}
          {nearbyDrivers.map((driver) => (
            driver.location && (
              <Marker
                key={driver.id}
                coordinate={driver.location}
                title={driver.name}
                description={`${driver.vehicleType} • ${driver.rating}⭐`}
              >
                <View style={[
                  styles.driverMarker,
                  selectedDriver?.id === driver.id && styles.selectedDriverMarker
                ]}>
                  <Ionicons name="car" size={16} color="white" />
                </View>
              </Marker>
            )
          ))}

          {/* Route Polyline */}
          {routeCoordinates.length > 0 && (
            <Polyline
              coordinates={routeCoordinates}
              strokeColor="#0282F8"
              strokeWidth={4}
              lineJoin="round"
              lineCap="round"
            />
          )}
        </MapView>
      </View>

      {/* Driver Information Panel */}
      <Animated.View style={[styles.driverPanel, { opacity: fadeAnim }]}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <Ionicons name="car-sport" size={40} color="#0282F8" />
            <Text style={styles.loadingText}>Finding available drivers...</Text>
          </View>
        ) : selectedDriver ? (
          <>
            {/* Driver Card */}
            <View style={styles.driverCard}>
              <View style={styles.driverHeader}>
                <Image
                  source={{ uri: selectedDriver.avatar }}
                  style={styles.driverAvatar}
                />
                <View style={styles.driverInfo}>
                  <Text style={styles.driverName}>{selectedDriver.name}</Text>
                  <View style={styles.ratingContainer}>
                    <Ionicons name="star" size={16} color="#FFD700" />
                    <Text style={styles.driverRating}>{selectedDriver.rating}</Text>
                    <Text style={styles.totalRides}>({selectedDriver.totalRides} rides)</Text>
                  </View>
                  <Text style={styles.vehicleInfo}>
                    {selectedDriver.vehiclePlate} • {selectedDriver.vehicleType}
                  </Text>
                </View>
                <View style={styles.driverActions}>
                  <TouchableOpacity style={styles.actionButton} onPress={handleMessage}>
                    <Ionicons name="chatbubble" size={20} color="white" />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.actionButton} onPress={handleCall}>
                    <Ionicons name="call" size={20} color="white" />
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Trip Details */}
            <View style={styles.tripDetails}>
              <View style={styles.tripDetailItem}>
                <Ionicons name="time" size={20} color="#0282F8" />
                <View style={styles.tripDetailText}>
                  <Text style={styles.tripDetailLabel}>ARRIVAL TIME</Text>
                  <Text style={styles.tripDetailValue}>{selectedDriver.estimatedArrival}</Text>
                </View>
              </View>
              <View style={styles.tripDetailItem}>
                <Ionicons name="location" size={20} color="#0282F8" />
                <View style={styles.tripDetailText}>
                  <Text style={styles.tripDetailLabel}>DISTANCE</Text>
                  <Text style={styles.tripDetailValue}>{selectedDriver.distance}</Text>
                </View>
              </View>
              <View style={styles.tripDetailItem}>
                <Ionicons name="pricetag" size={20} color="#0282F8" />
                <View style={styles.tripDetailText}>
                  <Text style={styles.tripDetailLabel}>FARE</Text>
                  <Text style={styles.tripDetailValue}>{selectedDriver.price}</Text>
                </View>
              </View>
            </View>

            {/* Confirm Button */}
            <TouchableOpacity style={styles.confirmButton} onPress={handleConfirm}>
              <Text style={styles.confirmButtonText}>Confirm Driver</Text>
              <Text style={styles.confirmButtonSubtext}>{selectedDriver.price}</Text>
            </TouchableOpacity>
          </>
        ) : (
          <View style={styles.errorContainer}>
            <Ionicons name="warning" size={40} color="#FF3B30" />
            <Text style={styles.errorText}>No drivers available</Text>
            <TouchableOpacity style={styles.retryButton} onPress={loadAvailableDrivers}>
              <Text style={styles.retryText}>Try Again</Text>
            </TouchableOpacity>
          </View>
        )}
      </Animated.View>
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
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#0282F8',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  pickupDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'white',
  },
  dropoffMarker: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FF3B30',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  driverMarker: {
    backgroundColor: '#4CAF50',
    borderRadius: 15,
    padding: 6,
    borderWidth: 2,
    borderColor: 'white',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  selectedDriverMarker: {
    backgroundColor: '#0282F8',
    borderColor: '#FFD700',
    borderWidth: 3,
  },
  driverPanel: {
    backgroundColor: 'white',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  driverCard: {
    marginBottom: 20,
  },
  driverHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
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
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
    marginBottom: 4,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  driverRating: {
    fontSize: 14,
    color: '#666',
    marginLeft: 4,
    marginRight: 8,
    fontWeight: '600',
  },
  totalRides: {
    fontSize: 12,
    color: '#999',
  },
  vehicleInfo: {
    fontSize: 14,
    color: '#666',
  },
  driverActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#0282F8',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#0282F8',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  tripDetails: {
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  tripDetailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  tripDetailText: {
    marginLeft: 12,
  },
  tripDetailLabel: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
    marginBottom: 2,
  },
  tripDetailValue: {
    fontSize: 16,
    color: '#333',
    fontWeight: '600',
  },
  confirmButton: {
    backgroundColor: '#0282F8',
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#0282F8',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  confirmButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  confirmButtonSubtext: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
    opacity: 0.9,
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
    marginTop: 12,
  },
  errorContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  errorText: {
    fontSize: 16,
    color: '#666',
    marginTop: 12,
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#0282F8',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  retryText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default DriverSelectionScreen;