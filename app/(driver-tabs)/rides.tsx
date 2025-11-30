// app/(driver-tabs)/rides.tsx
import { FlatList, StyleSheet, Text, View } from 'react-native';

const rides = [
  { id: '1', from: 'Downtown', to: 'Airport', fare: '$25.00', time: '10:30 AM' },
  { id: '2', from: 'University', to: 'Mall', fare: '$18.50', time: '2:15 PM' },
];

export default function RidesScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>My Rides</Text>
      <FlatList
        data={rides}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.rideCard}>
            <Text style={styles.rideRoute}>{item.from} → {item.to}</Text>
            <Text style={styles.rideDetails}>{item.time} • {item.fare}</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#333',
  },
  rideCard: {
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#0282F8',
  },
  rideRoute: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  rideDetails: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
});