// app/(driver-tabs)/earnings.tsx
import { StyleSheet, Text, View } from 'react-native';

export default function EarningsScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Earnings</Text>
      <View style={styles.earningsCard}>
        <Text style={styles.earningsLabel}>Today&apos;s Earnings</Text>
        <Text style={styles.earningsAmount}>$127.50</Text>
      </View>
      <View style={styles.earningsCard}>
        <Text style={styles.earningsLabel}>This Week</Text>
        <Text style={styles.earningsAmount}>$845.75</Text>
      </View>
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
  earningsCard: {
    backgroundColor: '#f8f9fa',
    padding: 20,
    borderRadius: 12,
    marginBottom: 15,
    alignItems: 'center',
  },
  earningsLabel: {
    fontSize: 16,
    color: '#666',
    marginBottom: 5,
  },
  earningsAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#0282F8',
  },
});