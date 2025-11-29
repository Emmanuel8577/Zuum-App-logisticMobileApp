import { Ionicons } from '@expo/vector-icons';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Dimensions,
  Image,
  Modal,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, Polyline } from 'react-native-maps';
import { useAuth } from '../../contexts/AuthContext';
import { BookingService } from '../../utils/bookingService';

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
}

interface Driver {
  id: string;
  name: string;
  rating: number;
  avatar: string;
  vehicleType: string;
  estimatedArrival: string;
  distance: string;
  price: string;
  totalRides: number;
  vehiclePlate: string;
}

interface Card {
  id: string;
  last4: string;
  brand: string;
  expiry_month: string;
  expiry_year: string;
  is_default: boolean;
}

type RootStackParamList = {
  'home/homeScreen': undefined;
};

const BookingConfirmationScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const params = useLocalSearchParams();
  const mapRef = useRef<MapView>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'opay' | 'cash'>('opay');
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [savedCards, setSavedCards] = useState<Card[]>([]);
  const [loadingCards, setLoadingCards] = useState(false);

  const { user, authUser, getCards } = useAuth();

  // Parse the params from Expo Router with error handling
  const pickupLocation = params.pickupLocation ? JSON.parse(params.pickupLocation as string) : null;
  const dropoffLocation = params.dropoffLocation ? JSON.parse(params.dropoffLocation as string) : null;
  const selectedVehicle = params.selectedVehicle ? JSON.parse(params.selectedVehicle as string) : null;
  const selectedDriver = params.selectedDriver ? JSON.parse(params.selectedDriver as string) : null;

  // Load saved cards when component mounts
  useEffect(() => {
    loadSavedCards();
  }, []);

  const loadSavedCards = async () => {
    try {
      setLoadingCards(true);
      const { data: cards, error } = await getCards();
      
      if (error) {
        console.error('Error loading cards:', error);
        return;
      }
      
      if (cards && cards.length > 0) {
        setSavedCards(cards);
        // Auto-select the default card if available
        const defaultCard = cards.find(card => card.is_default);
        if (defaultCard) {
          setSelectedCard(defaultCard);
          setPaymentMethod('card');
        }
      }
    } catch (error) {
      console.error('Error loading saved cards:', error);
    } finally {
      setLoadingCards(false);
    }
  };

  // Validate required data
  if (!pickupLocation || !dropoffLocation || !selectedVehicle || !selectedDriver) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Missing booking information</Text>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // Create route coordinates for the polyline
  const routeCoordinates = [
    pickupLocation.coordinate,
    dropoffLocation.coordinate,
  ];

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

  const handleConfirmBooking = async () => {
    try {
      console.log('Starting booking process...');
      
      const userId = user?.id || authUser?.id;
      
      if (!userId) {
        Alert.alert('Error', 'User not found. Please login again.');
        return;
      }

      console.log('User ID:', userId);

      // Parse price safely
      let estimatedPrice;
      try {
        estimatedPrice = parseInt(selectedDriver.price.replace('₦', '').replace(',', ''));
        if (isNaN(estimatedPrice)) {
          estimatedPrice = 2500; // fallback price
        }
      } catch (priceError) {
        console.error('Price parsing error:', priceError);
        estimatedPrice = 2500; // fallback price
      }

      const bookingData = {
        userId: userId,
        pickupLocation: {
          address: pickupLocation.address || 'Unknown address',
          latitude: pickupLocation.coordinate?.latitude || 0,
          longitude: pickupLocation.coordinate?.longitude || 0,
        },
        dropoffLocation: {
          address: dropoffLocation.address || 'Unknown address',
          latitude: dropoffLocation.coordinate?.latitude || 0,
          longitude: dropoffLocation.coordinate?.longitude || 0,
        },
        estimatedPrice: estimatedPrice,
        vehicleType: selectedVehicle.id || 'standard',
        distance: selectedDriver.distance || '2.5',
        duration: selectedVehicle.estimatedTime || '10',
        driverId: selectedDriver.id || 'unknown',
        paymentMethod: paymentMethod,
        cardId: paymentMethod === 'card' && selectedCard ? selectedCard.id : null,
      };

      console.log('Booking data being sent:', bookingData);

      const { data: booking, error } = await BookingService.createBooking(bookingData);
      
      console.log('Booking response:', { booking, error });

      if (error) {
        console.error('Booking service error:', error);
        Alert.alert('Booking Failed', error.message || 'Failed to create booking. Please try again.');
        return;
      }

      if (booking) {
        console.log('Booking created successfully:', booking);
        // Navigate to tracking screen
        router.push({
          pathname: '/booking/TripTrackingScreen',
          params: { 
            bookingId: booking.id,
            driverId: selectedDriver.id,
            pickupLocation: JSON.stringify(pickupLocation),
            dropoffLocation: JSON.stringify(dropoffLocation)
          }
        });
      } else {
        Alert.alert('Error', 'No booking data returned from server');
      }
    } catch (error) {
      console.error('Booking error details:', error);
      Alert.alert('Error', 'Failed to create booking. Please check your connection and try again.');
    }
  };

  const handlePayment = () => {
    setShowPaymentModal(true);
  };

  const processPayment = async () => {
    try {
      // Validate payment method selection
      if (paymentMethod === 'card' && !selectedCard) {
        Alert.alert('Select Card', 'Please select a card to continue with card payment.');
        return;
      }

      setShowPaymentModal(false);
      
      // Show payment processing message
      let paymentMessage = '';
      switch (paymentMethod) {
        case 'opay':
          paymentMessage = 'Processing OPay payment...';
          break;
        case 'card':
          paymentMessage = `Processing payment with ${selectedCard?.brand} card ending in ${selectedCard?.last4}...`;
          break;
        case 'cash':
          paymentMessage = 'Booking confirmed. Please pay in cash to the driver.';
          break;
      }
      
      Alert.alert('Processing Payment', paymentMessage, [
        { text: 'OK', style: 'default' }
      ]);
      
      await handleConfirmBooking();
    } catch (error) {
      console.error('Payment processing error:', error);
      Alert.alert('Error', 'Payment failed. Please try again.');
    }
  };

  const handleCancel = () => {
    Alert.alert(
      'Cancel Booking',
      'Are you sure you want to cancel this booking?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes',
          style: 'destructive',
          onPress: () => router.push('/home/homeScreen'),
        },
      ]
    );
  };

  const handleCall = () => {
    Alert.alert('Call Driver', `Calling ${selectedDriver.name}...`);
  };

  const handleMessage = () => {
    router.push('/chat/chatScreen');
  };

  // Render payment method display in main view
  const renderPaymentMethod = () => {
    if (loadingCards) {
      return (
        <TouchableOpacity style={styles.paymentMethod} onPress={handlePayment}>
          <View style={styles.paymentInfo}>
            <Ionicons name="card-outline" size={24} color="#666" />
            <View>
              <Text style={styles.paymentTitle}>Loading payment methods...</Text>
              <Text style={styles.paymentSubtitle}>Please wait</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#666" />
        </TouchableOpacity>
      );
    }

    switch (paymentMethod) {
      case 'opay':
        return (
          <TouchableOpacity style={styles.paymentMethod} onPress={handlePayment}>
            <View style={styles.paymentInfo}>
              <View style={styles.opayLogo}>
                <Text style={styles.opayText}>OPay</Text>
              </View>
              <View>
                <Text style={styles.paymentTitle}>OPay Wallet</Text>
                <Text style={styles.paymentSubtitle}>Balance: ₦15,240</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#666" />
          </TouchableOpacity>
        );
      
      case 'card':
        if (selectedCard) {
          return (
            <TouchableOpacity style={styles.paymentMethod} onPress={handlePayment}>
              <View style={styles.paymentInfo}>
                <Ionicons name="card" size={24} color="#0282F8" />
                <View style={styles.cardDetails}>
                  <Text style={styles.paymentTitle}>
                    {selectedCard.brand} •••• {selectedCard.last4}
                  </Text>
                  <Text style={styles.paymentSubtitle}>
                    Expires {selectedCard.expiry_month}/{selectedCard.expiry_year.slice(-2)}
                    {selectedCard.is_default && ' • Default'}
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#666" />
            </TouchableOpacity>
          );
        } else {
          return (
            <TouchableOpacity style={styles.paymentMethod} onPress={handlePayment}>
              <View style={styles.paymentInfo}>
                <Ionicons name="card-outline" size={24} color="#666" />
                <View>
                  <Text style={styles.paymentTitle}>Select Card</Text>
                  <Text style={styles.paymentSubtitle}>Choose a saved card</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#666" />
            </TouchableOpacity>
          );
        }
      
      case 'cash':
        return (
          <TouchableOpacity style={styles.paymentMethod} onPress={handlePayment}>
            <View style={styles.paymentInfo}>
              <Ionicons name="cash" size={24} color="#666" />
              <View>
                <Text style={styles.paymentTitle}>Cash</Text>
                <Text style={styles.paymentSubtitle}>Pay driver in cash</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#666" />
          </TouchableOpacity>
        );
      
      default:
        return (
          <TouchableOpacity style={styles.paymentMethod} onPress={handlePayment}>
            <View style={styles.paymentInfo}>
              <Ionicons name="card-outline" size={24} color="#666" />
              <View>
                <Text style={styles.paymentTitle}>Select Payment Method</Text>
                <Text style={styles.paymentSubtitle}>Choose how to pay</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#666" />
          </TouchableOpacity>
        );
    }
  };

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
        <Text style={styles.headerTitle}>Confirm Booking</Text>
        <View style={styles.headerPlaceholder} />
      </View>

      {/* Map Background */}
      <View style={styles.mapContainer}>
        <MapView
          ref={mapRef}
          provider={PROVIDER_GOOGLE}
          style={styles.map}
          initialRegion={getMapRegion()}
          showsUserLocation={false}
          showsMyLocationButton={false}
          zoomEnabled={true}
          scrollEnabled={true}
        >
          <Marker coordinate={pickupLocation.coordinate} title="Pickup Location">
            <View style={styles.pickupMarker}>
              <View style={styles.pickupDot} />
            </View>
          </Marker>

          <Marker coordinate={dropoffLocation.coordinate} title="Drop-off Location">
            <View style={styles.dropoffMarker}>
              <Ionicons name="location" size={20} color="white" />
            </View>
          </Marker>

          <Polyline coordinates={routeCoordinates} strokeColor="#0282F8" strokeWidth={4} />
        </MapView>
      </View>

      {/* Booking Details Panel */}
      <View style={styles.bookingPanel}>
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Driver Information */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Driver Information</Text>
            <View style={styles.driverCard}>
              <Image source={{ uri: selectedDriver.avatar }} style={styles.driverAvatar} />
              <View style={styles.driverInfo}>
                <Text style={styles.driverName}>{selectedDriver.name}</Text>
                <View style={styles.ratingContainer}>
                  <Ionicons name="star" size={16} color="#FFD700" />
                  <Text style={styles.driverRating}>{selectedDriver.rating}</Text>
                  <Text style={styles.totalRides}>({selectedDriver.totalRides} rides)</Text>
                </View>
                <Text style={styles.vehicleInfo}>
                  {selectedDriver.vehiclePlate} • {selectedDriver.vehicleType}
                </Text>
              </View>
              <View style={styles.driverActions}>
                <TouchableOpacity style={styles.actionButton} onPress={handleMessage}>
                  <Ionicons name="chatbubble" size={20} color="white" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionButton} onPress={handleCall}>
                  <Ionicons name="call" size={20} color="white" />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Trip Details */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Trip Details</Text>
            <View style={styles.tripDetails}>
              <View style={styles.locationItem}>
                <View style={styles.locationMarker}>
                  <View style={styles.pickupIndicator} />
                </View>
                <View style={styles.locationText}>
                  <Text style={styles.locationLabel}>Pickup</Text>
                  <Text style={styles.locationAddress}>{pickupLocation.address}</Text>
                </View>
              </View>
              <View style={styles.locationItem}>
                <View style={styles.locationMarker}>
                  <View style={styles.dropoffIndicator} />
                </View>
                <View style={styles.locationText}>
                  <Text style={styles.locationLabel}>Dropoff</Text>
                  <Text style={styles.locationAddress}>{dropoffLocation.address}</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Fare Breakdown */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Fare Breakdown</Text>
            <View style={styles.fareDetails}>
              <View style={styles.fareItem}>
                <Text style={styles.fareLabel}>Base Fare</Text>
                <Text style={styles.fareValue}>₦1,500</Text>
              </View>
              <View style={styles.fareItem}>
                <Text style={styles.fareLabel}>Distance</Text>
                <Text style={styles.fareValue}>₦800</Text>
              </View>
              <View style={styles.fareItem}>
                <Text style={styles.fareLabel}>Service Fee</Text>
                <Text style={styles.fareValue}>₦200</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.fareTotal}>
                <Text style={styles.totalLabel}>Total</Text>
                <Text style={styles.totalValue}>{selectedDriver.price}</Text>
              </View>
            </View>
          </View>

          {/* Payment Method */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Payment Method</Text>
            {renderPaymentMethod()}
          </View>
        </ScrollView>

        {/* Action Buttons */}
        <View style={styles.actionContainer}>
          <TouchableOpacity style={styles.cancelButton} onPress={handleCancel}>
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[
              styles.confirmButton,
              (paymentMethod === 'card' && !selectedCard) && styles.confirmButtonDisabled
            ]} 
            onPress={processPayment}
            disabled={paymentMethod === 'card' && !selectedCard}
          >
            <Text style={styles.confirmButtonText}>
              {paymentMethod === 'cash' ? 'Confirm Booking' : 'Confirm & Pay'}
            </Text>
            <Text style={styles.confirmButtonSubtext}>{selectedDriver.price}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Payment Modal */}
      <Modal visible={showPaymentModal} transparent animationType="slide" onRequestClose={() => setShowPaymentModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Payment Method</Text>
              <TouchableOpacity onPress={() => setShowPaymentModal(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.paymentMethods}>
              {/* OPay Option */}
              <TouchableOpacity 
                style={[styles.paymentOption, paymentMethod === 'opay' && styles.paymentOptionSelected]} 
                onPress={() => {
                  setPaymentMethod('opay');
                  setSelectedCard(null);
                }}
              >
                <View style={styles.paymentOptionLeft}>
                  <View style={styles.opayLogo}>
                    <Text style={styles.opayText}>OPay</Text>
                  </View>
                  <View>
                    <Text style={styles.paymentOptionTitle}>OPay Wallet</Text>
                    <Text style={styles.paymentOptionSubtitle}>Balance: ₦15,240</Text>
                  </View>
                </View>
                {paymentMethod === 'opay' && <Ionicons name="checkmark-circle" size={24} color="#0282F8" />}
              </TouchableOpacity>

              {/* Saved Cards Section */}
              {savedCards.length > 0 && (
                <>
                  <Text style={styles.paymentSectionTitle}>Saved Cards</Text>
                  {savedCards.map((card) => (
                    <TouchableOpacity 
                      key={card.id}
                      style={[
                        styles.paymentOption, 
                        paymentMethod === 'card' && selectedCard?.id === card.id && styles.paymentOptionSelected
                      ]} 
                      onPress={() => {
                        setPaymentMethod('card');
                        setSelectedCard(card);
                      }}
                    >
                      <View style={styles.paymentOptionLeft}>
                        <Ionicons 
                          name="card" 
                          size={24} 
                          color={paymentMethod === 'card' && selectedCard?.id === card.id ? "#0282F8" : "#666"} 
                        />
                        <View style={styles.cardDetails}>
                          <Text style={styles.paymentOptionTitle}>
                            {card.brand} •••• {card.last4}
                          </Text>
                          <Text style={styles.paymentOptionSubtitle}>
                            Expires {card.expiry_month}/{card.expiry_year.slice(-2)}
                            {card.is_default && ' • Default'}
                          </Text>
                        </View>
                      </View>
                      {paymentMethod === 'card' && selectedCard?.id === card.id && (
                        <Ionicons name="checkmark-circle" size={24} color="#0282F8" />
                      )}
                    </TouchableOpacity>
                  ))}
                </>
              )}

              {/* Cash Option */}
              <Text style={styles.paymentSectionTitle}>Other Options</Text>
              <TouchableOpacity 
                style={[styles.paymentOption, paymentMethod === 'cash' && styles.paymentOptionSelected]} 
                onPress={() => {
                  setPaymentMethod('cash');
                  setSelectedCard(null);
                }}
              >
                <View style={styles.paymentOptionLeft}>
                  <Ionicons name="cash" size={24} color="#666" />
                  <View>
                    <Text style={styles.paymentOptionTitle}>Cash</Text>
                    <Text style={styles.paymentOptionSubtitle}>Pay driver in cash</Text>
                  </View>
                </View>
                {paymentMethod === 'cash' && <Ionicons name="checkmark-circle" size={24} color="#0282F8" />}
              </TouchableOpacity>

              {/* Add New Card Option */}
              <TouchableOpacity 
                style={styles.addCardOption}
                onPress={() => {
                  setShowPaymentModal(false);
                  router.push('/payment-methods');
                }}
              >
                <View style={styles.paymentOptionLeft}>
                  <Ionicons name="add-circle-outline" size={24} color="#0282F8" />
                  <View>
                    <Text style={styles.addCardText}>Add New Card</Text>
                    <Text style={styles.paymentOptionSubtitle}>Save card for faster payments</Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#666" />
              </TouchableOpacity>
            </ScrollView>

            <TouchableOpacity 
              style={[
                styles.payButton,
                (paymentMethod === 'card' && !selectedCard) && styles.payButtonDisabled
              ]} 
              onPress={processPayment}
              disabled={paymentMethod === 'card' && !selectedCard}
            >
              <Text style={styles.payButtonText}>
                {paymentMethod === 'cash' ? 'Confirm Booking' : `Pay with ${paymentMethod === 'opay' ? 'OPay' : 'Card'}`}
              </Text>
              <Text style={styles.payButtonAmount}>{selectedDriver.price}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 18,
    color: '#FF3B30',
    textAlign: 'center',
    marginBottom: 20,
  },
  backButtonText: {
    color: '#0282F8',
    fontSize: 16,
    fontWeight: '600',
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
  },
  bookingPanel: {
    backgroundColor: 'white',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 30,
    maxHeight: '60%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  driverCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    padding: 16,
  },
  driverAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 16,
  },
  driverInfo: {
    flex: 1,
  },
  driverName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    marginBottom: 4,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  driverRating: {
    fontSize: 14,
    color: '#666',
    marginLeft: 4,
    marginRight: 8,
    fontWeight: '600',
  },
  totalRides: {
    fontSize: 12,
    color: '#999',
  },
  vehicleInfo: {
    fontSize: 14,
    color: '#666',
  },
  driverActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#0282F8',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tripDetails: {
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    padding: 16,
  },
  locationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  locationMarker: {
    marginRight: 12,
    alignItems: 'center',
  },
  pickupIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#0282F8',
  },
  dropoffIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#FF3B30',
  },
  locationText: {
    flex: 1,
  },
  locationLabel: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
    marginBottom: 2,
  },
  locationAddress: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  fareDetails: {
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    padding: 16,
  },
  fareItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  fareLabel: {
    fontSize: 14,
    color: '#666',
  },
  fareValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: '#E0E0E0',
    marginVertical: 12,
  },
  fareTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0282F8',
  },
  paymentMethod: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    padding: 16,
  },
  paymentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  opayLogo: {
    backgroundColor: '#000',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginRight: 12,
  },
  opayText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '700',
  },
  paymentTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  paymentSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  actionContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#F8F9FA',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  confirmButton: {
    flex: 2,
    backgroundColor: '#0282F8',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#0282F8',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  confirmButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  confirmButtonSubtext: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
    opacity: 0.9,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  paymentMethods: {
    padding: 20,
  },
  paymentOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  paymentOptionSelected: {
    backgroundColor: '#E8F4FD',
    borderColor: '#0282F8',
    borderWidth: 2,
  },
  paymentOptionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  paymentOptionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  paymentOptionSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  payButton: {
    backgroundColor: '#0282F8',
    margin: 20,
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
  },
  payButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  payButtonAmount: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
    opacity: 0.9,
  },

  cardDetails: {
    marginLeft: 12,
  },
  paymentSectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginTop: 16,
    marginBottom: 8,
    marginLeft: 8,
  },
  addCardOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderStyle: 'dashed',
  },
  addCardText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0282F8',
  },
  confirmButtonDisabled: {
    backgroundColor: '#CCCCCC',
    shadowColor: '#CCCCCC',
  },
  payButtonDisabled: {
    backgroundColor: '#CCCCCC',
  },
});

export default BookingConfirmationScreen;