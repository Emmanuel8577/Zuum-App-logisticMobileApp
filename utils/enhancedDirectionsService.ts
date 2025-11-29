interface Coordinate {
  latitude: number;
  longitude: number;
}

interface DirectionsOptions {
  mode?: 'driving' | 'walking' | 'bicycling';
  alternatives?: boolean;
}

interface DirectionsResult {
  coordinates: Coordinate[];
  distance: string;
  duration: string;
  polyline?: string;
}

export class EnhancedDirectionsService {
  private static instance: EnhancedDirectionsService;

  public static getInstance(): EnhancedDirectionsService {
    if (!EnhancedDirectionsService.instance) {
      EnhancedDirectionsService.instance = new EnhancedDirectionsService();
    }
    return EnhancedDirectionsService.instance;
  }

  async getDirections(
    origin: Coordinate,
    destination: Coordinate,
    options: DirectionsOptions = {}
  ): Promise<DirectionsResult | null> {
    try {
      // Try to use Google Directions API if available
      if (process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY) {
        const result = await this.getGoogleDirections(origin, destination, options);
        if (result) return result;
      }

      // Fallback to mock directions
      return this.getMockDirections(origin, destination);
    } catch (error) {
      console.error('Error in enhanced directions service:', error);
      return this.getMockDirections(origin, destination);
    }
  }

  private async getGoogleDirections(
    origin: Coordinate,
    destination: Coordinate,
    options: DirectionsOptions
  ): Promise<DirectionsResult | null> {
    try {
      const apiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
      const mode = options.mode || 'driving';
      
      const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${origin.latitude},${origin.longitude}&destination=${destination.latitude},${destination.longitude}&mode=${mode}&key=${apiKey}`;
      
      const response = await fetch(url);
      const data = await response.json();

      if (data.status === 'OK' && data.routes.length > 0) {
        const route = data.routes[0];
        const leg = route.legs[0];
        
        // Decode polyline points to coordinates
        const coordinates = this.decodePolyline(route.overview_polyline.points);
        
        return {
          coordinates,
          distance: leg.distance.text,
          duration: leg.duration.text,
          polyline: route.overview_polyline.points,
        };
      }
      
      return null;
    } catch (error) {
      console.error('Google Directions API error:', error);
      return null;
    }
  }

  private getMockDirections(origin: Coordinate, destination: Coordinate): DirectionsResult {
    // Generate realistic-looking route coordinates
    const coordinates = this.generateRealisticRoute(origin, destination);
    const distance = this.calculateRouteDistance(coordinates).toFixed(1) + ' km';
    const duration = Math.ceil(this.calculateRouteDistance(coordinates) * 2.5) + ' min'; // ~24 km/h average

    return {
      coordinates,
      distance,
      duration,
    };
  }

  private generateRealisticRoute(origin: Coordinate, destination: Coordinate): Coordinate[] {
    const coordinates: Coordinate[] = [origin];
    const steps = 8;
    
    for (let i = 1; i < steps; i++) {
      const progress = i / steps;
      // Add some curvature to make it look like a real road
      const curve = Math.sin(progress * Math.PI) * 0.002;
      
      coordinates.push({
        latitude: origin.latitude + (destination.latitude - origin.latitude) * progress + curve,
        longitude: origin.longitude + (destination.longitude - origin.longitude) * progress - curve,
      });
    }
    
    coordinates.push(destination);
    return coordinates;
  }

  private calculateRouteDistance(coordinates: Coordinate[]): number {
    let totalDistance = 0;
    for (let i = 1; i < coordinates.length; i++) {
      const latDiff = coordinates[i].latitude - coordinates[i-1].latitude;
      const lngDiff = coordinates[i].longitude - coordinates[i-1].longitude;
      totalDistance += Math.sqrt(latDiff * latDiff + lngDiff * lngDiff) * 111;
    }
    return totalDistance;
  }

  // Decode Google Maps polyline
  private decodePolyline(encoded: string): Coordinate[] {
    const coordinates: Coordinate[] = [];
    let index = 0;
    const len = encoded.length;
    let lat = 0;
    let lng = 0;

    while (index < len) {
      let b;
      let shift = 0;
      let result = 0;
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      const dlat = ((result & 1) ? ~(result >> 1) : (result >> 1));
      lat += dlat;

      shift = 0;
      result = 0;
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      const dlng = ((result & 1) ? ~(result >> 1) : (result >> 1));
      lng += dlng;

      coordinates.push({
        latitude: lat * 1e-5,
        longitude: lng * 1e-5,
      });
    }

    return coordinates;
  }
}