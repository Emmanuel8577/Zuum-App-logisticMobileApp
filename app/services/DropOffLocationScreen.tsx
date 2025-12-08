import { NavigationProp, useNavigation } from '@react-navigation/native';
import * as Location from 'expo-location';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  ListRenderItem,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View
} from 'react-native';
import MapView, { MapPressEvent, Marker, Region } from 'react-native-maps';
import { Coordinate, ExpoLocationService, LocationSearchResult } from '../../utils/expoLocationService';

// Define the parameter types for your navigation
type RootStackParamList = {
  'home/homeScreen': { 
    selectedDropOffLocation?: {
      coordinate: Coordinate;
      address: string;
    } 
  };
};

type DropOffLocationNavigationProp = NavigationProp<RootStackParamList>;

const DropOffLocationScreen: React.FC = () => {
  const navigation = useNavigation<DropOffLocationNavigationProp>();
  const placesService = ExpoLocationService.getInstance();
  
  const [region, setRegion] = useState<Region>({
    latitude: 11.8469, // Maiduguri coordinates
    longitude: 13.1571,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
  });
  
  const [userLocation, setUserLocation] = useState<Coordinate | null>(null);
  const [locationLoaded, setLocationLoaded] = useState<boolean>(false);
  
  const [selectedLocation, setSelectedLocation] = useState<Coordinate | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<LocationSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);  
  const [selectedAddress, setSelectedAddress] = useState<string>('');
  const [isKeyboardVisible, setKeyboardVisible] = useState(false);
  const [currentLocationName, setCurrentLocationName] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [showCategories, setShowCategories] = useState<boolean>(false);

  // Get popular Maiduguri locations for quick buttons
  const popularMaiduguriLocations = placesService.getPopularMaiduguriLocations();

  // Get user's current location on mount
  useEffect(() => {
    const getCurrentLocation = async () => {
      try {
        setError('');
        const { status } = await Location.requestForegroundPermissionsAsync();
        
        if (status !== 'granted') {
          setError('Location permission denied. Please enable location services.');
          setLocationLoaded(true);
          return;
        }

        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });

        const currentLocation: Coordinate = {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        };

        setUserLocation(currentLocation);
        setRegion({
          latitude: currentLocation.latitude,
          longitude: currentLocation.longitude,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        });

        // Get address for current location
        try {
          const address = await placesService.reverseGeocode(currentLocation);
          setCurrentLocationName(address);
        } catch (addressError) {
          console.log('Could not get address for current location:', addressError);
          setCurrentLocationName('Current Location');
        }
      } catch (error) {
        console.error('Error getting location:', error);
        setError('Failed to get current location. Please try again.');
      } finally {
        setLocationLoaded(true);
      }
    };

    getCurrentLocation();
  }, []);

  useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => {
        setKeyboardVisible(true);
      }
    );
    const keyboardDidHideListener = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        setKeyboardVisible(false);
      }
    );

    return () => {
      keyboardDidShowListener.remove();
      keyboardDidHideListener.remove();
    };
  }, []);

  // Use Expo Location for location search
  useEffect(() => {
    if (searchQuery.length > 1) {
      setIsSearching(true);
      setError('');
      const timeoutId = setTimeout(async () => {
        try {
          const results = await placesService.searchPlaces(searchQuery);
          setSearchResults(results);
          
          if (results.length === 0 && searchQuery.length > 2) {
            setError('No locations found. Try a different search term or browse categories.');
          }
        } catch (error) {
          console.error('Error searching places:', error);
          setSearchResults([]);
          setError('Search failed. Please try again.');
        } finally {
          setIsSearching(false);
        }
      }, 500);
      
      return () => clearTimeout(timeoutId);
    } else {
      setSearchResults([]);
      setIsSearching(false);
      setError('');
    }
  }, [searchQuery]);

  const handleMapPress = async (event: MapPressEvent): Promise<void> => {
    const coordinate = event.nativeEvent.coordinate;
    setSelectedLocation(coordinate);
    setError('');
    
    try {
      // Use Expo Location service for reverse geocoding
      const address = await placesService.reverseGeocode(coordinate);
      setSelectedAddress(address);
    } catch (error) {
      console.error('Error reverse geocoding:', error);
      setSelectedAddress(`${coordinate.latitude.toFixed(4)}, ${coordinate.longitude.toFixed(4)}`);
    }
    
    setRegion({
      latitude: coordinate.latitude,
      longitude: coordinate.longitude,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    });
  };

  const handleSearchResultPress = (result: LocationSearchResult): void => {
    setSelectedLocation(result.coordinate);
    setSelectedAddress(result.address);
    setSearchQuery(result.name);
    setSearchResults([]);
    setError('');
    Keyboard.dismiss();
    
    setRegion({
      latitude: result.coordinate.latitude,
      longitude: result.coordinate.longitude,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    });
  };

  // Handle quick location selection
  const handleQuickLocationPress = (location: LocationSearchResult): void => {
    setSelectedLocation(location.coordinate);
    setSelectedAddress(location.address);
    setSearchQuery(location.name);
    setSearchResults([]);
    setError('');
    Keyboard.dismiss();
    
    setRegion({
      latitude: location.coordinate.latitude,
      longitude: location.coordinate.longitude,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    });
  };

  // Handle "Use Current Location" button
  const handleUseCurrentLocation = async (): Promise<void> => {
    if (!userLocation) {
      setError('Current location not available');
      return;
    }
    
    setIsSearching(true);
    setError('');
    try {
      const address = await placesService.reverseGeocode(userLocation);
      
      setSelectedLocation(userLocation);
      setSelectedAddress(address);
      setSearchQuery(currentLocationName || 'Current Location');
      setSearchResults([]);
      
      setRegion({
        latitude: userLocation.latitude,
        longitude: userLocation.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
      
      Keyboard.dismiss();
    } catch (error) {
      console.error('Error getting current location:', error);
      setError('Failed to get address for current location');
    } finally {
      setIsSearching(false);
    }
  };

  // Handle category selection
  const handleCategorySelect = async (category: string): Promise<void> => {
    setShowCategories(false);
    setIsSearching(true);
    setError('');
    
    try {
      const results = placesService.getLocationsByCategory(category);
      if (results.length > 0) {
        setSearchResults(results);
        setSearchQuery(category);
      } else {
        setError(`No ${category} locations found. Try a different category.`);
      }
    } catch (error) {
      console.error('Error getting category locations:', error);
      setError('Failed to load category locations');
    } finally {
      setIsSearching(false);
    }
  };

  const handleConfirm = (): void => {
    if (!selectedLocation) return;
    
    // Navigate back to home screen with selected drop-off location
    navigation.navigate('home/homeScreen', { 
      selectedDropOffLocation: {
        coordinate: selectedLocation,
        address: selectedAddress
      } 
    });
  };

  const renderSearchResult: ListRenderItem<LocationSearchResult> = ({ item }) => (
    <TouchableOpacity
      style={styles.searchResultItem}
      onPress={() => handleSearchResultPress(item)}
    >
      <View style={styles.searchResultIcon}>
        <Text>📍</Text>
      </View>
      <View style={styles.searchResultTextContainer}>
        <Text style={styles.searchResultName} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.searchResultAddress} numberOfLines={1}>
          {item.address}
        </Text>
      </View>
    </TouchableOpacity>
  );

  // Category options for quick filtering
  const locationCategories = [
    { id: 'university', name: '🎓 Universities', icon: '🏫' },
    { id: 'hospital', name: '🏥 Hospitals', icon: '💊' },
    { id: 'market', name: '🛒 Markets', icon: '🛍️' },
    { id: 'government', name: '🏛️ Government', icon: '📋' },
    { id: 'transport', name: '🚌 Transport', icon: '🚗' },
    { id: 'bank', name: '🏦 Banks', icon: '💰' },
    { id: 'hotel', name: '🏨 Hotels', icon: '🛏️' },
    { id: 'religious', name: '🕌 Religious', icon: '🙏' },
  ];

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Choose Drop-off Location</Text>
        <View style={styles.placeholder} />
      </View>

      {/* Error Message */}
      {error ? (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {/* Search Header */}
      <View style={styles.searchHeader}>
        <View style={styles.searchRow}>
          <View style={styles.searchInputContainer}>
            <TextInput
              style={styles.searchInput}
              placeholder="Search locations in Maiduguri..."
              placeholderTextColor="#999"
              value={searchQuery}
              onChangeText={setSearchQuery}
              returnKeyType="search"
              clearButtonMode="while-editing"
            />
            {isSearching && (
              <ActivityIndicator style={styles.searchLoader} color="#0282F8" />
            )}
          </View>
          
          <TouchableOpacity 
            style={styles.categoryButton}
            onPress={() => setShowCategories(true)}
          >
            <Text style={styles.categoryButtonText}>📂</Text>
          </TouchableOpacity>
        </View>
        
        <View style={styles.buttonRow}>
          <TouchableOpacity 
            style={styles.currentLocationButton}
            onPress={handleUseCurrentLocation}
            disabled={isSearching || !userLocation}
          >
            <Text style={styles.currentLocationText}>
              📍 Current Location
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.clearButton}
            onPress={() => {
              setSearchQuery('');
              setSearchResults([]);
              setSelectedLocation(null);
              setSelectedAddress('');
            }}
            disabled={isSearching}
          >
            <Text style={styles.clearButtonText}>Clear</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Quick Maiduguri Locations */}
      {!isKeyboardVisible && searchQuery.length === 0 && (
        <View style={styles.quickLocationsContainer}>
          <Text style={styles.quickLocationsTitle}>Popular in Maiduguri:</Text>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            style={styles.quickLocationsScroll}
          >
            {popularMaiduguriLocations.map((location) => (
              <TouchableOpacity
                key={location.id}
                style={styles.quickLocationButton}
                onPress={() => handleQuickLocationPress(location)}
                disabled={isSearching}
              >
                <Text style={styles.quickLocationText}>{location.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Search Results */}
      {searchResults.length > 0 && !isKeyboardVisible && (
        <View style={styles.searchResultsContainer}>
          <View style={styles.resultsHeader}>
            <Text style={styles.resultsTitle}>
              {searchResults.length} location{searchResults.length !== 1 ? 's' : ''} found
            </Text>
            <TouchableOpacity onPress={() => setSearchResults([])}>
              <Text style={styles.closeResultsText}>✕</Text>
            </TouchableOpacity>
          </View>
          <FlatList
            data={searchResults}
            renderItem={renderSearchResult}
            keyExtractor={(item) => item.id}
            style={styles.searchResultsList}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          />
        </View>
      )}

      {/* Map */}
      {!isKeyboardVisible && (
        <MapView
          style={styles.map}
          region={region}
          onPress={handleMapPress}
          showsUserLocation={true}
          showsMyLocationButton={true}
          showsCompass={true}
          zoomEnabled={true}
          scrollEnabled={true}
          zoomControlEnabled={true}
          rotateEnabled={true}
        >
          {selectedLocation && (
            <Marker
              coordinate={selectedLocation}
              title="Drop-off Location"
              description={selectedAddress}
              pinColor="#F44336"
            />
          )}
        </MapView>
      )}

      {/* Confirm Button */}
      <TouchableOpacity
        style={[
          styles.confirmButton,
          !selectedLocation && styles.disabledButton
        ]}
        onPress={handleConfirm}
        disabled={!selectedLocation}
      >
        <Text style={styles.buttonText}>
          {selectedLocation ? '✓ Confirm Drop-off Location' : 'Select a Location First'}
        </Text>
      </TouchableOpacity>

      {/* Selected Address Display */}
      {selectedAddress && !isKeyboardVisible && (
        <View style={styles.addressContainer}>
          <Text style={styles.addressText} numberOfLines={2}>
            📍 {selectedAddress}
          </Text>
          <TouchableOpacity 
            style={styles.refreshButton}
            onPress={() => {
              if (selectedLocation) {
                placesService.reverseGeocode(selectedLocation)
                  .then(address => setSelectedAddress(address))
                  .catch(console.error);
              }
            }}
          >
            <Text style={styles.refreshButtonText}>🔄</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Categories Modal */}
      <Modal
        visible={showCategories}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowCategories(false)}
      >
        <TouchableWithoutFeedback onPress={() => setShowCategories(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={styles.categoriesModal}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Browse by Category</Text>
                  <TouchableOpacity 
                    style={styles.closeModalButton}
                    onPress={() => setShowCategories(false)}
                  >
                    <Text style={styles.closeModalText}>✕</Text>
                  </TouchableOpacity>
                </View>
                
                <ScrollView style={styles.categoriesList}>
                  {locationCategories.map((category) => (
                    <TouchableOpacity
                      key={category.id}
                      style={styles.categoryItem}
                      onPress={() => handleCategorySelect(category.id)}
                    >
                      <Text style={styles.categoryIcon}>{category.icon}</Text>
                      <Text style={styles.categoryName}>{category.name}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
                
                <TouchableOpacity 
                  style={styles.closeModalButtonLarge}
                  onPress={() => setShowCategories(false)}
                >
                  <Text style={styles.closeModalButtonText}>Close</Text>
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* Location Loading Indicator */}
      {!locationLoaded && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#0282F8" />
          <Text style={styles.loadingText}>Loading your location...</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
    paddingBottom: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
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
    fontSize: 20,
    color: '#333',
    fontWeight: 'bold',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
  },
  placeholder: {
    width: 40,
  },
  errorContainer: {
    backgroundColor: '#FFEBEE',
    padding: 12,
    marginHorizontal: 20,
    marginTop: 10,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#F44336',
    flexDirection: 'row',
    alignItems: 'center',
  },
  errorText: {
    color: '#D32F2F',
    fontSize: 14,
    flex: 1,
  },
  searchHeader: {
    padding: 20,
    paddingBottom: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  searchInputContainer: {
    flex: 1,
    position: 'relative',
  },
  searchInput: {
    height: 50,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    paddingHorizontal: 20,
    fontSize: 16,
    backgroundColor: '#F8F8F8',
    color: '#333',
  },
  searchLoader: {
    position: 'absolute',
    right: 15,
    top: 15,
  },
  categoryButton: {
    width: 50,
    height: 50,
    marginLeft: 10,
    borderRadius: 12,
    backgroundColor: '#E3F2FD',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#0282F8',
  },
  categoryButtonText: {
    fontSize: 22,
    color: '#0282F8',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  currentLocationButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 20,
    backgroundColor: '#E3F2FD',
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#0282F8',
    marginRight: 10,
  },
  currentLocationText: {
    color: '#0282F8',
    fontSize: 14,
    fontWeight: '600',
  },
  clearButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  clearButtonText: {
    color: '#666',
    fontSize: 14,
    fontWeight: '600',
  },
  quickLocationsContainer: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#f8f9fa',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  quickLocationsTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#333',
    marginBottom: 12,
  },
  quickLocationsScroll: {
    marginHorizontal: -5,
  },
  quickLocationButton: {
    marginRight: 10,
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: 'white',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1.5,
    elevation: 2,
  },
  quickLocationText: {
    color: '#333',
    fontSize: 13,
    fontWeight: '500',
  },
  searchResultsContainer: {
    backgroundColor: '#fff',
    maxHeight: 300,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  resultsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
    backgroundColor: '#f8f9fa',
  },
  resultsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  closeResultsText: {
    fontSize: 18,
    color: '#666',
    fontWeight: 'bold',
  },
  searchResultsList: {
    paddingHorizontal: 20,
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  searchResultIcon: {
    width: 36,
    alignItems: 'center',
  },
  searchResultTextContainer: {
    flex: 1,
    marginLeft: 12,
  },
  searchResultName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 3,
  },
  searchResultAddress: {
    fontSize: 13,
    color: '#666',
    lineHeight: 18,
  },
  map: {
    flex: 1,
  },
  confirmButton: {
    position: 'absolute',
    bottom: 30,
    left: 20,
    right: 20,
    backgroundColor: '#0282F8',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
  },
  disabledButton: {
    backgroundColor: '#ccc',
    shadowOpacity: 0.1,
  },
  buttonText: {
    color: 'white',
    fontWeight: '700',
    fontSize: 16,
  },
  addressContainer: {
    position: 'absolute',
    bottom: 100,
    left: 20,
    right: 20,
    backgroundColor: 'white',
    padding: 14,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  addressText: {
    fontSize: 14,
    color: '#333',
    flex: 1,
    fontWeight: '500',
  },
  refreshButton: {
    marginLeft: 10,
    padding: 6,
    backgroundColor: '#F5F5F5',
    borderRadius: 20,
  },
  refreshButtonText: {
    fontSize: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  categoriesModal: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
  },
  closeModalButton: {
    padding: 8,
  },
  closeModalText: {
    fontSize: 20,
    color: '#666',
    fontWeight: 'bold',
  },
  categoriesList: {
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  categoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  categoryIcon: {
    fontSize: 24,
    marginRight: 15,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  closeModalButtonLarge: {
    margin: 20,
    padding: 16,
    backgroundColor: '#0282F8',
    borderRadius: 12,
    alignItems: 'center',
  },
  closeModalButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
});

export default DropOffLocationScreen;