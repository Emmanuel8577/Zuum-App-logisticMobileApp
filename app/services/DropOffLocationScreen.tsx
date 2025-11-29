import { NavigationProp, useNavigation } from '@react-navigation/native';
import * as Location from 'expo-location';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Keyboard,
    ListRenderItem,
    Platform,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import MapView, { MapPressEvent, Marker, Region } from 'react-native-maps';
import { Coordinate, GooglePlacesService, LocationSearchResult } from '../../utils/googlePlacesService';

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
  const placesService = GooglePlacesService.getInstance();
  
  const [region, setRegion] = useState<Region>({
    latitude: 11.8469,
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

  // Get user's current location on mount
  useEffect(() => {
    const getCurrentLocation = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        
        if (status !== 'granted') {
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
      } catch (error) {
        console.error('Error getting location:', error);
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

  // Use Google Places API for location search with user location bias
  useEffect(() => {
    if (searchQuery.length > 1) {
      setIsSearching(true);
      const timeoutId = setTimeout(async () => {
        try {
          // Use user location for bias if available, otherwise use current region
          const searchLocation = userLocation || {
            latitude: region.latitude,
            longitude: region.longitude,
          };
          const results = await placesService.searchPlaces(searchQuery, searchLocation);
          setSearchResults(results);
        } catch (error) {
          console.error('Error searching places:', error);
          setSearchResults([]);
        } finally {
          setIsSearching(false);
        }
      }, 500);
      
      return () => clearTimeout(timeoutId);
    } else {
      setSearchResults([]);
      setIsSearching(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, userLocation, region]);

  const handleMapPress = async (event: MapPressEvent): Promise<void> => {
    const coordinate = event.nativeEvent.coordinate;
    setSelectedLocation(coordinate);
    
    try {
      // Use Google Places service for reverse geocoding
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
    setSearchQuery(result.address);
    setSearchResults([]);
    Keyboard.dismiss();
    
    setRegion({
      latitude: result.coordinate.latitude,
      longitude: result.coordinate.longitude,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    });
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

      {/* Search Header */}
      <View style={styles.searchHeader}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search for drop-off location..."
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

      {/* Search Results */}
      {searchResults.length > 0 && !isKeyboardVisible && (
        <View style={styles.searchResultsContainer}>
          <FlatList
            data={searchResults}
            renderItem={renderSearchResult}
            keyExtractor={(item) => item.id}
            style={styles.searchResultsList}
            showsVerticalScrollIndicator={false}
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
          {selectedLocation ? 'Confirm Drop-off Location' : 'Select a Location First'}
        </Text>
      </TouchableOpacity>

      {/* Selected Address Display */}
      {selectedAddress && !isKeyboardVisible && (
        <View style={styles.addressContainer}>
          <Text style={styles.addressText} numberOfLines={2}>
            📍 {selectedAddress}
          </Text>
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
    fontSize: 20,
    color: '#333',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  placeholder: {
    width: 40,
  },
  searchHeader: {
    padding: 20,
    backgroundColor: '#fff',
  },
  searchInput: {
    height: 50,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 25,
    paddingHorizontal: 20,
    fontSize: 16,
    backgroundColor: '#F8F8F8',
  },
  searchLoader: {
    position: 'absolute',
    right: 35,
    top: 35,
  },
  searchResultsContainer: {
    backgroundColor: '#fff',
    maxHeight: 200,
  },
  searchResultsList: {
    paddingHorizontal: 20,
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  searchResultIcon: {
    width: 30,
    alignItems: 'center',
  },
  searchResultTextContainer: {
    flex: 1,
    marginLeft: 10,
  },
  searchResultName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  searchResultAddress: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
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
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  disabledButton: {
    backgroundColor: '#ccc',
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  addressContainer: {
    position: 'absolute',
    bottom: 100,
    left: 20,
    right: 20,
    backgroundColor: 'white',
    padding: 12,
    borderRadius: 8,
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
    textAlign: 'center',
  },
});

export default DropOffLocationScreen;