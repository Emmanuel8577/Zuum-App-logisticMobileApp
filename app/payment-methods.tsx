import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
    Alert,
    KeyboardAvoidingView,
    Platform,
    SafeAreaView,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { useAuth } from "../contexts/AuthContext";

// Update the Card interface to match database fields
interface Card {
  id: string;
  last4: string;
  brand: string;
  expiry_month: string;
  expiry_year: string;
  is_default: boolean;
}

const PaymentMethodsScreen: React.FC = () => {
  const { user, addCard, getCards, setDefaultCard, removeCard } = useAuth();
  const [cards, setCards] = useState<Card[]>([]);
  const [isAddingCard, setIsAddingCard] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingCards, setIsLoadingCards] = useState(true);

  const [cardData, setCardData] = useState({
    cardNumber: "",
    expiryDate: "",
    cvv: "",
    cardholderName: "",
  });

  // Load cards from database on component mount
  useEffect(() => {
    loadCards();
  }, []);

  const loadCards = async () => {
    try {
      setIsLoadingCards(true);
      const { data, error } = await getCards();

      if (error) {
        console.error("Error loading cards:", error);
        Alert.alert("Error", "Failed to load saved cards");
        return;
      }

      if (data) {
        setCards(data);
      }
    } catch (error) {
      console.error("Error loading cards:", error);
    } finally {
      setIsLoadingCards(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setCardData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const formatCardNumber = (value: string) => {
    const cleaned = value.replace(/\s+/g, "").replace(/[^0-9]/gi, "");
    const matches = cleaned.match(/\d{4,16}/g);
    const match = matches ? matches[0] : "";
    const parts = [];

    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }

    return parts.length ? parts.join(" ") : cleaned;
  };

  const formatExpiryDate = (value: string) => {
    const cleaned = value.replace(/\s+/g, "").replace(/[^0-9]/gi, "");
    if (cleaned.length >= 2) {
      return `${cleaned.substring(0, 2)}/${cleaned.substring(2, 4)}`;
    }
    return cleaned;
  };

  const handleAddCard = async () => {
    if (
      !cardData.cardNumber ||
      !cardData.expiryDate ||
      !cardData.cvv ||
      !cardData.cardholderName
    ) {
      Alert.alert("Error", "Please fill in all card details");
      return;
    }

    if (cardData.cardNumber.replace(/\s/g, "").length !== 16) {
      Alert.alert("Error", "Please enter a valid 16-digit card number");
      return;
    }

    if (cardData.cvv.length !== 3) {
      Alert.alert("Error", "Please enter a valid 3-digit CVV");
      return;
    }

    // Validate expiry date and extract month/year
    const [month, year] = cardData.expiryDate.split("/");
    const currentYear = new Date().getFullYear() % 100;
    const currentMonth = new Date().getMonth() + 1;

    if (!month || !year || month.length !== 2 || year.length !== 2) {
      Alert.alert("Error", "Please enter a valid expiry date (MM/YY)");
      return;
    }

    const expiryMonth = parseInt(month);
    const expiryYear = parseInt(year);

    if (expiryMonth < 1 || expiryMonth > 12) {
      Alert.alert("Error", "Please enter a valid month (01-12)");
      return;
    }

    if (
      expiryYear < currentYear ||
      (expiryYear === currentYear && expiryMonth < currentMonth)
    ) {
      Alert.alert("Error", "Card has expired");
      return;
    }

    setIsLoading(true);
    try {
      const cardToSave = {
        last4: cardData.cardNumber.slice(-4),
        brand: getCardBrand(cardData.cardNumber),
        expiry_month: month, // Now month and year are accessible
        expiry_year: `20${year}`, // Now month and year are accessible
        is_default: cards.length === 0,
      };

      const { data: savedCard, error } = await addCard(cardToSave);

      if (error) {
        // Show specific error message for table not found
        if (error.message?.includes("Payment system is not configured")) {
          Alert.alert(
            "System Error",
            "Payment system is temporarily unavailable. Please try again later."
          );
        } else {
          Alert.alert(
            "Error",
            error.message || "Failed to add card. Please try again."
          );
        }
        return;
      }

      if (savedCard) {
        setCards((prev) => [...prev, savedCard]);
        setCardData({
          cardNumber: "",
          expiryDate: "",
          cvv: "",
          cardholderName: "",
        });
        setIsAddingCard(false);
        Alert.alert("Success", "Card added successfully");
      }
    } catch (error: any) {
      console.error("Error adding card:", error);
      Alert.alert("Error", "An unexpected error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };
  const getCardBrand = (cardNumber: string): string => {
    const cleaned = cardNumber.replace(/\s/g, "");

    if (/^4/.test(cleaned)) return "Visa";
    if (/^5[1-5]/.test(cleaned)) return "Mastercard";
    if (/^3[47]/.test(cleaned)) return "American Express";
    if (/^6(?:011|5)/.test(cleaned)) return "Discover";

    return "Card";
  };

  const handleSetDefaultCard = async (cardId: string) => {
    try {
      const { error } = await setDefaultCard(cardId);

      if (error) {
        Alert.alert("Error", "Failed to set default card");
        return;
      }

      // Update local state
      setCards((prev) =>
        prev.map((card) => ({
          ...card,
          is_default: card.id === cardId,
        }))
      );

      Alert.alert("Success", "Default card updated");
    } catch (error) {
      console.error("Error setting default card:", error);
      Alert.alert("Error", "Failed to set default card");
    }
  };

  const handleRemoveCard = async (cardId: string) => {
    Alert.alert("Remove Card", "Are you sure you want to remove this card?", [
      {
        text: "Cancel",
        style: "cancel",
      },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          try {
            const { error } = await removeCard(cardId);

            if (error) {
              Alert.alert("Error", "Failed to remove card");
              return;
            }

            // Update local state
            setCards((prev) => {
              const filtered = prev.filter((card) => card.id !== cardId);
              // If we removed the default card and there are other cards, set the first one as default
              if (
                filtered.length > 0 &&
                !filtered.some((card) => card.is_default)
              ) {
                // Update the first card as default in database
                handleSetDefaultCard(filtered[0].id);
              }
              return filtered;
            });

            Alert.alert("Success", "Card removed successfully");
          } catch (error) {
            console.error("Error removing card:", error);
            Alert.alert("Error", "Failed to remove card");
          }
        },
      },
    ]);
  };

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
        <Text style={styles.headerTitle}>Payment Methods</Text>
        <View style={styles.headerRight} />
      </View>

      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Saved Cards */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Saved Cards</Text>

            {isLoadingCards ? (
              <View style={styles.loadingContainer}>
                <Text>Loading cards...</Text>
              </View>
            ) : cards.length > 0 ? (
              cards.map((card) => (
                <View key={card.id} style={styles.cardItem}>
                  <View style={styles.cardInfo}>
                    <View style={styles.cardHeader}>
                      <Ionicons
                        name="card"
                        size={24}
                        color="#0282F8"
                        style={styles.cardIcon}
                      />
                      <Text style={styles.cardBrand}>{card.brand}</Text>
                      {card.is_default && (
                        <View style={styles.defaultBadge}>
                          <Text style={styles.defaultBadgeText}>Default</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.cardNumber}>
                      •••• •••• •••• {card.last4}
                    </Text>
                    <Text style={styles.cardExpiry}>
                      Expires {card.expiry_month}/{card.expiry_year.slice(-2)}
                    </Text>
                  </View>

                  <View style={styles.cardActions}>
                    {!card.is_default && (
                      <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() => handleSetDefaultCard(card.id)}
                      >
                        <Text style={styles.actionText}>Set Default</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      style={[styles.actionButton, styles.removeButton]}
                      onPress={() => handleRemoveCard(card.id)}
                    >
                      <Text style={styles.removeText}>Remove</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="card-outline" size={48} color="#9CA3AF" />
                <Text style={styles.emptyStateText}>No saved cards</Text>
                <Text style={styles.emptyStateSubtext}>
                  Add a card to make payments faster
                </Text>
              </View>
            )}
          </View>

          {/* Add New Card Form */}
          {isAddingCard ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Add New Card</Text>

              <View style={styles.form}>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Cardholder Name</Text>
                  <TextInput
                    style={styles.input}
                    value={cardData.cardholderName}
                    onChangeText={(value) =>
                      handleInputChange("cardholderName", value)
                    }
                    placeholder="John Doe"
                    placeholderTextColor="#9CA3AF"
                    autoCapitalize="words"
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Card Number</Text>
                  <TextInput
                    style={styles.input}
                    value={cardData.cardNumber}
                    onChangeText={(value) =>
                      handleInputChange("cardNumber", formatCardNumber(value))
                    }
                    placeholder="1234 5678 9012 3456"
                    placeholderTextColor="#9CA3AF"
                    keyboardType="numeric"
                    maxLength={19}
                  />
                </View>

                <View style={styles.row}>
                  <View style={[styles.inputGroup, styles.halfInput]}>
                    <Text style={styles.label}>Expiry Date</Text>
                    <TextInput
                      style={styles.input}
                      value={cardData.expiryDate}
                      onChangeText={(value) =>
                        handleInputChange("expiryDate", formatExpiryDate(value))
                      }
                      placeholder="MM/YY"
                      placeholderTextColor="#9CA3AF"
                      keyboardType="numeric"
                      maxLength={5}
                    />
                  </View>

                  <View style={[styles.inputGroup, styles.halfInput]}>
                    <Text style={styles.label}>CVV</Text>
                    <TextInput
                      style={styles.input}
                      value={cardData.cvv}
                      onChangeText={(value) =>
                        handleInputChange("cvv", value.replace(/[^0-9]/g, ""))
                      }
                      placeholder="123"
                      placeholderTextColor="#9CA3AF"
                      keyboardType="numeric"
                      maxLength={3}
                      secureTextEntry
                    />
                  </View>
                </View>

                <View style={styles.buttonGroup}>
                  <TouchableOpacity
                    style={[styles.button, styles.cancelButton]}
                    onPress={() => setIsAddingCard(false)}
                    disabled={isLoading}
                  >
                    <Text style={styles.cancelButtonText}>Cancel</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.button,
                      styles.saveButton,
                      isLoading && styles.saveButtonDisabled,
                    ]}
                    onPress={handleAddCard}
                    disabled={isLoading}
                  >
                    <Text style={styles.saveButtonText}>
                      {isLoading ? "Adding..." : "Add Card"}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ) : (
            /* Add Card Button */
            <View style={styles.section}>
              <TouchableOpacity
                style={styles.addCardButton}
                onPress={() => setIsAddingCard(true)}
              >
                <Ionicons name="add-circle-outline" size={24} color="#0282F8" />
                <Text style={styles.addCardText}>Add New Card</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Security Note */}
          <View style={styles.securityNote}>
            <Ionicons name="shield-checkmark" size={16} color="#6B7280" />
            <Text style={styles.securityText}>
              Your payment information is secure and encrypted
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 78,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
    backgroundColor: "#FFFFFF",
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1F2937",
  },
  headerRight: {
    width: 40,
  },
  keyboardAvoid: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1F2937",
    marginBottom: 16,
  },
  cardItem: {
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  cardInfo: {
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  cardIcon: {
    marginRight: 8,
  },
  cardBrand: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1F2937",
    marginRight: 8,
  },
  defaultBadge: {
    backgroundColor: "#0282F8",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  defaultBadgeText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "500",
  },
  cardNumber: {
    fontSize: 16,
    color: "#374151",
    marginBottom: 4,
  },
  cardExpiry: {
    fontSize: 14,
    color: "#6B7280",
  },
  cardActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 12,
  },
  actionButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#D1D5DB",
  },
  actionText: {
    fontSize: 14,
    color: "#374151",
    fontWeight: "500",
  },
  removeButton: {
    borderColor: "#EF4444",
  },
  removeText: {
    fontSize: 14,
    color: "#EF4444",
    fontWeight: "500",
  },
  form: {
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: "#FFFFFF",
    color: "#1F2937",
  },
  row: {
    flexDirection: "row",
    gap: 12,
  },
  halfInput: {
    flex: 1,
  },
  buttonGroup: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  cancelButton: {
    backgroundColor: "#F3F4F6",
    borderWidth: 1,
    borderColor: "#D1D5DB",
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#374151",
  },
  saveButton: {
    backgroundColor: "#0282F8",
  },
  saveButtonDisabled: {
    backgroundColor: "#9CA3AF",
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  addCardButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F9FAFB",
    borderWidth: 2,
    borderColor: "#E5E7EB",
    borderStyle: "dashed",
    borderRadius: 12,
    padding: 20,
    gap: 8,
  },
  addCardText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#0282F8",
  },
  securityNote: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 24,
    padding: 16,
    backgroundColor: "#F9FAFB",
    borderRadius: 8,
  },
  securityText: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
  },
  loadingContainer: {
    alignItems: "center",
    padding: 20,
  },
  emptyState: {
    alignItems: "center",
    padding: 40,
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderStyle: "dashed",
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#374151",
    marginTop: 12,
    marginBottom: 4,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
  },
});

export default PaymentMethodsScreen;
