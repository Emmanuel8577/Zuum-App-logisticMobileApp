import { FontAwesome5, Ionicons } from "@expo/vector-icons";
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
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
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
  const { user, signOut } = useAuth();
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
  const [routeCoordinates, setRouteCoordinates] = useState<Coordinate[]>([]);
  const [tripInfo, setTripInfo] = useState<{distance: string; duration: string} | null>(null);
  const [isLoadingRoute, setIsLoadingRoute] = useState<boolean>(false);
  const [currentAddress, setCurrentAddress] = useState<string>("Getting your location...");
  const [mapType, setMapType] = useState<'standard' | 'satellite' | 'hybrid'>('standard');
  const [showSidebar, setShowSidebar] = useState(false);

  const sidebarTranslateX = useRef(new Animated.Value(-width)).current;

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

  // Toggle sidebar
  const toggleSidebar = () => {
    if (showSidebar) {
      // Close sidebar
      Animated.spring(sidebarTranslateX, {
        toValue: -width,
        useNativeDriver: true,
        tension: 50,
        friction: 7,
      }).start(() => setShowSidebar(false));
    } else {
      // Open sidebar
      setShowSidebar(true);
      Animated.spring(sidebarTranslateX, {
        toValue: 0,
        useNativeDriver: true,
        tension: 50,
        friction: 7,
      }).start();
    }
  };

  // Close sidebar
  const closeSidebar = () => {
    Animated.spring(sidebarTranslateX, {
      toValue: -width,
      useNativeDriver: true,
      tension: 50,
      friction: 7,
    }).start(() => setShowSidebar(false));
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

  // Menu items for sidebar
  const menuItems = [
    {
      id: 'payment',
      title: 'Payment',
      icon: 'card-outline',
      screen: '/payment-methods',
    },
    {
      id: 'trips',
      title: 'My Trips',
      icon: 'car-sport-outline',
      screen: '/bookings',
    },
    {
      id: 'promotions',
      title: 'Promotions',
      icon: 'gift-outline',
      screen: '',
    },
    {
      id: 'support',
      title: 'Support',
      icon: 'help-circle-outline',
      screen: '',
    },
    {
      id: 'about',
      title: 'About',
      icon: 'information-circle-outline',
      screen: '',
    },
  ];

  const handleMenuItemPress = (screen: string) => {
    closeSidebar();
    setTimeout(() => {
      router.push(screen as any);
    }, 300);
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            closeSidebar();
            setTimeout(async () => {
              await signOut();
              router.replace('/Auth/signInScreen');
            }, 300);
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="white" />

      {/* Sidebar Overlay */}
      {showSidebar && (
        <TouchableOpacity
          style={styles.sidebarOverlay}
          activeOpacity={1}
          onPress={closeSidebar}
        />
      )}

      {/* Sidebar */}
      <Animated.View
        style={[
          styles.sidebar,
          {
            transform: [{ translateX: sidebarTranslateX }],
          },
        ]}
      >
        <View style={styles.sidebarScrollView}>
          {/* User Info Section */}
          <View style={styles.userInfoSection}>
            <View style={styles.userAvatarContainer}>
              {user?.avatar_url ? (
                <Image 
                  source={{ uri: user.avatar_url }}
                  style={styles.sidebarAvatar}
                />
              ) : (
                <View style={styles.sidebarAvatarPlaceholder}>
                  <FontAwesome5 name="user" size={30} color="#666" />
                </View>
              )}
            </View>
            <Text style={styles.userName}>
              {user?.email?.split('@')[0] || 'Guest User'}
            </Text>
            <Text style={styles.userEmail}>
              {user?.email || 'guest@example.com'}
            </Text>
            
            <TouchableOpacity 
              style={styles.myProfileButton}
              onPress={() => handleMenuItemPress('/profile')}
            >
              <Text style={styles.myProfileText}>My Profile</Text>
            </TouchableOpacity>
          </View>

          {/* Menu Items */}
          <View style={styles.menuSection}>
            {menuItems.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.menuItem}
                onPress={() => handleMenuItemPress(item.screen)}
              >
                <View style={styles.menuItemLeft}>
                  <Ionicons name={item.icon as any} size={22} color="#666" />
                  <Text style={styles.menuItemText}>{item.title}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#999" />
              </TouchableOpacity>
            ))}
          </View>

          {/* Logout Button */}
          {user && (
            <TouchableOpacity
              style={styles.logoutButton}
              onPress={handleLogout}
            >
              <Ionicons name="log-out-outline" size={22} color="#FF3B30" />
              <Text style={styles.logoutText}>Logout</Text>
            </TouchableOpacity>
          )}
        </View>
      </Animated.View>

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
          mapType={mapType}
          loadingEnabled={true}
          loadingIndicatorColor="#666666"
          loadingBackgroundColor="#f8f8f8"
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

        {/* Hamburger Menu Button Only */}
        <TouchableOpacity 
          style={styles.hamburgerMenuButton}
          onPress={toggleSidebar}
        >
          <Ionicons 
            name={showSidebar ? "close" : "menu"} 
            size={24} 
            color="#333" 
          />
        </TouchableOpacity>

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

        {/* Main Card - Extends to screen edges */}
        <View style={styles.mainCard}>
          {/* Search Box - Shown when no destination is selected */}
          {!dropOffLocation ? (
            <TouchableOpacity 
              style={styles.searchCard}
              onPress={handleSelectDropOffLocation}
              activeOpacity={0.8}
            >
              <View style={styles.searchIconContainer}>
                <Ionicons name="search" size={24} color="#2196F3" />
              </View>
              <View style={styles.searchTextContainer}>
                <Text style={styles.searchPlaceholder}>Where are you going?</Text>
                <Text style={styles.searchSubtitle}>Tap to select destination</Text>
              </View>
              <TouchableOpacity 
                style={styles.microphoneButton}
                onPress={() => {
                  Alert.alert('Voice Input', 'Voice input feature coming soon!');
                }}
              >
                <Ionicons name="mic-outline" size={22} color="#666" />
              </TouchableOpacity>
            </TouchableOpacity>
          ) : (
            /* Destination Card - Shown when destination is selected */
            <View style={styles.destinationCard}>
              <View style={styles.destinationHeader}>
                <Text style={styles.destinationTitle}>Selected Destination</Text>
                <TouchableOpacity 
                  style={styles.changeButton}
                  onPress={handleSelectDropOffLocation}
                >
                  <Text style={styles.changeButtonText}>Change</Text>
                </TouchableOpacity>
              </View>
              
              <View style={styles.locationRow}>
                <View style={styles.locationIconWrapper}>
                  <Ionicons name="location" size={22} color="#2196F3" />
                </View>
                <View style={styles.locationDetails}>
                  <Text style={styles.locationAddress} numberOfLines={2}>
                    {dropOffLocation.address}
                  </Text>
                  {tripInfo && (
                    <View style={styles.tripInfoRow}>
                      <View style={styles.tripInfoItem}>
                        <Ionicons name="time-outline" size={16} color="#666" />
                        <Text style={styles.tripInfoText}>{tripInfo.duration}</Text>
                      </View>
                      <View style={styles.tripInfoItem}>
                        <Ionicons name="speedometer-outline" size={16} color="#666" />
                        <Text style={styles.tripInfoText}>{tripInfo.distance}</Text>
                      </View>
                    </View>
                  )}
                </View>
              </View>

              {/* Request Ride Button - Always Visible */}
              <TouchableOpacity
                style={styles.requestRideButton}
                onPress={handleRequestRide}
              >
                <Text style={styles.requestRideButtonText}>Request Ride</Text>
                <Ionicons name="car-sport" size={22} color="white" />
              </TouchableOpacity>
            </View>
          )}
        </View>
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
  hamburgerMenuButton: {
    position: "absolute",
    top: 50,
    left: 20,
    zIndex: 1000,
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
    borderColor: "#f0f0f0",
  },
  locationButton: {
    position: "absolute",
    top: 120,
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
    top: 180,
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
    top: 240,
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
  // Main Card Styles - Extended to edges
  mainCard: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
  },
  searchCard: {
    backgroundColor: "white",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 22,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 1,
    borderColor: "#f0f0f0",
    borderBottomWidth: 0,
  },
  searchIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#E3F2FD",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  searchTextContainer: {
    flex: 1,
  },
  searchPlaceholder: {
    fontSize: 18,
    color: "#333",
    fontWeight: "700",
    marginBottom: 4,
  },
  searchSubtitle: {
    fontSize: 14,
    color: "#666",
    fontWeight: "400",
  },
  microphoneButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#F8F9FA",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 8,
  },
  destinationCard: {
    backgroundColor: "white",
    paddingHorizontal: 25,
    paddingTop: 32,
    paddingBottom: 75,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 1,
    borderColor: "#f0f0f0",
    borderBottomWidth: 0,
  
  },
  destinationHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  destinationTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#333",
  },
  changeButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "#F8F9FA",
    borderRadius: 8,
  },
  changeButtonText: {
    fontSize: 14,
    color: "#2196F3",
    fontWeight: "600",
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 24,
  },
  locationIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#E3F2FD",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  locationDetails: {
    flex: 1,
  },
  locationAddress: {
    fontSize: 16,
    color: "#333",
    lineHeight: 22,
    marginBottom: 12,
    fontWeight: "500",
  },
  tripInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 20,
  },
  tripInfoItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  tripInfoText: {
    fontSize: 14,
    color: "#666",
    fontWeight: "500",
  },
  requestRideButton: {
    backgroundColor: "#2196F3",
    paddingVertical: 20,
    borderRadius: 14,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  requestRideButtonText: {
    color: "white",
    fontSize: 18,
    fontWeight: "700",
  },
  // Sidebar Styles
  sidebarOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    zIndex: 2000,
  },
  sidebar: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    width: width * 0.8,
    backgroundColor: 'white',
    zIndex: 2001,
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 10,
  },
  sidebarScrollView: {
    flex: 1,
  },
  userInfoSection: {
    padding: 24,
    backgroundColor: '#f8f9fa',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  userAvatarContainer: {
    alignItems: 'center',
    marginBottom: 16,
    marginTop: 14
  },
  sidebarAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    borderColor: '#2196F3',
  },
  sidebarAvatarPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#e9ecef',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#2196F3',
  },
  userName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 16,
  },
  myProfileButton: {
    backgroundColor: '#2196F3',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    alignSelf: 'center',
  },
  myProfileText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  menuSection: {
    paddingVertical: 16,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#f5f5f5',
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  menuItemText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 16,
    fontWeight: '500',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 18,
    paddingHorizontal: 24,
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#f5f5f5',
  },
  logoutText: {
    fontSize: 16,
    color: '#FF3B30',
    marginLeft: 16,
    fontWeight: '500',
  },
});

export default HomeScreen;