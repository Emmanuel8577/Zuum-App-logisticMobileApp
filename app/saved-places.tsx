import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../utils/supabase';

interface SavedLocation {
  id: string;
  user_id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  type: 'home' | 'work' | 'favorite' | 'other';
  icon?: string;
  created_at: string;
  updated_at: string;
}

const SavedPlacesScreen: React.FC = () => {
  const { user } = useAuth();
  const [savedLocations, setSavedLocations] = useState<SavedLocation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<SavedLocation | null>(null);
  const [locationName, setLocationName] = useState('');
  const [locationAddress, setLocationAddress] = useState('');
  const [locationType, setLocationType] = useState<'home' | 'work' | 'favorite' | 'other'>('favorite');
  const [loadingAction, setLoadingAction] = useState(false);

  useEffect(() => {
    loadSavedLocations();
  }, []);

  const loadSavedLocations = async () => {
    if (!user) return;
    
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('saved_locations')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error loading saved locations:', error);
        Alert.alert('Error', 'Failed to load saved locations');
        return;
      }

      console.log('Loaded saved locations:', data);
      if (data) {
        setSavedLocations(data);
      }
    } catch (error) {
      console.error('Error loading saved locations:', error);
      Alert.alert('Error', 'Failed to load saved locations');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddLocation = async () => {
    if (!user || !locationName.trim() || !locationAddress.trim()) {
      Alert.alert('Error', 'Please enter both name and address');
      return;
    }

    setLoadingAction(true);
    try {
      // For now, using dummy coordinates. In real app, you'd get these from a map picker
      const dummyCoords = {
        latitude: 11.8469 + (Math.random() * 0.01), // Random near Maiduguri
        longitude: 13.1571 + (Math.random() * 0.01)
      };

      const { data, error } = await supabase
        .from('saved_locations')
        .insert([{
          user_id: user.id,
          name: locationName.trim(),
          address: locationAddress.trim(),
          latitude: dummyCoords.latitude,
          longitude: dummyCoords.longitude,
          type: locationType,
          icon: getLocationIcon(locationType),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }])
        .select()
        .single();

      if (error) throw error;

      Alert.alert('Success', 'Location saved successfully!');
      setShowAddModal(false);
      setLocationName('');
      setLocationAddress('');
      setLocationType('favorite');
      loadSavedLocations();
    } catch (error) {
      console.error('Error saving location:', error);
      Alert.alert('Error', 'Failed to save location');
    } finally {
      setLoadingAction(false);
    }
  };

  const handleEditLocation = async () => {
    if (!selectedLocation || !locationName.trim() || !locationAddress.trim()) {
      return;
    }

    setLoadingAction(true);
    try {
      const { error } = await supabase
        .from('saved_locations')
        .update({
          name: locationName.trim(),
          address: locationAddress.trim(),
          type: locationType,
          icon: getLocationIcon(locationType),
          updated_at: new Date().toISOString()
        })
        .eq('id', selectedLocation.id);

      if (error) throw error;

      Alert.alert('Success', 'Location updated successfully!');
      setShowEditModal(false);
      setSelectedLocation(null);
      setLocationName('');
      setLocationAddress('');
      setLocationType('favorite');
      loadSavedLocations();
    } catch (error) {
      console.error('Error updating location:', error);
      Alert.alert('Error', 'Failed to update location');
    } finally {
      setLoadingAction(false);
    }
  };

  const handleDeleteLocation = async (location: SavedLocation) => {
    Alert.alert(
      'Delete Location',
      `Are you sure you want to delete "${location.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('saved_locations')
                .delete()
                .eq('id', location.id);

              if (error) throw error;

              Alert.alert('Success', 'Location deleted successfully!');
              loadSavedLocations();
            } catch (error) {
              console.error('Error deleting location:', error);
              Alert.alert('Error', 'Failed to delete location');
            }
          }
        }
      ]
    );
  };

  const getLocationIcon = (type: string) => {
    switch (type) {
      case 'home': return '🏠';
      case 'work': return '💼';
      case 'favorite': return '⭐';
      default: return '📍';
    }
  };

  const getLocationColor = (type: string) => {
    switch (type) {
      case 'home': return '#EF4444'; // Red
      case 'work': return '#3B82F6'; // Blue
      case 'favorite': return '#F59E0B'; // Amber
      default: return '#10B981'; // Green
    }
  };

  const getLocationTypeName = (type: string) => {
    switch (type) {
      case 'home': return 'Home';
      case 'work': return 'Work';
      case 'favorite': return 'Favorite';
      default: return 'Other';
    }
  };

  const handleLocationPress = (location: SavedLocation) => {
    Alert.alert(
      location.name,
      `${location.address}\n\nType: ${getLocationTypeName(location.type)}\nSaved on: ${new Date(location.created_at).toLocaleDateString()}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Edit',
          style: 'default',
          onPress: () => {
            setSelectedLocation(location);
            setLocationName(location.name);
            setLocationAddress(location.address);
            setLocationType(location.type);
            setShowEditModal(true);
          }
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => handleDeleteLocation(location)
        }
      ]
    );
  };

  const openInMaps = (location: SavedLocation) => {
    const { latitude, longitude } = location;
    const url = Platform.select({
      ios: `maps://?q=${latitude},${longitude}`,
      android: `geo:${latitude},${longitude}?q=${latitude},${longitude}(${encodeURIComponent(location.name)})`,
    });

    if (url) {
      Linking.openURL(url).catch(err => {
        console.error('Error opening maps:', err);
        Alert.alert('Error', 'Could not open maps app');
      });
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Saved Places</Text>
          <View style={styles.headerRight} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#0282F8" />
          <Text style={styles.loadingText}>Loading saved places...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Saved Places</Text>
        <TouchableOpacity 
          style={styles.addButton}
          onPress={() => setShowAddModal(true)}
        >
          <Ionicons name="add" size={24} color="#0282F8" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {savedLocations.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="location-outline" size={64} color="#9CA3AF" />
            <Text style={styles.emptyStateTitle}>No saved places yet</Text>
            <Text style={styles.emptyStateText}>
              Save your favorite locations here for quick access when booking rides.
            </Text>
            <TouchableOpacity 
              style={styles.addFirstButton}
              onPress={() => setShowAddModal(true)}
            >
              <Ionicons name="add-circle" size={20} color="#0282F8" />
              <Text style={styles.addFirstButtonText}>Add Your First Location</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.locationsList}>
            <Text style={styles.sectionTitle}>
              Your Saved Places ({savedLocations.length})
            </Text>
            
            {/* Group locations by type */}
            {['home', 'work', 'favorite', 'other'].map((type) => {
              const typeLocations = savedLocations.filter(loc => loc.type === type);
              if (typeLocations.length === 0) return null;
              
              return (
                <View key={type} style={styles.typeSection}>
                  <View style={styles.typeHeader}>
                    <Text style={styles.typeTitle}>{getLocationTypeName(type)}</Text>
                    <Text style={styles.typeCount}>{typeLocations.length}</Text>
                  </View>
                  {typeLocations.map((location) => (
                    <TouchableOpacity 
                      key={location.id} 
                      style={styles.locationCard}
                      onPress={() => handleLocationPress(location)}
                      onLongPress={() => openInMaps(location)}
                    >
                      <View style={[styles.locationIcon, { backgroundColor: `${getLocationColor(location.type)}20` }]}>
                        <Text style={[styles.iconText, { color: getLocationColor(location.type) }]}>
                          {getLocationIcon(location.type)}
                        </Text>
                      </View>
                      <View style={styles.locationInfo}>
                        <Text style={styles.locationName} numberOfLines={1}>
                          {location.name}
                        </Text>
                        <Text style={styles.locationAddress} numberOfLines={2}>
                          {location.address}
                        </Text>
                        <Text style={styles.locationType}>
                          {getLocationTypeName(location.type)}
                        </Text>
                      </View>
                      <TouchableOpacity 
                        style={styles.moreButton}
                        onPress={() => handleLocationPress(location)}
                      >
                        <Ionicons name="ellipsis-vertical" size={20} color="#9CA3AF" />
                      </TouchableOpacity>
                    </TouchableOpacity>
                  ))}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Add Location Modal */}
      <Modal
        visible={showAddModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => {
          setShowAddModal(false);
          setLocationName('');
          setLocationAddress('');
          setLocationType('favorite');
        }}
      >
        <TouchableWithoutFeedback onPress={() => setShowAddModal(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Add New Location</Text>
                  <TouchableOpacity 
                    style={styles.closeModalButton}
                    onPress={() => {
                      setShowAddModal(false);
                      setLocationName('');
                      setLocationAddress('');
                      setLocationType('favorite');
                    }}
                  >
                    <Ionicons name="close" size={24} color="#6B7280" />
                  </TouchableOpacity>
                </View>

                <ScrollView style={styles.modalBody}>
                  <Text style={styles.inputLabel}>Location Name *</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="e.g., Home, Work, Gym"
                    value={locationName}
                    onChangeText={setLocationName}
                    maxLength={50}
                  />

                  <Text style={styles.inputLabel}>Address *</Text>
                  <TextInput
                    style={[styles.textInput, styles.addressInput]}
                    placeholder="Enter full address"
                    value={locationAddress}
                    onChangeText={setLocationAddress}
                    multiline
                    numberOfLines={3}
                    maxLength={200}
                  />

                  <Text style={styles.inputLabel}>Location Type</Text>
                  <View style={styles.typeButtons}>
                    {(['home', 'work', 'favorite', 'other'] as const).map((type) => (
                      <TouchableOpacity
                        key={type}
                        style={[
                          styles.typeButton,
                          locationType === type && styles.typeButtonActive
                        ]}
                        onPress={() => setLocationType(type)}
                      >
                        <Text style={[
                          styles.typeButtonIcon,
                          locationType === type && styles.typeButtonIconActive
                        ]}>
                          {getLocationIcon(type)}
                        </Text>
                        <Text style={[
                          styles.typeButtonText,
                          locationType === type && styles.typeButtonTextActive
                        ]}>
                          {getLocationTypeName(type)}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>

                <View style={styles.modalFooter}>
                  <TouchableOpacity
                    style={styles.cancelButton}
                    onPress={() => {
                      setShowAddModal(false);
                      setLocationName('');
                      setLocationAddress('');
                      setLocationType('favorite');
                    }}
                    disabled={loadingAction}
                  >
                    <Text style={styles.cancelButtonText}>Cancel</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={[styles.saveButton, (!locationName.trim() || !locationAddress.trim()) && styles.saveButtonDisabled]}
                    onPress={handleAddLocation}
                    disabled={loadingAction || !locationName.trim() || !locationAddress.trim()}
                  >
                    {loadingAction ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={styles.saveButtonText}>Save Location</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* Edit Location Modal */}
      <Modal
        visible={showEditModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => {
          setShowEditModal(false);
          setSelectedLocation(null);
          setLocationName('');
          setLocationAddress('');
          setLocationType('favorite');
        }}
      >
        <TouchableWithoutFeedback onPress={() => setShowEditModal(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Edit Location</Text>
                  <TouchableOpacity 
                    style={styles.closeModalButton}
                    onPress={() => {
                      setShowEditModal(false);
                      setSelectedLocation(null);
                      setLocationName('');
                      setLocationAddress('');
                      setLocationType('favorite');
                    }}
                  >
                    <Ionicons name="close" size={24} color="#6B7280" />
                  </TouchableOpacity>
                </View>

                <ScrollView style={styles.modalBody}>
                  <Text style={styles.inputLabel}>Location Name *</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="e.g., Home, Work, Gym"
                    value={locationName}
                    onChangeText={setLocationName}
                    maxLength={50}
                  />

                  <Text style={styles.inputLabel}>Address *</Text>
                  <TextInput
                    style={[styles.textInput, styles.addressInput]}
                    placeholder="Enter full address"
                    value={locationAddress}
                    onChangeText={setLocationAddress}
                    multiline
                    numberOfLines={3}
                    maxLength={200}
                  />

                  <Text style={styles.inputLabel}>Location Type</Text>
                  <View style={styles.typeButtons}>
                    {(['home', 'work', 'favorite', 'other'] as const).map((type) => (
                      <TouchableOpacity
                        key={type}
                        style={[
                          styles.typeButton,
                          locationType === type && styles.typeButtonActive
                        ]}
                        onPress={() => setLocationType(type)}
                      >
                        <Text style={[
                          styles.typeButtonIcon,
                          locationType === type && styles.typeButtonIconActive
                        ]}>
                          {getLocationIcon(type)}
                        </Text>
                        <Text style={[
                          styles.typeButtonText,
                          locationType === type && styles.typeButtonTextActive
                        ]}>
                          {getLocationTypeName(type)}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>

                <View style={styles.modalFooter}>
                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => {
                      if (selectedLocation) {
                        setShowEditModal(false);
                        handleDeleteLocation(selectedLocation);
                      }
                    }}
                    disabled={loadingAction}
                  >
                    <Ionicons name="trash-outline" size={18} color="#EF4444" />
                    <Text style={styles.deleteButtonText}>Delete</Text>
                  </TouchableOpacity>
                  
                  <View style={styles.editModalButtons}>
                    <TouchableOpacity
                      style={styles.cancelButton}
                      onPress={() => {
                        setShowEditModal(false);
                        setSelectedLocation(null);
                        setLocationName('');
                        setLocationAddress('');
                        setLocationType('favorite');
                      }}
                      disabled={loadingAction}
                    >
                      <Text style={styles.cancelButtonText}>Cancel</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity
                      style={[styles.saveButton, (!locationName.trim() || !locationAddress.trim()) && styles.saveButtonDisabled]}
                      onPress={handleEditLocation}
                      disabled={loadingAction || !locationName.trim() || !locationAddress.trim()}
                    >
                      {loadingAction ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <Text style={styles.saveButtonText}>Update</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 78,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    backgroundColor: '#FFFFFF',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  addButton: {
    padding: 8,
  },
  headerRight: {
    width: 40,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6B7280',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    paddingHorizontal: 40,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#374151',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  addFirstButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0282F8',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  addFirstButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 20,
  },
  locationsList: {
    paddingBottom: 20,
  },
  typeSection: {
    marginBottom: 24,
  },
  typeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  typeTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  typeCount: {
    fontSize: 14,
    color: '#6B7280',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  locationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  locationIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  iconText: {
    fontSize: 20,
  },
  locationInfo: {
    flex: 1,
    marginRight: 12,
  },
  locationName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  locationAddress: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 18,
    marginBottom: 4,
  },
  locationType: {
    fontSize: 12,
    color: '#0282F8',
    fontWeight: '500',
  },
  moreButton: {
    padding: 4,
  },
  // Modal styles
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
  },
  closeModalButton: {
    padding: 4,
  },
  modalBody: {
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#374151',
    marginBottom: 16,
  },
  addressInput: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  typeButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  typeButton: {
    flex: 1,
    minWidth: '45%',
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 12,
    gap: 8,
  },
  typeButtonActive: {
    borderColor: '#0282F8',
    backgroundColor: '#EFF6FF',
  },
  typeButtonIcon: {
    fontSize: 20,
  },
  typeButtonIconActive: {
    color: '#0282F8',
  },
  typeButtonText: {
    fontSize: 14,
    color: '#6B7280',
  },
  typeButtonTextActive: {
    color: '#0282F8',
    fontWeight: '600',
  },
  modalFooter: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  cancelButton: {
    backgroundColor: '#F3F4F6',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 8,
  },
  cancelButtonText: {
    color: '#374151',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    backgroundColor: '#0282F8',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveButtonDisabled: {
    backgroundColor: '#9CA3AF',
    opacity: 0.7,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF2F2',
    padding: 16,
    borderRadius: 12,
    gap: 8,
    marginBottom: 12,
  },
  deleteButtonText: {
    color: '#EF4444',
    fontSize: 16,
    fontWeight: '600',
  },
  editModalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
});

export default SavedPlacesScreen;