import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Dimensions,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, Polyline } from 'react-native-maps';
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
  selected?: boolean;
  capacity: string;
  features: string[];
}

type RootStackParamList = {
  'booking/DriverSelectionScreen': {
    pickupLocation: { coordinate: Coordinate; address: string };
    dropoffLocation: { coordinate: Coordinate; address: string };
    selectedVehicle: VehicleType;
  };
};

const vehicleTypes: VehicleType[] = [
  {
    id: '1',
    name: 'Just Go',
    description: 'Affordable everyday rides',
    price: '₦2,500',
    estimatedTime: '2 min',
    icon: '🚗',
    capacity: '4 seats',
    features: ['AC', 'Standard'],
  },
  {
    id: '2',
    name: 'Electric Car',
    description: 'Eco-friendly premium ride',
    price: '₦8,000',
    estimatedTime: '5 min',
    icon: '⚡',
    capacity: '4 seats',
    features: ['Zero Emissions', 'Premium', 'Fast Charging'],
    selected: true,
  },
  {
    id: '3',
    name: 'Comfort',
    description: 'Extra legroom and comfort',
    price: '₦5,000',
    estimatedTime: '3 min',
    icon: '🚙',
    capacity: '4 seats',
    features: ['Extra Comfort', 'Spacious'],
  },
  {
    id: '4',
    name: 'Economy',
    description: 'Budget-friendly option',
    price: '₦2,500',
    estimatedTime: '4 min',
    icon: '🚘',
    capacity: '4 seats',
    features: ['Budget', 'Efficient'],
  },
  {
    id: '5',
    name: 'Premium',
    description: 'Luxury experience',
    price: '₦12,000',
    estimatedTime: '2 min',
    icon: '🏎️',
    capacity: '4 seats',
    features: ['Luxury', 'Premium Sound', 'Leather Seats'],
  },
  {
    id: '6',
    name: 'Taxi 4 Seats',
    description: 'Standard taxi service',
    price: '₦3,000',
    estimatedTime: '3 min',
    icon: '🚕',
    capacity: '4 seats',
    features: ['Standard', 'Reliable'],
  },
  {
    id: '7',
    name: 'Taxi 7 Seats',
    description: 'Group travel option',
    price: '₦4,500',
    estimatedTime: '4 min',
    icon: '🚐',
    capacity: '7 seats',
    features: ['Group Travel', 'Spacious'],
  },
];

const VehicleSelectionScreen: React.FC = () => {
  const params = useLocalSearchParams();
  const mapRef = useRef<MapView>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleType | null>(null);
  const [routeCoordinates, setRouteCoordinates] = useState<Coordinate[]>([]);
  const [isLoadingRoute, setIsLoadingRoute] = useState<boolean>(false);
  const slideAnim = useRef(new Animated.Value(0)).current;
  
  const enhancedDirectionsService = EnhancedDirectionsService.getInstance();

  // Parse the location params from Expo Router
  const pickupLocation = JSON.parse(params.pickupLocation as string);
  const dropoffLocation = JSON.parse(params.dropoffLocation as string);

  useEffect(() => {
    const defaultSelected = vehicleTypes.find(vehicle => vehicle.selected);
    if (defaultSelected) {
      setSelectedVehicle(defaultSelected);
    }
  }, []);

  useEffect(() => {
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

    calculateRoute();
  }, [pickupLocation.coordinate, dropoffLocation.coordinate]);

  useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: isExpanded ? 1 : 0,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [isExpanded]);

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

  const handleVehicleSelect = (vehicle: VehicleType) => {
    setSelectedVehicle(vehicle);
    if (isExpanded) {
      setIsExpanded(false);
    }
  };

  const handleRequest = () => {
    if (!selectedVehicle) {
      Alert.alert('Please select a vehicle', 'Choose a vehicle type to continue');
      return;
    }

    router.push({
      pathname: '/booking/DriverSelectionScreen',
      params: {
        pickupLocation: JSON.stringify(pickupLocation),
        dropoffLocation: JSON.stringify(dropoffLocation),
        selectedVehicle: JSON.stringify(selectedVehicle),
      },
    });
  };

  const panelHeight = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['35%', '65%'],
  });

  const renderVehicleItem = (vehicle: VehicleType) => (
    <TouchableOpacity
      key={vehicle.id}
      style={[
        styles.vehicleItem,
        selectedVehicle?.id === vehicle.id && styles.selectedVehicleItem,
      ]}
      onPress={() => handleVehicleSelect(vehicle)}
    >
      <View style={styles.vehicleIcon}>
        <Text style={styles.vehicleEmoji}>{vehicle.icon}</Text>
      </View>
      <View style={styles.vehicleInfo}>
        <View style={styles.vehicleHeader}>
          <Text style={styles.vehicleName}>{vehicle.name}</Text>
          <Text style={styles.vehicleCapacity}>{vehicle.capacity}</Text>
        </View>
        <Text style={styles.vehicleDescription}>{vehicle.description}</Text>
        <View style={styles.featuresContainer}>
          {vehicle.features.map((feature, index) => (
            <View key={index} style={styles.featureTag}>
              <Text style={styles.featureText}>{feature}</Text>
            </View>
          ))}
        </View>
      </View>
      <View style={styles.vehiclePricing}>
        <Text style={styles.vehiclePrice}>{vehicle.price}</Text>
        <Text style={styles.vehicleTime}>{vehicle.estimatedTime}</Text>
      </View>
    </TouchableOpacity>
  );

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
        <Text style={styles.headerTitle}>Choose Your Ride</Text>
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

      {/* Vehicle Selection Panel */}
      <Animated.View style={[styles.vehiclePanel, { height: panelHeight }]}>
        {/* Panel Header */}
        <View style={styles.panelHeader}>
          <View style={styles.panelHandle} />
          <TouchableOpacity
            style={styles.expandButton}
            onPress={() => setIsExpanded(!isExpanded)}
          >
            <Text style={styles.expandButtonText}>
              {selectedVehicle?.name || 'Select Vehicle'}
            </Text>
            <Ionicons
              name={isExpanded ? "chevron-down" : "chevron-up"}
              size={20}
              color="#666"
            />
          </TouchableOpacity>
        </View>

        {/* Vehicle List */}
        <ScrollView
          style={styles.vehicleList}
          showsVerticalScrollIndicator={false}
        >
          {!isExpanded && selectedVehicle ? (
            renderVehicleItem(selectedVehicle)
          ) : (
            vehicleTypes.map(renderVehicleItem)
          )}
        </ScrollView>

        {/* Request Button */}
        <TouchableOpacity 
          style={[
            styles.requestButton,
            !selectedVehicle && styles.requestButtonDisabled
          ]} 
          onPress={handleRequest}
          disabled={!selectedVehicle}
        >
          <Text style={styles.requestButtonText}>
            Request {selectedVehicle?.name}
          </Text>
          <Text style={styles.requestButtonSubtext}>
            {selectedVehicle?.price}
          </Text>
        </TouchableOpacity>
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
  vehiclePanel: {
    backgroundColor: 'white',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  panelHeader: {
    alignItems: 'center',
    marginBottom: 15,
  },
  panelHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#E0E0E0',
    borderRadius: 2,
    marginBottom: 15,
  },
  expandButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingVertical: 8,
  },
  expandButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  vehicleList: {
    flex: 1,
  },
  vehicleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: 16,
    marginVertical: 4,
    backgroundColor: '#F8F9FA',
  },
  selectedVehicleItem: {
    backgroundColor: '#E8F4FD',
    borderColor: '#0282F8',
    borderWidth: 2,
  },
  vehicleIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  vehicleEmoji: {
    fontSize: 24,
  },
  vehicleInfo: {
    flex: 1,
  },
  vehicleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  vehicleName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginRight: 8,
  },
  vehicleCapacity: {
    fontSize: 12,
    color: '#666',
    backgroundColor: '#F0F0F0',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  vehicleDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  featuresContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  featureTag: {
    backgroundColor: 'white',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginRight: 6,
    marginBottom: 4,
  },
  featureText: {
    fontSize: 10,
    color: '#666',
    fontWeight: '500',
  },
  vehiclePricing: {
    alignItems: 'flex-end',
  },
  vehiclePrice: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    marginBottom: 4,
  },
  vehicleTime: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  requestButton: {
    backgroundColor: '#0282F8',
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 16,
    shadowColor: '#0282F8',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  requestButtonDisabled: {
    backgroundColor: '#CCCCCC',
    shadowColor: '#CCCCCC',
  },
  requestButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  requestButtonSubtext: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
    opacity: 0.9,
  },
});

export default VehicleSelectionScreen;