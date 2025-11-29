import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import React, { useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Image,
    Modal,
    SafeAreaView,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { useAuth } from "../../contexts/AuthContext";

const ProfileScreen: React.FC = () => {
  const { user, authUser, signOut, updateProfile } = useAuth();
  const [isUploading, setIsUploading] = useState(false);
  const [languageModalVisible, setLanguageModalVisible] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState("English");
  
  // Calendar states
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedTime, setSelectedTime] = useState(new Date());
  const [calendarModalVisible, setCalendarModalVisible] = useState(false);

  const handleSignOut = async () => {
    try {
      await signOut();
      router.replace("/Auth/signInScreen");
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  const navigateToSavedPlaces = () => {
    router.push("/saved-places");
  };

  // Calendar functions
  const handleCalendarPress = () => {
    setCalendarModalVisible(true);
  };

  const onDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setSelectedDate(selectedDate);
    }
  };

  const onTimeChange = (event: any, selectedTime?: Date) => {
    setShowTimePicker(false);
    if (selectedTime) {
      setSelectedTime(selectedTime);
    }
  };

  const showDatepicker = () => {
    setShowDatePicker(true);
  };

  const showTimepicker = () => {
    setShowTimePicker(true);
  };

  const confirmRideSchedule = () => {
    const formattedDate = selectedDate.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    
    const formattedTime = selectedTime.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });

    Alert.alert(
      "Ride Scheduled!",
      `Your ride is scheduled for:\n${formattedDate}\nat ${formattedTime}`,
      [
        {
          text: "OK",
          onPress: () => setCalendarModalVisible(false)
        }
      ]
    );
  };

  const formatDisplayDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const formatDisplayTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  // Get user display name from updated user data
  const getUserDisplayName = () => {
    if (user?.full_name) return user.full_name;
    if (authUser?.user_metadata?.full_name)
      return authUser.user_metadata.full_name;
    if (authUser?.user_metadata?.name) return authUser.user_metadata.name;
    if (authUser?.email) return authUser.email.split("@")[0];
    return "User";
  };

  // Get user email from updated user data
  const getUserEmail = () => {
    return user?.email || authUser?.email || "user@example.com";
  };

  // Get user phone from updated user data
  const getUserPhone = () => {
    return user?.phone || "Not set";
  };

  const navigateToPersonalInfo = () => {
    router.push("/personal-info");
  };

  const navigateToPaymentMethods = () => {
    router.push("/payment-methods");
  };

  const handleLanguageSelect = (language: string) => {
    setSelectedLanguage(language);
    setLanguageModalVisible(false);
    Alert.alert("Language Changed", `App language set to ${language}`);
  };

  const pickImage = async () => {
    try {
      const permissionResult =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert(
          "Permission Required",
          "Sorry, we need camera roll permissions to upload images."
        );
        return;
      }

      // First, pick image without cropping
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false, // No built-in cropping
        aspect: [1, 1],
        quality: 0.8,
        base64: false,
      });

      console.log("Image picker result:", result);

      if (!result.canceled && result.assets[0]) {
        // Now crop the image manually
        const croppedImage = await ImageManipulator.manipulateAsync(
          result.assets[0].uri,
          [
            {
              resize: { width: 500, height: 500 }, // Square resize
            },
            {
              crop: {
                originX: 0,
                originY: 0,
                width: 500,
                height: 500,
              },
            },
          ],
          { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
        );

        console.log("Cropped image:", croppedImage.uri);
        await uploadProfileImage(croppedImage.uri);
      }
    } catch (error) {
      console.error("Error picking image:", error);
      Alert.alert("Error", "Failed to pick image");
    }
  };

  const takePhoto = async () => {
    try {
      const permissionResult =
        await ImagePicker.requestCameraPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert(
          "Permission Required",
          "Sorry, we need camera permissions to take photos."
        );
        return;
      }

      // Take photo without built-in cropping
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: false, // No built-in cropping
        aspect: [1, 1],
        quality: 0.8,
        base64: false,
      });

      console.log("Camera result:", result);

      if (!result.canceled && result.assets[0]) {
        // Crop the photo manually
        const croppedImage = await ImageManipulator.manipulateAsync(
          result.assets[0].uri,
          [
            {
              resize: { width: 500, height: 500 },
            },
            {
              crop: {
                originX: 0,
                originY: 0,
                width: 500,
                height: 500,
              },
            },
          ],
          { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
        );

        console.log("Cropped photo:", croppedImage.uri);
        await uploadProfileImage(croppedImage.uri);
      }
    } catch (error) {
      console.error("Error taking photo:", error);
      Alert.alert("Error", "Failed to take photo");
    }
  };

  const uploadProfileImage = async (imageUri: string) => {
    if (!user) {
      Alert.alert("Error", "No user logged in");
      return;
    }

    setIsUploading(true);
    try {
      console.log("Starting upload for image:", imageUri);

      // For now, let's just update the local state to test if the image picker works
      // We'll handle the actual upload later

      // Convert file:// URI to a format that can be displayed
      // This is just for testing - the image will be lost on app restart
      const testAvatarUrl = imageUri;

      // Update user profile with the local image URI (temporary)
      const { error: updateError } = await updateProfile({
        avatar_url: testAvatarUrl,
      });

      if (updateError) {
        console.error("Error updating profile:", updateError);
        throw updateError;
      }

      Alert.alert(
        "Success",
        "Profile picture updated successfully! (Local test)"
      );
      console.log("Local profile picture updated:", testAvatarUrl);
    } catch (error: any) {
      console.error("Error in upload process:", error);
      Alert.alert(
        "Error",
        "Failed to update profile picture. Please try again."
      );
    } finally {
      setIsUploading(false);
    }
  };

  const showImagePickerOptions = () => {
    Alert.alert("Profile Picture", "Choose an option", [
      {
        text: "Take Photo",
        onPress: takePhoto,
      },
      {
        text: "Choose from Library",
        onPress: pickImage,
      },
      {
        text: "Cancel",
        style: "cancel",
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.avatarContainer}
            onPress={showImagePickerOptions}
            disabled={isUploading}
          >
            {user?.avatar_url ? (
              <Image
                source={{ uri: user.avatar_url }}
                style={styles.avatarImage}
              />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Ionicons name="person" size={40} color="#666" />
              </View>
            )}
            <View style={styles.cameraIcon}>
              {isUploading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Ionicons name="camera" size={16} color="#FFFFFF" />
              )}
            </View>
          </TouchableOpacity>
          <Text style={styles.userName}>{getUserDisplayName()}</Text>
          <Text style={styles.userEmail}>{getUserEmail()}</Text>
          <Text style={styles.userPhone}>{getUserPhone()}</Text>
          <Text style={styles.uploadHint}>Tap profile picture to change</Text>
        </View>

        {/* Menu Items */}
        <View style={styles.menuSection}>
          <TouchableOpacity
            style={styles.menuItem}
            onPress={navigateToPersonalInfo}
          >
            <Ionicons name="person-outline" size={24} color="#333" />
            <Text style={styles.menuText}>Personal Information</Text>
            <Ionicons name="chevron-forward" size={20} color="#999" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={navigateToPaymentMethods}
          >
            <Ionicons name="card-outline" size={24} color="#333" />
            <Text style={styles.menuText}>Payment Methods</Text>
            <Ionicons name="chevron-forward" size={20} color="#999" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={navigateToSavedPlaces}
          >
            <Ionicons name="location-outline" size={24} color="#333" />
            <Text style={styles.menuText}>Saved Places</Text>
            <Ionicons name="chevron-forward" size={20} color="#999" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuItem}>
            <Ionicons name="navigate-outline" size={24} color="#333" />
            <Text style={styles.menuText}>Enter your location</Text>
            <Ionicons name="chevron-forward" size={20} color="#999" />
          </TouchableOpacity>

          {/* Languages Menu Item */}
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => setLanguageModalVisible(true)}
          >
            <Ionicons name="language-outline" size={24} color="#333" />
            <Text style={styles.menuText}>Languages</Text>
            <View style={styles.languageSelection}>
              <Text style={styles.selectedLanguageText}>
                {selectedLanguage}
              </Text>
              <Ionicons name="chevron-forward" size={20} color="#999" />
            </View>
          </TouchableOpacity>

          {/* Calendar Menu Item */}
          <TouchableOpacity
            style={styles.menuItem}
            onPress={handleCalendarPress}
          >
            <Ionicons name="calendar-outline" size={24} color="#333" />
            <Text style={styles.menuText}>Schedule Ride</Text>
            <Ionicons name="chevron-forward" size={20} color="#999" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuItem}>
            <Ionicons name="help-circle-outline" size={24} color="#333" />
            <Text style={styles.menuText}>Help & Support</Text>
            <Ionicons name="chevron-forward" size={20} color="#999" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuItem}>
            <Ionicons name="shield-checkmark-outline" size={24} color="#333" />
            <Text style={styles.menuText}>Privacy & Security</Text>
            <Ionicons name="chevron-forward" size={20} color="#999" />
          </TouchableOpacity>
        </View>

        {/* Sign Out Button */}
        <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
          <Ionicons name="log-out-outline" size={24} color="#EF4444" />
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.deleteButton}>
          <Ionicons name="trash-outline" size={24} color="#b61212" />
          <Text style={styles.deleteText}>Delete Account</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Language Selection Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={languageModalVisible}
        onRequestClose={() => setLanguageModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Language</Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setLanguageModalVisible(false)}
              >
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <View style={styles.languageOptions}>
              <TouchableOpacity
                style={[
                  styles.languageOption,
                  selectedLanguage === "English" &&
                    styles.selectedLanguageOption,
                ]}
                onPress={() => handleLanguageSelect("English")}
              >
                <Text
                  style={[
                    styles.languageOptionText,
                    selectedLanguage === "English" &&
                      styles.selectedLanguageOptionText,
                  ]}
                >
                  English
                </Text>
                {selectedLanguage === "English" && (
                  <Ionicons name="checkmark" size={20} color="#0282F8" />
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.languageOption,
                  selectedLanguage === "Hausa" && styles.selectedLanguageOption,
                ]}
                onPress={() => handleLanguageSelect("Hausa")}
              >
                <Text
                  style={[
                    styles.languageOptionText,
                    selectedLanguage === "Hausa" &&
                      styles.selectedLanguageOptionText,
                  ]}
                >
                  Hausa
                </Text>
                {selectedLanguage === "Hausa" && (
                  <Ionicons name="checkmark" size={20} color="#0282F8" />
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.languageOption,
                  selectedLanguage === "Kanuri" &&
                    styles.selectedLanguageOption,
                ]}
                onPress={() => handleLanguageSelect("Kanuri")}
              >
                <Text
                  style={[
                    styles.languageOptionText,
                    selectedLanguage === "Kanuri" &&
                      styles.selectedLanguageOptionText,
                  ]}
                >
                  Kanuri
                </Text>
                {selectedLanguage === "Kanuri" && (
                  <Ionicons name="checkmark" size={20} color="#0282F8" />
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Calendar/Date Time Picker Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={calendarModalVisible}
        onRequestClose={() => setCalendarModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.calendarModalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Schedule Your Ride</Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setCalendarModalVisible(false)}
              >
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <View style={styles.calendarContent}>
              {/* Date Selection */}
              <View style={styles.dateTimeSection}>
                <Text style={styles.sectionLabel}>Select Date</Text>
                <TouchableOpacity 
                  style={styles.dateTimeButton}
                  onPress={showDatepicker}
                >
                  <Ionicons name="calendar" size={20} color="#0282F8" />
                  <Text style={styles.dateTimeText}>
                    {formatDisplayDate(selectedDate)}
                  </Text>
                  <Ionicons name="chevron-down" size={16} color="#666" />
                </TouchableOpacity>
              </View>

              {/* Time Selection */}
              <View style={styles.dateTimeSection}>
                <Text style={styles.sectionLabel}>Select Time</Text>
                <TouchableOpacity 
                  style={styles.dateTimeButton}
                  onPress={showTimepicker}
                >
                  <Ionicons name="time" size={20} color="#0282F8" />
                  <Text style={styles.dateTimeText}>
                    {formatDisplayTime(selectedTime)}
                  </Text>
                  <Ionicons name="chevron-down" size={16} color="#666" />
                </TouchableOpacity>
              </View>

              {/* Selected Schedule Summary */}
              <View style={styles.scheduleSummary}>
                <Text style={styles.summaryTitle}>Your Ride Schedule:</Text>
                <Text style={styles.summaryText}>
                  {formatDisplayDate(selectedDate)} at {formatDisplayTime(selectedTime)}
                </Text>
              </View>

              {/* Confirm Button */}
              <TouchableOpacity 
                style={styles.confirmButton}
                onPress={confirmRideSchedule}
              >
                <Text style={styles.confirmButtonText}>Confirm Ride Schedule</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Date Picker */}
      {showDatePicker && (
        <DateTimePicker
          value={selectedDate}
          mode="date"
          display="default"
          onChange={onDateChange}
          minimumDate={new Date()}
        />
      )}

      {/* Time Picker */}
      {showTimePicker && (
        <DateTimePicker
          value={selectedTime}
          mode="time"
          display="default"
          onChange={onTimeChange}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  content: {
    flex: 1,
  },
  header: {
    alignItems: "center",
    paddingVertical: 32,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  avatarContainer: {
    marginBottom: 16,
    position: "relative",
  },
  avatarImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
  },
  avatarPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
  },
  cameraIcon: {
    position: "absolute",
    bottom: 0,
    right: 0,
    backgroundColor: "#0282F8",
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "#FFFFFF",
  },
  userName: {
    fontSize: 24,
    fontWeight: "600",
    color: "#1F2937",
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 16,
    color: "#6B7280",
    marginBottom: 2,
  },
  userPhone: {
    fontSize: 14,
    color: "#9CA3AF",
    marginBottom: 8,
  },
  uploadHint: {
    fontSize: 12,
    color: "#6B7280",
    fontStyle: "italic",
  },
  menuSection: {
    paddingVertical: 16,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  menuText: {
    flex: 1,
    fontSize: 16,
    color: "#374151",
    marginLeft: 12,
  },
  languageSelection: {
    flexDirection: "row",
    alignItems: "center",
  },
  selectedLanguageText: {
    fontSize: 14,
    color: "#6B7280",
    marginRight: 8,
  },
  signOutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    margin: 20,
    marginBottom: 12,
    paddingVertical: 16,
    backgroundColor: "#FEF2F2",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  signOutText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#EF4444",
    marginLeft: 8,
  },
  deleteButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 20,
    marginBottom: 20,
    paddingVertical: 16,
    backgroundColor: "#FEF2F2",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  deleteText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#b61212",
    marginLeft: 8,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 34,
    maxHeight: "50%",
  },
  calendarModalContent: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 34,
    maxHeight: "80%",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1F2937",
  },
  closeButton: {
    padding: 4,
  },
  languageOptions: {
    padding: 20,
  },
  languageOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  selectedLanguageOption: {
    backgroundColor: "#F0F9FF",
    borderWidth: 1,
    borderColor: "#0282F8",
  },
  languageOptionText: {
    fontSize: 16,
    color: "#374151",
  },
  selectedLanguageOptionText: {
    color: "#0282F8",
    fontWeight: "500",
  },
  // Calendar Styles
  calendarContent: {
    padding: 20,
  },
  dateTimeSection: {
    marginBottom: 24,
  },
  sectionLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 8,
  },
  dateTimeButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F9FAFB",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  dateTimeText: {
    flex: 1,
    fontSize: 16,
    color: "#374151",
    marginLeft: 12,
  },
  scheduleSummary: {
    backgroundColor: "#F0F9FF",
    padding: 16,
    borderRadius: 8,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "#BAE6FD",
  },
  summaryTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#0369A1",
    marginBottom: 4,
  },
  summaryText: {
    fontSize: 16,
    color: "#0C4A6E",
    fontWeight: "500",
  },
  confirmButton: {
    backgroundColor: "#0282F8",
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: "center",
  },
  confirmButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
});

export default ProfileScreen;