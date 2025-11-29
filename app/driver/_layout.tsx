import { Stack } from 'expo-router';
import React from 'react';

export default function DriverLayout() {
  return (
    <Stack>
      <Stack.Screen 
        name="onboarding" 
        options={{ 
          title: 'Driver Registration',
          headerShown: false 
        }} 
      />
      <Stack.Screen 
        name="dashboard" 
        options={{ 
          title: 'Driver Dashboard',
          headerShown: false 
        }} 
      />
      <Stack.Screen 
        name="vehicleInfo" 
        options={{ 
          title: 'Vehicle Information',
          headerShown: false 
        }} 
      />
      <Stack.Screen 
        name="documentsUpload" 
        options={{ 
          title: 'Upload Documents',
          headerShown: false 
        }} 
      />
    </Stack>
  );
}