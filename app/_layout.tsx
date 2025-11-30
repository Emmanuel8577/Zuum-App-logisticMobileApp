// app/_layout.tsx - ONLY fix the layout structure
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "react-native-reanimated";
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from "../contexts/AuthContext";



function LoadingScreen({ message }: { message: string }) {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#2196F3" }}>
      <ActivityIndicator size="large" color="white" />
      <Text style={{ color: "white", marginTop: 16, fontSize: 16 }}>{message}</Text>
    </View>
  );
}

function AppContent() {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingScreen message="Checking authentication..." />;
  }

  return (
      <AuthProvider>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="SplashScreen" />
        <Stack.Screen name="callback" />
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="payment-methods" />
        <Stack.Screen name="personal-info" />
        <Stack.Screen name="saved-places" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="(driver-tabs)" />
        <Stack.Screen name="Auth" />
        <Stack.Screen name="booking" />
        <Stack.Screen name="chat/chatScreen" />
        <Stack.Screen name="driver" />
        <Stack.Screen name="home/homeScreen" />
        <Stack.Screen name="services/DropOffLocationScreen" />
        <Stack.Screen name="services/ManualLocationScreen" />
        <Stack.Screen name="+not-found" />
      </Stack>
    </AuthProvider>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts({
    SpaceMono: require("../assets/fonts/SpaceMono-Regular.ttf"),
  });

  const [appReady, setAppReady] = useState(false);

  useEffect(() => {
    const initializeApp = async () => {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      setAppReady(true);
    };
    initializeApp();
  }, []);

  if (!loaded || !appReady) {
    return <LoadingScreen message={!loaded ? "Loading fonts..." : "Initializing app..."} />;
  }

  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}