import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useState } from 'react';
import { Alert, Image, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../../contexts/AuthContext';

export default function SignInScreen() {
  const { signInWithGoogle, signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isDriver, setIsDriver] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    try {
      setLoading(true);
      await AsyncStorage.setItem('userType', isDriver ? 'driver' : 'passenger');
      await signInWithGoogle();
    } catch (e: any) {
      Alert.alert("Login Failed", e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Zuum</Text>
      
      <View style={styles.tabContainer}>
        <TouchableOpacity onPress={() => setIsDriver(false)} style={[styles.tab, !isDriver && styles.activeTab]}>
          <Text style={!isDriver ? styles.activeText : {}}>Passenger</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setIsDriver(true)} style={[styles.tab, isDriver && styles.activeTab]}>
          <Text style={isDriver ? styles.activeText : {}}>Driver</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.googleBtn} onPress={handleGoogleSignIn} disabled={loading}>
        <Image source={{ uri: 'https://developers.google.com/identity/images/g-logo.png' }} style={styles.icon} />
        <Text>Continue with Google</Text>
      </TouchableOpacity>

      <TextInput placeholder="Email" style={styles.input} value={email} onChangeText={setEmail} />
      <TextInput placeholder="Password" style={styles.input} value={password} onChangeText={setPassword} secureTextEntry />

      <TouchableOpacity style={styles.mainBtn} onPress={() => signIn(email, password)}>
        <Text style={styles.btnText}>Sign In</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 30, justifyContent: 'center', backgroundColor: '#fff' },
  title: { fontSize: 32, fontWeight: 'bold', textAlign: 'center', marginBottom: 40 },
  tabContainer: { flexDirection: 'row', backgroundColor: '#f0f0f0', borderRadius: 10, marginBottom: 20 },
  tab: { flex: 1, padding: 15, alignItems: 'center' },
  activeTab: { backgroundColor: '#0282F8', borderRadius: 10 },
  activeText: { color: '#fff', fontWeight: 'bold' },
  googleBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderColor: '#ddd', padding: 15, borderRadius: 10, marginBottom: 20, borderWidth: 1 },
  icon: { width: 20, height: 20, marginRight: 10 },
  input: { backgroundColor: '#f9f9f9', padding: 15, borderRadius: 10, marginBottom: 15, borderWidth: 1, borderColor: '#eee' },
  mainBtn: { backgroundColor: '#0282F8', padding: 18, borderRadius: 10, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 }
});