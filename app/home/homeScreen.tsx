import { FontAwesome5, Ionicons, MaterialIcons } from "@expo/vector-icons";
import { NavigationProp, RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Dimensions,
  Image,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { PanGestureHandler, State } from "react-native-gesture-handler";
import MapView, { Marker, PROVIDER_GOOGLE, Polyline } from "react-native-maps";
import { useAuth } from '../../contexts/AuthContext';

const { width, height } = Dimensions.get("window");

interface Coordinate {
  latitude: number;
  longitude: number;
}

interface MapRegion extends Coordinate {
  latitudeDelta: number;
  longitudeDelta: number;
}

type RootStackParamList = {
  Auth: undefined; 
  'services/DropOffLocationScreen': undefined;
  'booking/VehicleSelectionScreen': {
    pickupLocation: { coordinate: Coordinate; address: string };
    dropoffLocation: { coordinate: Coordinate; address: string };
  };
};

type HomeScreenRouteProp = RouteProp<{
  'home/homeScreen': {
    selectedDropOffLocation?: {
      coordinate: Coordinate;
      address: string;
    };
  };
}, 'home/homeScreen'>;

type HomeNavigationProp = NavigationProp<RootStackParamList>;

// Maiduguri bus stops coordinates
const MAIDUGURI_BUS_STOPS = [
  {
    id: 1,
    name: "Maiduguri Main Motor Park",
    coordinate: { latitude: 11.8464, longitude: 13.1609 },
    address: "Maiduguri Main Motor Park, Borno State"
  },
  {
    id: 2,
    name: "Bama Road Park",
    coordinate: { latitude: 11.8512, longitude: 13.1623 },
    address: "Bama Road Motor Park, Maiduguri"
  },
  {
    id: 3,
    name: "Monday Market",
    coordinate: { latitude: 11.8356, longitude: 13.1547 },
    address: "Monday Market, Maiduguri Central"
  },
  {
    id: 4,
    name: "University of Maiduguri",
    coordinate: { latitude: 11.8333, longitude: 13.1500 },
    address: "University of Maiduguri Main Gate"
  },
  {
    id: 5,
    name: "State Secretariat",
    coordinate: { latitude: 11.8578, longitude: 13.1589 },
    address: "Borno State Secretariat, Maiduguri"
  }
];

// Calculate distance between two coordinates
const calculateDistance = (coord1: Coordinate, coord2: Coordinate): number => {
  const R = 6371; // Earth's radius in km
  const dLat = (coord2.latitude - coord1.latitude) * Math.PI / 180;
  const dLon = (coord2.longitude - coord1.longitude) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(coord1.latitude * Math.PI / 180) * Math.cos(coord2.latitude * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c; // Distance in km
};

// Simple directions fallback
const getEnhancedDirections = async (start: Coordinate, end: Coordinate) => {
  // Calculate straight line distance as fallback
  const distance = calculateDistance(start, end);
  return {
    coordinates: [start, end],
    distance: `${distance.toFixed(1)} km`,
    duration: `${Math.round(distance * 3)} min` // Rough estimate: 3 min per km
  };
};

const HomeScreen: React.FC = () => {
  const navigation = useNavigation<HomeNavigationProp>();
  const route = useRoute<HomeScreenRouteProp>();
  const { user } = useAuth();
  const [selectedLocation, setSelectedLocation] = useState<"pickup" | "dropoff">("pickup");
  const [currentLocation, setCurrentLocation] = useState<Coordinate>({
    latitude: 11.8469,
    longitude: 13.1571,
  });
  const [dropOffLocation, setDropOffLocation] = useState<{
    coordinate: Coordinate;
    address: string;
  } | null>(null);
  const [isLocationLoaded, setIsLocationLoaded] = useState<boolean>(false);
  const [locationPermission, setLocationPermission] = useState<boolean>(false);
  const [nearestBusStop, setNearestBusStop] = useState<{
    coordinate: Coordinate;
    address: string;
    name: string;
    distance: number;
  } | null>(null);
  const mapRef = useRef<MapView>(null);
  const [isPanelExpanded, setIsPanelExpanded] = useState(false);
  const [routeCoordinates, setRouteCoordinates] = useState<Coordinate[]>([]);
  const [tripInfo, setTripInfo] = useState<{distance: string; duration: string} | null>(null);
  const [isLoadingRoute, setIsLoadingRoute] = useState<boolean>(false);
  const [currentAddress, setCurrentAddress] = useState<string>("Getting your location...");
  const [mapType, setMapType] = useState<'standard' | 'satellite' | 'hybrid'>('standard');

  const translateY = useRef(new Animated.Value(0)).current;
  const minPanelHeight = 200;
  const maxPanelHeight = height * 0.7;

  // Enhanced Maiduguri coordinates with better zoom level
  const MAIDUGURI_COORDS: MapRegion = {
    latitude: 11.8469,
    longitude: 13.1571,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
  };

  // Find nearest bus stop
  const findNearestBusStop = (userLocation: Coordinate) => {
    let nearest = null;
    let minDistance = Infinity;

    MAIDUGURI_BUS_STOPS.forEach(stop => {
      const distance = calculateDistance(userLocation, stop.coordinate);
      if (distance < minDistance) {
        minDistance = distance;
        nearest = { ...stop, distance };
      }
    });

    return nearest;
  };

  // Get address from coordinates
  const getAddressFromCoordinates = async (coords: Coordinate): Promise<string> => {
    try {
      const address = await Location.reverseGeocodeAsync(coords);
      if (address.length > 0) {
        const firstAddress = address[0];
        return `${firstAddress.street || ''} ${firstAddress.city || 'Maiduguri'}, ${firstAddress.region || 'Borno State'}`.trim();
      }
      return "Maiduguri, Borno State";
    } catch (error) {
      console.error('Reverse geocoding error:', error);
      return "Maiduguri, Borno State";
    }
  };

  // Handle selected drop-off location from navigation params
  useEffect(() => {
    if (route.params?.selectedDropOffLocation) {
      setDropOffLocation(route.params.selectedDropOffLocation);
    }
  }, [route.params?.selectedDropOffLocation]);

  // Calculate route when drop-off location changes
  useEffect(() => {
    const calculateRoute = async () => {
      if (dropOffLocation && isLocationLoaded) {
        setIsLoadingRoute(true);
        try {
          const routeData = await getEnhancedDirections(
            currentLocation,
            dropOffLocation.coordinate
          );
          
          if (routeData) {
            setRouteCoordinates(routeData.coordinates);
            setTripInfo({
              distance: routeData.distance,
              duration: routeData.duration,
            });
          }
        } catch (error) {
          console.error('Route calculation failed:', error);
          setRouteCoordinates([currentLocation, dropOffLocation.coordinate]);
          setTripInfo(null);
        } finally {
          setIsLoadingRoute(false);
        }
      } else {
        setRouteCoordinates([]);
        setTripInfo(null);
      }
    };

    calculateRoute();
  }, [dropOffLocation, currentLocation, isLocationLoaded]);

  const handleSelectDropOffLocation = (): void => {
    navigation.navigate('services/DropOffLocationScreen');
  };

  const handleRequestRide = (): void => {
    if (!dropOffLocation) {
      Alert.alert('Select Drop-off Location', 'Please select a drop-off location to continue');
      return;
    }

    router.push({
      pathname: '/booking/VehicleSelectionScreen',
      params: {
        pickupLocation: JSON.stringify({
          coordinate: currentLocation,
          address: currentAddress,
        }),
        dropoffLocation: JSON.stringify(dropOffLocation),
      },
    });
  };

  const getCurrentLocation = async (): Promise<void> => {
    try {
      console.log('Requesting location permissions...');
      
      // First, check if permission is already granted
      let { status } = await Location.getForegroundPermissionsAsync();
      
      if (status !== 'granted') {
        // Request permission if not granted
        const { status: newStatus } = await Location.requestForegroundPermissionsAsync();
        status = newStatus;
      }

      if (status !== 'granted') {
        setLocationPermission(false);
        Alert.alert(
          'Location Permission Required', 
          'Enable location to use the map and find nearby bus stops.',
          [
            {
              text: 'Cancel',
              style: 'cancel',
            },
            {
              text: 'Settings',
              onPress: () => Location.getForegroundPermissionsAsync(),
            },
          ]
        );
        return;
      }

      setLocationPermission(true);
      console.log('Location permission granted, getting current position...');

      // Get current position with high accuracy
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
        timeInterval: 5000,
        distanceInterval: 10,
      });

      console.log('Location obtained:', location.coords);

      const newLocation: Coordinate = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };

      setCurrentLocation(newLocation);
      setIsLocationLoaded(true);

      // Get address for current location
      const address = await getAddressFromCoordinates(newLocation);
      setCurrentAddress(address);

      // Find nearest bus stop
      const nearestStop = findNearestBusStop(newLocation);
      setNearestBusStop(nearestStop);

      // Center map on user location
      if (mapRef.current) {
        mapRef.current.animateToRegion({
          ...newLocation,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        }, 1000);
      }

    } catch (error) {
      console.error('Location error:', error);
      
      // Fallback to Maiduguri coordinates if location fails
      setCurrentLocation({
        latitude: 11.8469,
        longitude: 13.1571,
      });
      setCurrentAddress("Maiduguri, Borno State");
      setIsLocationLoaded(true);
      
      const nearestStop = findNearestBusStop({ latitude: 11.8469, longitude: 13.1571 });
      setNearestBusStop(nearestStop);
      
      Alert.alert(
        'Location Error', 
        'Using default Maiduguri location. Please check your location settings.',
        [{ text: 'OK' }]
      );
    }
  };

  useEffect(() => {
    getCurrentLocation();
  }, []);

  const centerOnCurrentLocation = () => {
    if (mapRef.current && isLocationLoaded) {
      mapRef.current.animateToRegion({
        ...currentLocation,
        latitudeDelta: 0.02,
        longitudeDelta: 0.02,
      }, 1000);
    } else {
      getCurrentLocation();
    }
  };

  const toggleMapType = () => {
    const mapTypes: ('standard' | 'satellite' | 'hybrid')[] = ['standard', 'satellite', 'hybrid'];
    const currentIndex = mapTypes.indexOf(mapType);
    const nextIndex = (currentIndex + 1) % mapTypes.length;
    setMapType(mapTypes[nextIndex]);
  };

  const onGestureEvent = Animated.event(
    [{ nativeEvent: { translationY: translateY } }],
    { useNativeDriver: false }
  );

  const onHandlerStateChange = (event: any) => {
    if (event.nativeEvent.oldState === State.ACTIVE) {
      const { translationY } = event.nativeEvent;
      
      if (translationY < -50) {
        setIsPanelExpanded(true);
      } else if (translationY > 50) {
        setIsPanelExpanded(false);
      }
      Animated.spring(translateY, { toValue: 0, useNativeDriver: false }).start();
    }
  };

  const togglePanel = () => {
    setIsPanelExpanded(!isPanelExpanded);
  };

  const selectNearestBusStop = () => {
    if (nearestBusStop) {
      setDropOffLocation({
        coordinate: nearestBusStop.coordinate,
        address: nearestBusStop.address,
      });
      
      if (mapRef.current) {
        mapRef.current.animateToRegion({
          ...nearestBusStop.coordinate,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }, 1000);
      }
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="white" />

      <View style={styles.mapContainer}>
        <MapView
          ref={mapRef}
          provider={PROVIDER_GOOGLE}
          style={styles.map}
          initialRegion={MAIDUGURI_COORDS}
          showsUserLocation={true}
          showsMyLocationButton={false}
          showsCompass={true}
          showsBuildings={true}
          showsTraffic={false}
          showsIndoors={true}
          zoomEnabled={true}
          scrollEnabled={true}
          pitchEnabled={true}
          rotateEnabled={true}
          mapType={mapType} // Use state for map type
          loadingEnabled={true}
          loadingIndicatorColor="#666666"
          loadingBackgroundColor="#f8f8f8"
          // REMOVED customMapStyle to show default road networks
        >
          {/* User Location is automatically shown by showsUserLocation */}

          {/* Nearest Bus Stop Marker */}
          {nearestBusStop && (
            <Marker
              coordinate={nearestBusStop.coordinate}
              title={`Nearest Bus Stop: ${nearestBusStop.name}`}
              description={`${nearestBusStop.distance.toFixed(2)} km away`}
              onPress={selectNearestBusStop}
            >
              <View style={styles.busStopMarker}>
                <Ionicons name="bus" size={20} color="white" />
              </View>
            </Marker>
          )}

          {/* Other Bus Stops */}
          {MAIDUGURI_BUS_STOPS.map((stop) => (
            <Marker
              key={stop.id}
              coordinate={stop.coordinate}
              title={stop.name}
              description={stop.address}
              onPress={() => {
                setDropOffLocation({
                  coordinate: stop.coordinate,
                  address: stop.address,
                });
              }}
            >
              <View style={styles.busStopMarker}>
                <Ionicons name="location" size={16} color="white" />
              </View>
            </Marker>
          ))}

          {/* Drop-off Location Marker */}
          {dropOffLocation && (
            <Marker
              coordinate={dropOffLocation.coordinate}
              title="Drop-off Location"
              description={dropOffLocation.address}
            >
              <Ionicons name="location" size={30} color="#F44336" />
            </Marker>
          )}

          {/* Route Polyline */}
          {routeCoordinates.length > 0 && (
            <Polyline
              coordinates={routeCoordinates}
              strokeColor="#2196F3"
              strokeWidth={4}
              lineJoin="round"
              lineCap="round"
            />
          )}
        </MapView>

        {/* Profile Picture */}
        <View style={styles.profileContainer}>
          <TouchableOpacity style={styles.profilePicture}>
            {user?.avatar_url ? (
              <Image 
                source={{ uri: user.avatar_url }}
                style={styles.profileImage}
              />
            ) : (
              <FontAwesome5 name="user" size={24} color="#666" />
            )}
          </TouchableOpacity>
        </View>

        {/* Location Button */}
        <TouchableOpacity 
          style={styles.locationButton}
          onPress={centerOnCurrentLocation}
        >
          <Ionicons name="locate" size={22} color="#2196F3" />
        </TouchableOpacity>

        {/* Map Type Toggle Button */}
        <TouchableOpacity 
          style={styles.mapTypeButton}
          onPress={toggleMapType}
        >
          <Ionicons 
            name={mapType === 'standard' ? 'map' : mapType === 'satellite' ? 'earth' : 'layers'} 
            size={20} 
            color="#2196F3" 
          />
          <Text style={styles.mapTypeButtonText}>
            {mapType === 'standard' ? 'Standard' : mapType === 'satellite' ? 'Satellite' : 'Hybrid'}
          </Text>
        </TouchableOpacity>

        {/* Nearest Bus Stop Button */}
        {nearestBusStop && (
          <TouchableOpacity 
            style={styles.busStopButton}
            onPress={selectNearestBusStop}
          >
            <Ionicons name="bus" size={20} color="white" />
            <Text style={styles.busStopButtonText}>Nearest Bus Stop</Text>
          </TouchableOpacity>
        )}

        {/* Location Status Indicator */}
        <View style={styles.locationStatusContainer}>
          <View style={[styles.statusDot, { backgroundColor: isLocationLoaded ? '#4CAF50' : '#FF9800' }]} />
          <Text style={styles.locationStatusText}>
            {isLocationLoaded ? 'Location found' : 'Getting location...'}
          </Text>
        </View>

        {/* Bottom Panel */}
        <PanGestureHandler
          onGestureEvent={onGestureEvent}
          onHandlerStateChange={onHandlerStateChange}
        >
          <Animated.View
            style={[
              styles.bottomPanel,
              { 
                height: isPanelExpanded ? maxPanelHeight : minPanelHeight,
                transform: [{ translateY }] 
              },
            ]}
          >
            <TouchableOpacity onPress={togglePanel} style={styles.handleContainer}>
              <View style={styles.handle} />
            </TouchableOpacity>

            <ScrollView
              showsVerticalScrollIndicator={false}
              style={styles.expandableContent}
            >
              <View style={{ flexDirection: "column" }}>
                {/* Pickup Section */}
                <View>
                  <Text style={styles.sectionTitle}>PICKUP</Text>
                  <TouchableOpacity
                    style={[
                      styles.locationItem,
                      selectedLocation === "pickup" && styles.selectedLocation,
                    ]}
                    onPress={() => {
                      setSelectedLocation("pickup");
                      if (mapRef.current) {
                        mapRef.current.animateToRegion(
                          {
                            ...currentLocation,
                            latitudeDelta: 0.005,
                            longitudeDelta: 0.005,
                          },
                          1000
                        );
                      }
                    }}
                  >
                    <View style={styles.greenDot} />
                    <View style={styles.locationTextContainer}>
                      <Text style={styles.locationTitle}>My current location</Text>
                      <Text style={styles.locationSubtitle}>{currentAddress}</Text>
                      {nearestBusStop && (
                        <Text style={styles.nearestStopText}>
                          Nearest bus stop: {nearestBusStop.distance.toFixed(2)} km
                        </Text>
                      )}
                      {!isLocationLoaded && (
                        <Text style={styles.loadingText}>Getting your location...</Text>
                      )}
                    </View>
                  </TouchableOpacity>
                </View>

                {/* Vertical line indicator */}
                <View style={{ paddingLeft: 30, paddingBottom: 10 }}>
                  <View style={{ flexDirection: "column", gap: 4 }}>
                    {[...Array(4)].map((_, i) => (
                      <View
                        key={i}
                        style={{ width: 2, backgroundColor: "#C8C7CC", height: 8 }}
                      />
                    ))}
                  </View>
                </View>

                {/* Drop-off Section */}
                <View style={{ paddingBottom: 30 }}>
                  <Text style={styles.sectionTitle}>DROP-OFF</Text>
                  <TouchableOpacity
                    style={[
                      styles.locationItem,
                      selectedLocation === "dropoff" && styles.selectedLocation,
                    ]}
                    onPress={() => {
                      setSelectedLocation("dropoff");
                      if (dropOffLocation) {
                        if (mapRef.current) {
                          mapRef.current.animateToRegion(
                            {
                              ...dropOffLocation.coordinate,
                              latitudeDelta: 0.005,
                              longitudeDelta: 0.005,
                            },
                            1000
                          );
                        }
                      } else {
                        handleSelectDropOffLocation();
                      }
                    }}
                  >
                    <MaterialIcons name="location-pin" size={24} color="red" />
                    <View style={styles.locationTextContainer}>
                      {dropOffLocation ? (
                        <>
                          <Text style={styles.locationTitle} numberOfLines={1}>
                            {dropOffLocation.address.split(',')[0]}
                          </Text>
                          <Text style={styles.locationSubtitle} numberOfLines={1}>
                            Drop-off location
                          </Text>
                          {tripInfo && (
                            <Text style={styles.tripInfoText} numberOfLines={1}>
                              {tripInfo.distance} • {tripInfo.duration}
                            </Text>
                          )}
                          {isLoadingRoute && (
                            <Text style={styles.loadingText}>Calculating route...</Text>
                          )}
                        </>
                      ) : (
                        <>
                          <Text style={styles.locationTitle}>Select drop-off</Text>
                          <Text style={styles.locationSubtitle}>Tap to choose location</Text>
                          {nearestBusStop && (
                            <TouchableOpacity 
                              style={styles.suggestedLocation}
                              onPress={selectNearestBusStop}
                            >
                              <Ionicons name="bus" size={16} color="#2196F3" />
                              <Text style={styles.suggestedLocationText}>
                                Use nearest bus stop ({nearestBusStop.distance.toFixed(2)} km)
                              </Text>
                            </TouchableOpacity>
                          )}
                        </>
                      )}
                    </View>
                  </TouchableOpacity>
                </View>

                {/* Request Ride Button */}
                {dropOffLocation && (
                  <View style={styles.requestContainer}>
                    <TouchableOpacity
                      style={styles.requestButton}
                      onPress={handleRequestRide}
                    >
                      <Text style={styles.requestButtonText}>Request Ride</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </ScrollView>
          </Animated.View>
        </PanGestureHandler>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "white",
  },
  mapContainer: {
    flex: 1,
    position: "relative",
  },
  map: {
    width: width,
    height: height,
    flex: 1,
    ...StyleSheet.absoluteFillObject,
  },
  busStopMarker: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#FF9800",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "white",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 5,
  },
  profileContainer: {
    position: "absolute",
    top: 50,
    left: 20,
    zIndex: 1000,
  },
  profilePicture: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "white",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#f0f0f0",
  },
  profileImage: {
    width: 46,
    height: 46,
    borderRadius: 23,
  },
  locationButton: {
    position: "absolute",
    top: 170,
    right: 20,
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "white",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
    borderWidth: 1,
    borderColor: "#e0e0e0",
    zIndex: 1000,
  },
  mapTypeButton: {
    position: "absolute",
    top: 230,
    right: 20,
    backgroundColor: "white",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 25,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
    zIndex: 1000,
  },
  mapTypeButtonText: {
    color: "#2196F3",
    fontSize: 12,
    fontWeight: "600",
    marginLeft: 5,
  },
  busStopButton: {
    position: "absolute",
    top: 290,
    right: 20,
    backgroundColor: "#FF9800",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 25,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
    zIndex: 1000,
  },
  busStopButtonText: {
    color: "white",
    fontSize: 12,
    fontWeight: "600",
    marginLeft: 5,
  },
  locationStatusContainer: {
    position: "absolute",
    top: 120,
    left: 20,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
    zIndex: 1000,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  locationStatusText: {
    fontSize: 12,
    color: "#333",
    fontWeight: "500",
  },
  bottomPanel: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "white",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 10,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  handle: {
    width: 50,
    height: 5,
    backgroundColor: "#C0C0C0",
    borderRadius: 3,
    alignSelf: "center",
  },
  handleContainer: {
    width: "100%",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  expandableContent: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 13,
    color: "#666",
    fontWeight: "600",
    letterSpacing: 1.2,
    paddingLeft: 25,
    marginBottom: 12,
    textTransform: "uppercase",
  },
  locationItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 18,
    borderRadius: 8,
    marginVertical: 4,
    marginHorizontal: 10,
    backgroundColor: "white",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  selectedLocation: {
    backgroundColor: "#E3F2FD",
    borderWidth: 2,
    borderColor: "#2196F3",
  },
  greenDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#4CAF50",
    marginRight: 15,
  },
  locationTextContainer: {
    flex: 1,
  },
  locationTitle: {
    fontSize: 16,
    color: "#333",
    fontWeight: "400",
  },
  locationSubtitle: {
    fontSize: 14,
    color: "#666",
    fontWeight: "300",
  },
  nearestStopText: {
    fontSize: 12,
    color: "#FF9800",
    fontWeight: "500",
    marginTop: 2,
  },
  suggestedLocation: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    padding: 8,
    backgroundColor: "#E3F2FD",
    borderRadius: 6,
  },
  suggestedLocationText: {
    fontSize: 12,
    color: "#2196F3",
    fontWeight: "500",
    marginLeft: 5,
  },
  requestContainer: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
  },
  requestButton: {
    backgroundColor: "#2196F3",
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  requestButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
  tripInfoText: {
    fontSize: 12,
    color: "#2196F3",
    fontWeight: "500",
    marginTop: 2,
  },
  loadingText: {
    fontSize: 12,
    color: "#999",
    fontStyle: "italic",
    marginTop: 2,
  },
});

export default HomeScreen;