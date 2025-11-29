import { NavigationProp, useNavigation } from '@react-navigation/native';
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
    View,
} from 'react-native';
import MapView, { MapPressEvent, Marker, Region } from 'react-native-maps';
import { Coordinate, GooglePlacesService, LocationSearchResult } from '../../utils/googlePlacesService';

// Define the parameter types for your navigation
type RootStackParamList = {
  Auth: { 
    selectedLocation: {
      coordinate: Coordinate;
      address: string;
    } 
  };
  Home: undefined;
};

type ManualLocationNavigationProp = NavigationProp<RootStackParamList>;

const ManualLocationScreen: React.FC = () => {
  const navigation = useNavigation<ManualLocationNavigationProp>();
  const placesService = GooglePlacesService.getInstance();
  
  const [region, setRegion] = useState<Region>({
    latitude: 11.8469,
    longitude: 13.1571,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
  });
  
  const [selectedLocation, setSelectedLocation] = useState<Coordinate | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<LocationSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [selectedAddress, setSelectedAddress] = useState<string>('');
  const [isKeyboardVisible, setKeyboardVisible] = useState(false);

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

  useEffect(() => {
    if (searchQuery.length < 3) {
      setSearchResults([]);
      return;
    }

    const timeoutId = setTimeout(async () => {
      try {
        setIsSearching(true);
        const results = await placesService.searchPlaces(searchQuery, region);
        setSearchResults(results);
      } catch (error) {
        console.error('Error searching places:', error);
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 500);

    return () => clearTimeout(timeoutId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, region]);

  const handleMapPress = async (e: MapPressEvent): Promise<void> => {
    const newCoordinate: Coordinate = e.nativeEvent.coordinate;
    setSelectedLocation(newCoordinate);
    
    setRegion(prevRegion => ({
      ...prevRegion,
      latitude: newCoordinate.latitude,
      longitude: newCoordinate.longitude,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    }));

    try {
      // Use Google Places service for reverse geocoding
      const address = await placesService.reverseGeocode(newCoordinate);
      setSelectedAddress(address);
      setSearchQuery(address);
    } catch (error) {
      console.error('Reverse geocoding error:', error);
      setSelectedAddress('Selected location');
    }
    
    setSearchResults([]);
    setSearchQuery('');
    Keyboard.dismiss();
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
    
    // Navigate to Auth with parameters
    navigation.navigate('Auth', { 
      selectedLocation: {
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
      {/* Search Header */}
      <View style={styles.searchHeader}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search for a location..."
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
      {searchResults.length > 0 && (
        <View style={styles.searchResultsContainer}>
          <FlatList<LocationSearchResult>
            data={searchResults}
            renderItem={renderSearchResult}
            keyExtractor={(item: LocationSearchResult) => item.id}
            style={styles.searchResultsList}
            keyboardShouldPersistTaps="always"
          />
        </View>
      )}

      {/* Map View - Only show when not searching or keyboard is not visible */}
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
              title="Selected Location"
              description={selectedAddress}
              pinColor="#0282F8"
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
          {selectedLocation ? 'Confirm Location & Sign In' : 'Select a Location First'}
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
  searchHeader: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 30,
    left: 15,
    right: 15,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 10,
    paddingHorizontal: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333',
  },
  searchLoader: {
    marginLeft: 10,
  },
  searchResultsContainer: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 110 : 90,
    left: 15,
    right: 15,
    zIndex: 10,
    maxHeight: 300,
    backgroundColor: 'white',
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  searchResultsList: {
    borderRadius: 10,
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  searchResultIcon: {
    marginRight: 12,
  },
  searchResultTextContainer: {
    flex: 1,
  },
  searchResultName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  searchResultAddress: {
    fontSize: 14,
    color: '#666',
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

export default ManualLocationScreen;