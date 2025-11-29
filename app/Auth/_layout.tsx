import { Stack } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from "react-native";
import 'react-native-reanimated';
import { useAuth } from '../../contexts/AuthContext';

export default function AuthLayout() {
  const { loading, user } = useAuth();

  // Show loading indicator while checking auth state
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0282F8" />
      </View>
    );
  }

  return (
    <Stack>
      <Stack.Screen name="signInScreen" options={{ headerShown: false }} />
      <Stack.Screen name="signUpScreen" options={{ headerShown: false }} />
      <Stack.Screen name="recoveryScreen" options={{ headerShown: false }} />
      {/* REMOVED: callback screen - it's now at root level */}
    </Stack>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'white',
  },
});