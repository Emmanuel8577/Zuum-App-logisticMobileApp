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

const vehicleTypes: VehicleType[] = [
  {
    id: '1',
    name: 'Electric Car 1',
    description: 'Affordable everyday rides',
    price: '₦2,500',
    estimatedTime: '2 min',
    icon: '🚗',
    capacity: '4 seats',
    features: ['AC', 'Standard'],
  },
  {
    id: '2',
    name: 'Electric Car 2',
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
    name: 'Electric Car 3',
    description: 'Extra legroom and comfort',
    price: '₦5,000',
    estimatedTime: '3 min',
    icon: '🚙',
    capacity: '4 seats',
    features: ['Extra Comfort', 'Spacious'],
  },
  {
    id: '4',
    name: 'Electric Car 4',
    description: 'Budget-friendly option',
    price: '₦2,500',
    estimatedTime: '4 min',
    icon: '🚘',
    capacity: '4 seats',
    features: ['Budget', 'Efficient'],
  },
  {
    id: '5',
    name: 'Electric Car 5',
    description: 'Luxury experience',
    price: '₦12,000',
    estimatedTime: '2 min',
    icon: '🏎️',
    capacity: '4 seats',
    features: ['Luxury', 'Premium Sound', 'Leather Seats'],
  },
  {
    id: '6',
    name: 'Electric Car 6',
    description: 'Standard taxi service',
    price: '₦3,000',
    estimatedTime: '3 min',
    icon: '🚕',
    capacity: '4 seats',
    features: ['Standard', 'Reliable'],
  },
  {
    id: '7',
    name: 'Electric Car 7',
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
  const [isPanelExpanded, setIsPanelExpanded] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleType | null>(null);
  const [routeCoordinates, setRouteCoordinates] = useState<Coordinate[]>([]);
  const [isLoadingRoute, setIsLoadingRoute] = useState<boolean>(false);
  const slideAnim = useRef(new Animated.Value(0)).current;
  const vehicleListRef = useRef<ScrollView>(null);
  
  const enhancedDirectionsService = EnhancedDirectionsService.getInstance();

  // Parse the location params from Expo Router
  const pickupLocation = JSON.parse(params.pickupLocation as string);
  const dropoffLocation = JSON.parse(params.dropoffLocation as string);

  // Initialize with default selected vehicle
  useEffect(() => {
    const defaultSelected = vehicleTypes.find(vehicle => vehicle.selected);
    if (defaultSelected) {
      setSelectedVehicle(defaultSelected);
    }
  }, []);

  // Calculate route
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

  // Panel animation
  useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: isPanelExpanded ? 1 : 0,
      duration: 300,
      useNativeDriver: false,
    }).start();
    
    // Scroll to selected vehicle when expanded
    if (isPanelExpanded && selectedVehicle && vehicleListRef.current) {
      const index = vehicleTypes.findIndex(v => v.id === selectedVehicle.id);
      setTimeout(() => {
        vehicleListRef.current?.scrollTo({
          y: index * 120,
          animated: true,
        });
      }, 350);
    }
  }, [isPanelExpanded]);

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
    // Auto-collapse panel after selection for better focus
    if (isPanelExpanded) {
      setIsPanelExpanded(false);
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

  // Panel height: Show more vehicles initially
  const panelHeight = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['50%', '85%'], // Increased initial height to show 2-3 vehicles
  });

  const renderVehicleItem = (vehicle: VehicleType, index: number) => (
    <TouchableOpacity
      key={vehicle.id}
      style={[
        styles.vehicleItem,
        selectedVehicle?.id === vehicle.id && styles.selectedVehicleItem,
        index === vehicleTypes.length - 1 && styles.lastVehicleItem,
      ]}
      onPress={() => handleVehicleSelect(vehicle)}
      activeOpacity={0.7}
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
          {vehicle.features.map((feature, idx) => (
            <View key={idx} style={styles.featureTag}>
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
        {/* Panel Header with Clear Instructions */}
        <TouchableOpacity
          style={styles.panelHeader}
          onPress={() => setIsPanelExpanded(!isPanelExpanded)}
          activeOpacity={0.8}
        >
          <View style={styles.panelHandle} />
          <View style={styles.expandButton}>
            <View style={styles.expandButtonContent}>
              <View>
                <Text style={styles.selectedVehicleTitle}>
                  {selectedVehicle?.name || 'Select a vehicle'}
                </Text>
                <Text style={styles.expandHintText}>
                  {isPanelExpanded ? 'Tap to see less options' : 'Tap or swipe up to see all options'}
                </Text>
              </View>
              <Ionicons
                name={isPanelExpanded ? "chevron-down" : "chevron-up"}
                size={24}
                color="#666"
              />
            </View>
          </View>
        </TouchableOpacity>

        {/* Always show vehicle list */}
        <ScrollView
          ref={vehicleListRef}
          style={styles.vehicleList}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.vehicleListContent}
          scrollEnabled={isPanelExpanded}
          nestedScrollEnabled={true}
        >
          <Text style={styles.availableRidesTitle}>
            Available Rides ({vehicleTypes.length})
          </Text>
          
          {vehicleTypes.map((vehicle, index) => renderVehicleItem(vehicle, index))}
          
          {/* Show scroll hint when not expanded */}
          {!isPanelExpanded && vehicleTypes.length > 2 && (
            <View style={styles.scrollHintContainer}>
              <Text style={styles.scrollHintText}>
                ↑ More options available
              </Text>
            </View>
          )}
        </ScrollView>

        {/* Request Button - Always visible */}
        <View style={styles.buttonContainer}>
          <TouchableOpacity 
            style={[
              styles.requestButton,
              !selectedVehicle && styles.requestButtonDisabled
            ]} 
            onPress={handleRequest}
            disabled={!selectedVehicle}
            activeOpacity={0.8}
          >
            <View style={styles.requestButtonContent}>
              <Text style={styles.requestButtonText}>
                Request {selectedVehicle?.name || 'Ride'}
              </Text>
              <Text style={styles.requestButtonSubtext}>
                {selectedVehicle?.price || 'Select vehicle'}
              </Text>
            </View>
            <Ionicons name="car-sport" size={24} color="white" />
          </TouchableOpacity>
        </View>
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
    paddingTop: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 20,
  },
  panelHeader: {
    alignItems: 'center',
    paddingBottom: 12,
  },
  panelHandle: {
    width: 40,
    height: 6,
    backgroundColor: '#E0E0E0',
    borderRadius: 3,
    marginBottom: 16,
  },
  expandButton: {
    width: '100%',
  },
  expandButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  selectedVehicleTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    marginBottom: 4,
  },
  expandHintText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  vehicleList: {
    flex: 1,
  },
  vehicleListContent: {
    paddingBottom: 100, // Extra space for button
  },
  availableRidesTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
    marginTop: 8,
  },
  vehicleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: 16,
    marginVertical: 6,
    backgroundColor: '#F8F9FA',
  },
  selectedVehicleItem: {
    backgroundColor: '#E8F4FD',
    borderColor: '#0282F8',
    borderWidth: 2,
  },
  lastVehicleItem: {
    marginBottom: 20,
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
  scrollHintContainer: {
    alignItems: 'center',
    paddingVertical: 12,
    marginTop: 8,
  },
  scrollHintText: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
  },
  buttonContainer: {
    position: 'absolute',
    bottom: 38,
    left: 20,
    right: 20,
    zIndex: 10,
  },
  requestButton: {
    backgroundColor: '#0282F8',
    paddingVertical: 18,
    paddingHorizontal: 24,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#0282F8',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  requestButtonContent: {
    flex: 1,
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