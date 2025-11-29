interface Coordinate {
  latitude: number;
  longitude: number;
}

interface DirectionsResult {
  coordinates: Coordinate[];
  distance: string;
  duration: string;
}

export const getDirections = async (
  origin: Coordinate,
  destination: Coordinate
): Promise<DirectionsResult | null> => {
  try {
    // Mock implementation - in production, use Google Directions API
    // For now, return a straight line with some intermediate points
    const coordinates = generateRouteCoordinates(origin, destination);
    
    return {
      coordinates,
      distance: calculateDistance(origin, destination).toFixed(1) + ' km',
      duration: calculateDuration(origin, destination) + ' min',
    };
  } catch (error) {
    console.error('Error getting directions:', error);
    return null;
  }
};

// Generate mock route coordinates
const generateRouteCoordinates = (origin: Coordinate, destination: Coordinate): Coordinate[] => {
  const coordinates: Coordinate[] = [origin];
  
  // Add some intermediate points to make it look like a real route
  const steps = 5;
  for (let i = 1; i < steps; i++) {
    const progress = i / steps;
    coordinates.push({
      latitude: origin.latitude + (destination.latitude - origin.latitude) * progress + (Math.random() * 0.001 - 0.0005),
      longitude: origin.longitude + (destination.longitude - origin.longitude) * progress + (Math.random() * 0.001 - 0.0005),
    });
  }
  
  coordinates.push(destination);
  return coordinates;
};

// Calculate straight-line distance (simplified)
const calculateDistance = (origin: Coordinate, destination: Coordinate): number => {
  const latDiff = destination.latitude - origin.latitude;
  const lngDiff = destination.longitude - origin.longitude;
  return Math.sqrt(latDiff * latDiff + lngDiff * lngDiff) * 111; // Rough km conversion
};

// Calculate estimated duration
const calculateDuration = (origin: Coordinate, destination: Coordinate): string => {
  const distance = calculateDistance(origin, destination);
  const averageSpeed = 30; // km/h
  const durationHours = distance / averageSpeed;
  const durationMinutes = Math.ceil(durationHours * 60);
  return Math.max(2, durationMinutes).toString(); // Minimum 2 minutes
};