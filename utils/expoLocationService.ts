// utils/expoLocationService.ts
import * as Location from 'expo-location';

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

export class ExpoLocationService {
  private static instance: ExpoLocationService;
  private maiduguriLocations: LocationSearchResult[] = [];

  static getInstance(): ExpoLocationService {
    if (!ExpoLocationService.instance) {
      ExpoLocationService.instance = new ExpoLocationService();
      ExpoLocationService.instance.initializeMaiduguriLocations();
    }
    return ExpoLocationService.instance;
  }

  private initializeMaiduguriLocations(): void {
    this.maiduguriLocations = [
      // Universities & Educational (1-10)
      {
        id: 'location-1',
        name: 'University of Maiduguri',
        address: 'University Road, Maiduguri, Borno State',
        coordinate: { latitude: 11.8469, longitude: 13.1571 }
      },
      {
        id: 'location-2',
        name: 'University of Maiduguri Teaching Hospital (UMTH)',
        address: 'UMTH, Maiduguri, Borno State',
        coordinate: { latitude: 11.8490, longitude: 13.1600 }
      },
      {
        id: 'location-3',
        name: 'Borno State University',
        address: 'Borno State University, Maiduguri',
        coordinate: { latitude: 11.8550, longitude: 13.1650 }
      },
      {
        id: 'location-4',
        name: 'Ramat Polytechnic',
        address: 'Ramat Polytechnic, Maiduguri',
        coordinate: { latitude: 11.8370, longitude: 13.1430 }
      },
      {
        id: 'location-5',
        name: 'El-Kanemi College',
        address: 'El-Kanemi College of Islamic Theology, Maiduguri',
        coordinate: { latitude: 11.8520, longitude: 13.1470 }
      },
      {
        id: 'location-6',
        name: 'Federal College of Education',
        address: 'Federal College of Education, Maiduguri',
        coordinate: { latitude: 11.8400, longitude: 13.1550 }
      },
      {
        id: 'location-7',
        name: 'College of Nursing Maiduguri',
        address: 'College of Nursing and Midwifery, Maiduguri',
        coordinate: { latitude: 11.8385, longitude: 13.1580 }
      },
      {
        id: 'location-8',
        name: 'Shehu Sanda Kyarimi Polytechnic',
        address: 'Shehu Sanda Kyarimi Polytechnic, Maiduguri',
        coordinate: { latitude: 11.8570, longitude: 13.1680 }
      },
      {
        id: 'location-9',
        name: 'Borno State College',
        address: 'Borno State College of Basic Studies, Maiduguri',
        coordinate: { latitude: 11.8505, longitude: 13.1620 }
      },
      {
        id: 'location-10',
        name: 'Maiduguri Capital School',
        address: 'Capital School, Maiduguri',
        coordinate: { latitude: 11.8355, longitude: 13.1495 }
      },

      // Hospitals & Healthcare (11-20)
      {
        id: 'location-11',
        name: 'Maiduguri Specialist Hospital',
        address: 'Specialist Hospital, Maiduguri',
        coordinate: { latitude: 11.8380, longitude: 13.1500 }
      },
      {
        id: 'location-12',
        name: 'Borno State Hospital',
        address: 'Borno State Hospital, Maiduguri',
        coordinate: { latitude: 11.8360, longitude: 13.1480 }
      },
      {
        id: 'location-13',
        name: 'Nima Medical Center',
        address: 'Nima Medical Center, Maiduguri',
        coordinate: { latitude: 11.8430, longitude: 13.1420 }
      },
      {
        id: 'location-14',
        name: 'MSF Hospital',
        address: 'Doctors Without Borders Hospital, Maiduguri',
        coordinate: { latitude: 11.8500, longitude: 13.1450 }
      },
      {
        id: 'location-15',
        name: 'State Specialist Hospital',
        address: 'State Specialist Hospital, Maiduguri',
        coordinate: { latitude: 11.8415, longitude: 13.1530 }
      },
      {
        id: 'location-16',
        name: 'Primary Healthcare Center',
        address: 'Primary Healthcare Center, Maiduguri',
        coordinate: { latitude: 11.8455, longitude: 13.1475 }
      },
      {
        id: 'location-17',
        name: 'Maternal Health Center',
        address: 'Maternal and Child Health Center, Maiduguri',
        coordinate: { latitude: 11.8395, longitude: 13.1525 }
      },
      {
        id: 'location-18',
        name: 'Eye Care Hospital',
        address: 'Eye Care Hospital, Maiduguri',
        coordinate: { latitude: 11.8375, longitude: 13.1445 }
      },
      {
        id: 'location-19',
        name: 'Dental Clinic',
        address: 'Dental Clinic, Maiduguri',
        coordinate: { latitude: 11.8425, longitude: 13.1465 }
      },
      {
        id: 'location-20',
        name: 'Private Medical Center',
        address: 'Private Medical Center, Maiduguri',
        coordinate: { latitude: 11.8445, longitude: 13.1435 }
      },

      // Government & Public Services (21-30)
      {
        id: 'location-21',
        name: 'Maiduguri Central Post Office',
        address: 'Central Post Office, Maiduguri',
        coordinate: { latitude: 11.8350, longitude: 13.1450 }
      },
      {
        id: 'location-22',
        name: 'Borno State Secretariat',
        address: 'State Secretariat Complex, Maiduguri',
        coordinate: { latitude: 11.8385, longitude: 13.1525 }
      },
      {
        id: 'location-23',
        name: 'Nigeria Customs Service',
        address: 'Customs Office, Maiduguri',
        coordinate: { latitude: 11.8340, longitude: 13.1470 }
      },
      {
        id: 'location-24',
        name: 'Nigeria Immigration',
        address: 'Immigration Office, Maiduguri',
        coordinate: { latitude: 11.8365, longitude: 13.1495 }
      },
      {
        id: 'location-25',
        name: 'Federal Inland Revenue',
        address: 'FIRS Office, Maiduguri',
        coordinate: { latitude: 11.8378, longitude: 13.1518 }
      },
      {
        id: 'location-26',
        name: 'NIMC Office',
        address: 'National Identity Management Commission, Maiduguri',
        coordinate: { latitude: 11.8390, longitude: 13.1540 }
      },
      {
        id: 'location-27',
        name: 'Borno State Judiciary',
        address: 'Judiciary Complex, Maiduguri',
        coordinate: { latitude: 11.8405, longitude: 13.1505 }
      },
      {
        id: 'location-28',
        name: 'Maiduguri City Council',
        address: 'City Council Office, Maiduguri',
        coordinate: { latitude: 11.8362, longitude: 13.1462 }
      },
      {
        id: 'location-29',
        name: 'Ministry of Education',
        address: 'Borno State Ministry of Education, Maiduguri',
        coordinate: { latitude: 11.8392, longitude: 13.1532 }
      },
      {
        id: 'location-30',
        name: 'Ministry of Health',
        address: 'Borno State Ministry of Health, Maiduguri',
        coordinate: { latitude: 11.8388, longitude: 13.1528 }
      },

      // Transportation & Markets (31-40)
      {
        id: 'location-31',
        name: 'Maiduguri International Airport',
        address: 'Maiduguri Airport, Borno State',
        coordinate: { latitude: 11.8553, longitude: 13.0811 }
      },
      {
        id: 'location-32',
        name: 'Maiduguri Railway Station',
        address: 'Railway Station, Maiduguri',
        coordinate: { latitude: 11.8420, longitude: 13.1480 }
      },
      {
        id: 'location-33',
        name: 'Maiduguri Central Motor Park',
        address: 'Main Bus Park, Maiduguri',
        coordinate: { latitude: 11.8410, longitude: 13.1380 }
      },
      {
        id: 'location-34',
        name: 'Maiduguri New Motor Park',
        address: 'New Motor Park, Maiduguri',
        coordinate: { latitude: 11.8480, longitude: 13.1350 }
      },
      {
        id: 'location-35',
        name: 'Maiduguri Monday Market',
        address: 'Monday Market, Maiduguri',
        coordinate: { latitude: 11.8450, longitude: 13.1400 }
      },
      {
        id: 'location-36',
        name: 'Maiduguri Tuesday Market',
        address: 'Tuesday Market, Maiduguri',
        coordinate: { latitude: 11.8470, longitude: 13.1370 }
      },
      {
        id: 'location-37',
        name: 'Bulumkutu Market',
        address: 'Bulumkutu Market, Maiduguri',
        coordinate: { latitude: 11.8600, longitude: 13.1700 }
      },
      {
        id: 'location-38',
        name: 'Maimalari Market',
        address: 'Maimalari Market, Maiduguri',
        coordinate: { latitude: 11.8550, longitude: 13.1750 }
      },
      {
        id: 'location-39',
        name: 'Jiddari Polo Market',
        address: 'Jiddari Polo Market, Maiduguri',
        coordinate: { latitude: 11.8650, longitude: 13.1800 }
      },
      {
        id: 'location-40',
        name: 'Customs Market',
        address: 'Customs Market, Maiduguri',
        coordinate: { latitude: 11.8345, longitude: 13.1445 }
      },

      // Banks & Financial (41-50)
      {
        id: 'location-41',
        name: 'UBA Main Branch',
        address: 'United Bank for Africa, Maiduguri',
        coordinate: { latitude: 11.8355, longitude: 13.1445 }
      },
      {
        id: 'location-42',
        name: 'First Bank Nigeria',
        address: 'First Bank Main Branch, Maiduguri',
        coordinate: { latitude: 11.8368, longitude: 13.1458 }
      },
      {
        id: 'location-43',
        name: 'GTBank Maiduguri',
        address: 'Guaranty Trust Bank, Maiduguri',
        coordinate: { latitude: 11.8348, longitude: 13.1438 }
      },
      {
        id: 'location-44',
        name: 'Access Bank',
        address: 'Access Bank Main Branch, Maiduguri',
        coordinate: { latitude: 11.8378, longitude: 13.1478 }
      },
      {
        id: 'location-45',
        name: 'Central Bank of Nigeria',
        address: 'CBN Maiduguri Branch',
        coordinate: { latitude: 11.8395, longitude: 13.1495 }
      },
      {
        id: 'location-46',
        name: 'Zenith Bank',
        address: 'Zenith Bank, Maiduguri',
        coordinate: { latitude: 11.8362, longitude: 13.1462 }
      },
      {
        id: 'location-47',
        name: 'Union Bank',
        address: 'Union Bank, Maiduguri',
        coordinate: { latitude: 11.8358, longitude: 13.1458 }
      },
      {
        id: 'location-48',
        name: 'Fidelity Bank',
        address: 'Fidelity Bank, Maiduguri',
        coordinate: { latitude: 11.8372, longitude: 13.1482 }
      },
      {
        id: 'location-49',
        name: 'Stanbic IBTC Bank',
        address: 'Stanbic Bank, Maiduguri',
        coordinate: { latitude: 11.8382, longitude: 13.1492 }
      },
      {
        id: 'location-50',
        name: 'Keystone Bank',
        address: 'Keystone Bank, Maiduguri',
        coordinate: { latitude: 11.8365, longitude: 13.1475 }
      },

      // Hotels & Accommodation (51-60)
      {
        id: 'location-51',
        name: 'Kanem Suites Hotel',
        address: 'Kanem Suites, Maiduguri',
        coordinate: { latitude: 11.8390, longitude: 13.1440 }
      },
      {
        id: 'location-52',
        name: 'Borno Hotel',
        address: 'Borno Hotel, Maiduguri',
        coordinate: { latitude: 11.8375, longitude: 13.1460 }
      },
      {
        id: 'location-53',
        name: 'Lake Chad Hotel',
        address: 'Lake Chad Hotel, Maiduguri',
        coordinate: { latitude: 11.8425, longitude: 13.1435 }
      },
      {
        id: 'location-54',
        name: 'Damasak Luxury Hotel',
        address: 'Damasak Hotel, Maiduguri',
        coordinate: { latitude: 11.8460, longitude: 13.1420 }
      },
      {
        id: 'location-55',
        name: 'Maiduguri International Hotel',
        address: 'International Hotel, Maiduguri',
        coordinate: { latitude: 11.8410, longitude: 13.1450 }
      },
      {
        id: 'location-56',
        name: 'Royal Tropicana Hotel',
        address: 'Royal Tropicana Hotel, Maiduguri',
        coordinate: { latitude: 11.8430, longitude: 13.1440 }
      },
      {
        id: 'location-57',
        name: 'Desert View Hotel',
        address: 'Desert View Hotel, Maiduguri',
        coordinate: { latitude: 11.8400, longitude: 13.1470 }
      },
      {
        id: 'location-58',
        name: 'Sahelian Suites',
        address: 'Sahelian Suites, Maiduguri',
        coordinate: { latitude: 11.8440, longitude: 13.1460 }
      },
      {
        id: 'location-59',
        name: 'Gomboru Hotel',
        address: 'Gomboru Hotel, Maiduguri',
        coordinate: { latitude: 11.8470, longitude: 13.1480 }
      },
      {
        id: 'location-60',
        name: 'Guest Inn Maiduguri',
        address: 'Guest Inn, Maiduguri',
        coordinate: { latitude: 11.8380, longitude: 13.1430 }
      },

      // Religious & Cultural (61-70)
      {
        id: 'location-61',
        name: 'Shehu of Borno Palace',
        address: "Shehu's Palace, Maiduguri",
        coordinate: { latitude: 11.8500, longitude: 13.1520 }
      },
      {
        id: 'location-62',
        name: 'Maiduguri Central Mosque',
        address: 'Central Mosque, Maiduguri',
        coordinate: { latitude: 11.8475, longitude: 13.1495 }
      },
      {
        id: 'location-63',
        name: 'St. Patrick Cathedral',
        address: 'St. Patrick Catholic Cathedral, Maiduguri',
        coordinate: { latitude: 11.8440, longitude: 13.1510 }
      },
      {
        id: 'location-64',
        name: 'Gomboru Mosque',
        address: 'Gomboru Central Mosque, Maiduguri',
        coordinate: { latitude: 11.8525, longitude: 13.1540 }
      },
      {
        id: 'location-65',
        name: 'ECWA Church',
        address: 'ECWA Church, Maiduguri',
        coordinate: { latitude: 11.8435, longitude: 13.1495 }
      },
      {
        id: 'location-66',
        name: 'Baptist Church',
        address: 'First Baptist Church, Maiduguri',
        coordinate: { latitude: 11.8415, longitude: 13.1505 }
      },
      {
        id: 'location-67',
        name: 'NASFAT Mosque',
        address: 'Nasrul-Lahi-L-Fatih Society, Maiduguri',
        coordinate: { latitude: 11.8465, longitude: 13.1475 }
      },
      {
        id: 'location-68',
        name: 'Islamic Center',
        address: 'Islamic Center, Maiduguri',
        coordinate: { latitude: 11.8495, longitude: 13.1535 }
      },
      {
        id: 'location-69',
        name: 'St. Mulumba Church',
        address: 'St. Mulumba Catholic Church, Maiduguri',
        coordinate: { latitude: 11.8420, longitude: 13.1520 }
      },
      {
        id: 'location-70',
        name: 'Dawaki Mosque',
        address: 'Dawaki Jumu\'at Mosque, Maiduguri',
        coordinate: { latitude: 11.8455, longitude: 13.1485 }
      },

      // Security & Military (71-80)
      {
        id: 'location-71',
        name: 'Maimalari Barracks',
        address: 'Maimalari Military Barracks, Maiduguri',
        coordinate: { latitude: 11.8700, longitude: 13.1900 }
      },
      {
        id: 'location-72',
        name: 'Police Headquarters',
        address: 'Borno State Police Headquarters, Maiduguri',
        coordinate: { latitude: 11.8382, longitude: 13.1512 }
      },
      {
        id: 'location-73',
        name: 'DSS Office',
        address: 'Department of State Services, Maiduguri',
        coordinate: { latitude: 11.8398, longitude: 13.1528 }
      },
      {
        id: 'location-74',
        name: 'Army HQ 7 Division',
        address: 'Nigeria Army 7 Division Headquarters, Maiduguri',
        coordinate: { latitude: 11.8680, longitude: 13.1850 }
      },
      {
        id: 'location-75',
        name: 'Air Force Base',
        address: 'Air Force Base, Maiduguri',
        coordinate: { latitude: 11.8560, longitude: 13.0850 }
      },
      {
        id: 'location-76',
        name: 'Police College',
        address: 'Police College, Maiduguri',
        coordinate: { latitude: 11.8390, longitude: 13.1550 }
      },
      {
        id: 'location-77',
        name: 'Civil Defence',
        address: 'Civil Defence Corps Office, Maiduguri',
        coordinate: { latitude: 11.8370, longitude: 13.1505 }
      },
      {
        id: 'location-78',
        name: 'Customs Barracks',
        address: 'Customs Barracks, Maiduguri',
        coordinate: { latitude: 11.8320, longitude: 13.1420 }
      },
      {
        id: 'location-79',
        name: 'Mobile Police Barracks',
        address: 'Mobile Police Barracks, Maiduguri',
        coordinate: { latitude: 11.8410, longitude: 13.1560 }
      },
      {
        id: 'location-80',
        name: 'SSS Office',
        address: 'State Security Service Office, Maiduguri',
        coordinate: { latitude: 11.8385, longitude: 13.1535 }
      },

      // Recreational & Landmarks (81-90)
      {
        id: 'location-81',
        name: 'Lake Alau',
        address: 'Lake Alau Resort, Maiduguri',
        coordinate: { latitude: 11.9200, longitude: 13.2100 }
      },
      {
        id: 'location-82',
        name: 'Maiduguri Zoo',
        address: 'Maiduguri Zoological Garden',
        coordinate: { latitude: 11.8580, longitude: 13.1620 }
      },
      {
        id: 'location-83',
        name: 'El-Kanemi Stadium',
        address: 'El-Kanemi Sports Stadium, Maiduguri',
        coordinate: { latitude: 11.8530, longitude: 13.1580 }
      },
      {
        id: 'location-84',
        name: 'Botanical Garden',
        address: 'Maiduguri Botanical Garden',
        coordinate: { latitude: 11.8560, longitude: 13.1650 }
      },
      {
        id: 'location-85',
        name: 'Amusement Park',
        address: 'Maiduguri Amusement Park',
        coordinate: { latitude: 11.8470, longitude: 13.1550 }
      },
      {
        id: 'location-86',
        name: 'State Library',
        address: 'Borno State Library, Maiduguri',
        coordinate: { latitude: 11.8390, longitude: 13.1510 }
      },
      {
        id: 'location-87',
        name: 'Maiduguri Museum',
        address: 'Maiduguri Museum',
        coordinate: { latitude: 11.8410, longitude: 13.1490 }
      },
      {
        id: 'location-88',
        name: 'City Park',
        address: 'City Park, Maiduguri',
        coordinate: { latitude: 11.8450, longitude: 13.1530 }
      },
      {
        id: 'location-89',
        name: 'Children Playground',
        address: 'Children\'s Playground, Maiduguri',
        coordinate: { latitude: 11.8420, longitude: 13.1515 }
      },
      {
        id: 'location-90',
        name: 'Walking Trail',
        address: 'Walking Trail, Maiduguri',
        coordinate: { latitude: 11.8480, longitude: 13.1570 }
      },

      // Residential Areas (91-100)
      {
        id: 'location-91',
        name: 'Gomboru Area',
        address: 'Gomboru Residential Area, Maiduguri',
        coordinate: { latitude: 11.8630, longitude: 13.1720 }
      },
      {
        id: 'location-92',
        name: 'Bolori Layout',
        address: 'Bolori, Maiduguri',
        coordinate: { latitude: 11.8580, longitude: 13.1680 }
      },
      {
        id: 'location-93',
        name: 'Shehuri North',
        address: 'Shehuri North, Maiduguri',
        coordinate: { latitude: 11.8470, longitude: 13.1620 }
      },
      {
        id: 'location-94',
        name: 'Shehuri South',
        address: 'Shehuri South, Maiduguri',
        coordinate: { latitude: 11.8450, longitude: 13.1590 }
      },
      {
        id: 'location-95',
        name: 'Customs Barracks Area',
        address: 'Customs Barracks Residential, Maiduguri',
        coordinate: { latitude: 11.8320, longitude: 13.1420 }
      },
      {
        id: 'location-96',
        name: 'Gwange Ward',
        address: 'Gwange, Maiduguri',
        coordinate: { latitude: 11.8500, longitude: 13.1400 }
      },
      {
        id: 'location-97',
        name: 'Mairi Kuwait',
        address: 'Mairi Kuwait, Maiduguri',
        coordinate: { latitude: 11.8620, longitude: 13.1750 }
      },
      {
        id: 'location-98',
        name: 'Bulumkutu Phase 1',
        address: 'Bulumkutu Phase 1, Maiduguri',
        coordinate: { latitude: 11.8610, longitude: 13.1710 }
      },
      {
        id: 'location-99',
        name: 'Bulumkutu Phase 2',
        address: 'Bulumkutu Phase 2, Maiduguri',
        coordinate: { latitude: 11.8630, longitude: 13.1730 }
      },
      {
        id: 'location-100',
        name: 'London Ciki',
        address: 'London Ciki, Maiduguri',
        coordinate: { latitude: 11.8570, longitude: 13.1660 }
      }
    ];
  }

  // MAIN SEARCH FUNCTION
  async searchPlaces(query: string): Promise<LocationSearchResult[]> {
    try {
      const expoResults = await this.tryExpoGeocoding(query);
      if (expoResults.length > 0) {
        return expoResults;
      }
      
      return this.searchMaiduguriLocations(query);
      
    } catch (error) {
      console.error('Search error:', error);
      return this.searchMaiduguriLocations(query);
    }
  }

  private async tryExpoGeocoding(query: string): Promise<LocationSearchResult[]> {
    try {
      const locations = await Location.geocodeAsync(query);
      
      if (!locations || locations.length === 0) {
        return [];
      }

      return locations.slice(0, 5).map((location, index) => ({
        id: `expo-${Date.now()}-${index}`,
        name: query,
        address: this.formatExpoLocation(location),
        coordinate: {
          latitude: location.latitude,
          longitude: location.longitude
        }
      }));
    } catch (error) {
      console.error('Expo geocoding failed:', error);
      return [];
    }
  }

  private formatExpoLocation(location: any): string {
    try {
      const parts = [];
      
      const street = location.street || location.name || '';
      const city = location.city || '';
      const region = location.region || '';
      const country = location.country || '';
      const postalCode = location.postalCode || '';
      
      if (street) parts.push(street);
      if (city) parts.push(city);
      if (region) parts.push(region);
      if (postalCode) parts.push(postalCode);
      if (country) parts.push(country);
      
      if (parts.length > 0) {
        return parts.join(', ');
      }
      
      return `${location.latitude?.toFixed(4) || '0.0000'}, ${location.longitude?.toFixed(4) || '0.0000'}`;
    } catch (error) {
      return 'Unknown location';
    }
  }

  async reverseGeocode(coordinate: Coordinate): Promise<string> {
    try {
      const locations = await Location.reverseGeocodeAsync(coordinate);
      
      if (!locations || locations.length === 0) {
        return `${coordinate.latitude.toFixed(4)}, ${coordinate.longitude.toFixed(4)}`;
      }

      return this.formatExpoLocation(locations[0]);
    } catch (error) {
      console.error('Reverse geocode error:', error);
      return `${coordinate.latitude.toFixed(4)}, ${coordinate.longitude.toFixed(4)}`;
    }
  }

  private searchMaiduguriLocations(query: string): LocationSearchResult[] {
    if (!query || query.trim().length < 2) {
      return this.getPopularMaiduguriLocations();
    }

    const searchTerm = query.toLowerCase().trim();
    
    const exactMatches = this.maiduguriLocations.filter(location =>
      location.name.toLowerCase() === searchTerm
    );
    
    const startsWithMatches = this.maiduguriLocations.filter(location =>
      location.name.toLowerCase().startsWith(searchTerm) &&
      !exactMatches.some(exact => exact.id === location.id)
    );
    
    const containsInName = this.maiduguriLocations.filter(location =>
      location.name.toLowerCase().includes(searchTerm) &&
      !exactMatches.some(exact => exact.id === location.id) &&
      !startsWithMatches.some(start => start.id === location.id)
    );
    
    const containsInAddress = this.maiduguriLocations.filter(location =>
      location.address.toLowerCase().includes(searchTerm) &&
      !exactMatches.some(exact => exact.id === location.id) &&
      !startsWithMatches.some(start => start.id === location.id) &&
      !containsInName.some(contains => contains.id === location.id)
    );
    
    const searchWords = searchTerm.split(' ').filter(word => word.length > 2);
    const wordMatches = this.maiduguriLocations.filter(location => {
      const locationText = (location.name + ' ' + location.address).toLowerCase();
      return searchWords.some(word => locationText.includes(word)) &&
        !exactMatches.some(exact => exact.id === location.id) &&
        !startsWithMatches.some(start => start.id === location.id) &&
        !containsInName.some(contains => contains.id === location.id) &&
        !containsInAddress.some(contains => contains.id === location.id);
    });
    
    const allMatches = [
      ...exactMatches,
      ...startsWithMatches,
      ...containsInName,
      ...containsInAddress,
      ...wordMatches
    ];
    
    const uniqueMatches = Array.from(
      new Map(allMatches.map(item => [item.id, item])).values()
    );
    
    return uniqueMatches.slice(0, 15);
  }

  async getCurrentLocation(): Promise<Coordinate | null> {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      
      if (status !== 'granted') {
        console.log('Location permission denied');
        return null;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      return {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };
    } catch (error) {
      console.error('Error getting current location:', error);
      return null;
    }
  }

  async getCurrentLocationWithAddress(): Promise<LocationSearchResult | null> {
    try {
      const coordinate = await this.getCurrentLocation();
      
      if (!coordinate) {
        return null;
      }

      const address = await this.reverseGeocode(coordinate);
      
      return {
        id: `current-${Date.now()}`,
        name: 'Current Location',
        address: address,
        coordinate: coordinate
      };
    } catch (error) {
      console.error('Error getting current location with address:', error);
      return null;
    }
  }

  getPopularMaiduguriLocations(): LocationSearchResult[] {
    return [
      {
        id: 'popular-1',
        name: '🏫 University of Maiduguri',
        address: 'University of Maiduguri Main Campus',
        coordinate: { latitude: 11.8469, longitude: 13.1571 }
      },
      {
        id: 'popular-2',
        name: '🏥 Specialist Hospital',
        address: 'Maiduguri Specialist Hospital',
        coordinate: { latitude: 11.8380, longitude: 13.1500 }
      },
      {
        id: 'popular-3',
        name: '📮 Central Post Office',
        address: 'Maiduguri Central Post Office',
        coordinate: { latitude: 11.8350, longitude: 13.1450 }
      },
      {
        id: 'popular-4',
        name: '✈️ International Airport',
        address: 'Maiduguri International Airport',
        coordinate: { latitude: 11.8553, longitude: 13.0811 }
      },
      {
        id: 'popular-5',
        name: '🛒 Monday Market',
        address: 'Maiduguri Monday Market',
        coordinate: { latitude: 11.8450, longitude: 13.1400 }
      },
      {
        id: 'popular-6',
        name: '🎓 Borno State University',
        address: 'Borno State University, Maiduguri',
        coordinate: { latitude: 11.8550, longitude: 13.1650 }
      },
      {
        id: 'popular-7',
        name: '🚂 Railway Station',
        address: 'Maiduguri Railway Station',
        coordinate: { latitude: 11.8420, longitude: 13.1480 }
      },
      {
        id: 'popular-8',
        name: '🏛️ State Secretariat',
        address: 'Borno State Secretariat Complex',
        coordinate: { latitude: 11.8385, longitude: 13.1525 }
      },
      {
        id: 'popular-9',
        name: '🏦 First Bank Main Branch',
        address: 'First Bank Nigeria, Maiduguri',
        coordinate: { latitude: 11.8368, longitude: 13.1458 }
      },
      {
        id: 'popular-10',
        name: '🏨 Kanem Suites Hotel',
        address: 'Kanem Suites, Maiduguri',
        coordinate: { latitude: 11.8390, longitude: 13.1440 }
      }
    ];
  }

  getLocationsByCategory(category: string): LocationSearchResult[] {
    const categoryMap: Record<string, string[]> = {
      'university': ['university', 'college', 'polytechnic', 'campus', 'school', 'education'],
      'hospital': ['hospital', 'medical', 'clinic', 'health', 'healthcare', 'doctor'],
      'government': ['secretariat', 'office', 'customs', 'immigration', 'police', 'dss', 'ministry', 'judiciary', 'council'],
      'market': ['market', 'shopping', 'mall', 'commercial'],
      'transport': ['airport', 'station', 'bus', 'park', 'railway', 'transport'],
      'bank': ['bank', 'uba', 'gtbank', 'first bank', 'access', 'cbn', 'zenith', 'union', 'fidelity', 'stanbic', 'keystone'],
      'hotel': ['hotel', 'suites', 'accommodation', 'inn', 'guest'],
      'religious': ['mosque', 'cathedral', 'church', 'palace', 'islamic', 'christian', 'religious'],
      'security': ['barracks', 'police', 'military', 'army', 'air force', 'security', 'defence'],
      'recreational': ['lake', 'zoo', 'stadium', 'garden', 'resort', 'park', 'library', 'museum', 'playground'],
      'residential': ['residential', 'layout', 'ward', 'area', 'neighborhood', 'barracks']
    };
    
    const searchTerms = categoryMap[category.toLowerCase()] || [category.toLowerCase()];
    
    return this.maiduguriLocations.filter(location => {
      const searchText = (location.name + ' ' + location.address).toLowerCase();
      return searchTerms.some(term => searchText.includes(term));
    }).slice(0, 20);
  }

  getTotalLocationsCount(): number {
    return this.maiduguriLocations.length;
  }
}