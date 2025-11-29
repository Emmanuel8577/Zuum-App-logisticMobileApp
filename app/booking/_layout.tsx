import { Stack } from 'expo-router';

export default function BookingLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="VehicleSelectionScreen" />
      <Stack.Screen name="DriverSelectionScreen" />
      <Stack.Screen name="BookingConfirmationScreen" />
      <Stack.Screen name="TripTrackingScreen" />
    </Stack>
  );
}