import Constants from 'expo-constants';

// Get the Google API key from environment variables
const GOOGLE_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || Constants.expoConfig?.extra?.googleMapsApiKey;

export interface PlaceAutocompleteResult {
  place_id: string;
  description: string;
  structured_formatting: {
    main_text: string;
    secondary_text: string;
  };
  geometry?: {
    location: {
      lat: number;
      lng: number;
    };
  };
}

export interface Coordinate {
  latitude: number;
  longitude: number;
}

export interface LocationSearchResult {
  id: string;
  name: string;
  address: string;
  coordinate: Coordinate;
}

export class GooglePlacesService {
  private static instance: GooglePlacesService;
  private apiKey: string;

  private constructor() {
    this.apiKey = GOOGLE_API_KEY || '';
    if (!this.apiKey) {
      console.warn('Google API key not found. Please set EXPO_PUBLIC_GOOGLE_MAPS_API_KEY in your environment variables.');
    }
  }

  public static getInstance(): GooglePlacesService {
    if (!GooglePlacesService.instance) {
      GooglePlacesService.instance = new GooglePlacesService();
    }
    return GooglePlacesService.instance;
  }

  /**
   * Search for places using Google Places Autocomplete API
   */
  public async searchPlaces(query: string, location?: Coordinate): Promise<LocationSearchResult[]> {
    if (!this.apiKey) {
      console.warn('Google API key not available, falling back to mock data');
      return this.getMockResults(query);
    }

    if (!query.trim() || query.length < 2) {
      return [];
    }

    try {
      let url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(query)}&key=${this.apiKey}`;
      
      // Add location bias if provided (prioritize results near user location)
      if (location) {
        url += `&location=${location.latitude},${location.longitude}&radius=25000&strictbounds=false`;
        url += `&components=country:NG`; // Bias towards Nigeria
      } else {
        // Default to Nigeria if no location provided
        url += `&components=country:NG`;
      }

      const response = await fetch(url);
      const data = await response.json();

      if (data.status !== 'OK') {
        console.error('Google Places API error:', data.status, data.error_message);
        return this.getMockResults(query);
      }

      // Get detailed information for each place
      const detailedResults = await Promise.all(
        data.predictions.slice(0, 5).map(async (prediction: PlaceAutocompleteResult) => {
          const details = await this.getPlaceDetails(prediction.place_id);
          return {
            id: prediction.place_id,
            name: prediction.structured_formatting.main_text,
            address: prediction.description,
            coordinate: details || { latitude: 0, longitude: 0 }
          };
        })
      );

      return detailedResults.filter(result => result.coordinate.latitude !== 0);
    } catch (error) {
      console.error('Error fetching places:', error);
      return this.getMockResults(query);
    }
  }

  /**
   * Get detailed information about a place including coordinates
   */
  private async getPlaceDetails(placeId: string): Promise<Coordinate | null> {
    if (!this.apiKey) {
      return null;
    }

    try {
      const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=geometry&key=${this.apiKey}`;
      const response = await fetch(url);
      const data = await response.json();

      if (data.status === 'OK' && data.result?.geometry?.location) {
        return {
          latitude: data.result.geometry.location.lat,
          longitude: data.result.geometry.location.lng
        };
      }
    } catch (error) {
      console.error('Error fetching place details:', error);
    }

    return null;
  }

  /**
   * Fallback mock results when Google API is not available
   */
  private getMockResults(query: string): LocationSearchResult[] {
    const mockLocations = [
      // Popular locations in major Nigerian cities
      {
        id: '1',
        name: 'Lagos Island',
        address: 'Lagos Island, Lagos, Nigeria',
        coordinate: { latitude: 6.4474, longitude: 3.3903 }
      },
      {
        id: '2',
        name: 'Victoria Island',
        address: 'Victoria Island, Lagos, Nigeria',
        coordinate: { latitude: 6.4281, longitude: 3.4219 }
      },
      {
        id: '3',
        name: 'Ikeja City Mall',
        address: 'Ikeja City Mall, Lagos, Nigeria',
        coordinate: { latitude: 6.6018, longitude: 3.3515 }
      },
      {
        id: '4',
        name: 'University of Lagos',
        address: 'University of Lagos, Akoka, Lagos, Nigeria',
        coordinate: { latitude: 6.5158, longitude: 3.3890 }
      },
      {
        id: '5',
        name: 'Nnamdi Azikiwe Airport',
        address: 'Nnamdi Azikiwe International Airport, Abuja, Nigeria',
        coordinate: { latitude: 9.0067, longitude: 7.2632 }
      },
      {
        id: '6',
        name: 'Central Business District',
        address: 'Central Business District, Abuja, Nigeria',
        coordinate: { latitude: 9.0579, longitude: 7.4951 }
      },
      {
        id: '7',
        name: 'University of Abuja',
        address: 'University of Abuja, Gwagwalada, Nigeria',
        coordinate: { latitude: 8.9907, longitude: 7.1475 }
      },
      {
        id: '8',
        name: 'Port Harcourt Mall',
        address: 'Port Harcourt Mall, Rivers State, Nigeria',
        coordinate: { latitude: 4.7719, longitude: 7.0134 }
      },
      // Maiduguri locations
      {
        id: '9',
        name: 'University of Maiduguri',
        address: 'University of Maiduguri, Maiduguri, Nigeria',
        coordinate: { latitude: 11.8566, longitude: 13.1986 }
      },
      {
        id: '10',
        name: 'Maiduguri International Airport',
        address: 'Maiduguri International Airport, Maiduguri, Nigeria',
        coordinate: { latitude: 11.8553, longitude: 13.0802 }
      },
      {
        id: '11',
        name: 'Monday Market',
        address: 'Monday Market, Maiduguri, Nigeria',
        coordinate: { latitude: 11.8438, longitude: 13.1567 }
      },
      {
        id: '12',
        name: 'Shehu\'s Palace',
        address: 'Shehu\'s Palace, Maiduguri, Nigeria',
        coordinate: { latitude: 11.8464, longitude: 13.1512 }
      }
    ];

    return mockLocations.filter(location => 
      location.name.toLowerCase().includes(query.toLowerCase()) ||
      location.address.toLowerCase().includes(query.toLowerCase())
    ).slice(0, 5); // Limit to 5 results
  }

  /**
   * Reverse geocode coordinates to get address
   */
  public async reverseGeocode(coordinate: Coordinate): Promise<string> {
    if (!this.apiKey) {
      return `${coordinate.latitude.toFixed(4)}, ${coordinate.longitude.toFixed(4)}`;
    }

    try {
      const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${coordinate.latitude},${coordinate.longitude}&key=${this.apiKey}`;
      const response = await fetch(url);
      const data = await response.json();

      if (data.status === 'OK' && data.results.length > 0) {
        return data.results[0].formatted_address;
      }
    } catch (error) {
      console.error('Error reverse geocoding:', error);
    }

    return `${coordinate.latitude.toFixed(4)}, ${coordinate.longitude.toFixed(4)}`;
  }
}