// app/_layout.tsx - Simplified version
import { Stack } from "expo-router";
import { StatusBar } from 'expo-status-bar';
import React from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "react-native-reanimated";
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from "../contexts/AuthContext";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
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
          </Stack>
        </AuthProvider>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}