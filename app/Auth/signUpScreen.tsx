import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useAuth } from '../../contexts/AuthContext';

const SignUpScreen: React.FC = () => {
  // Use the consistent naming from our AuthContext
  const { signUp, signInWithGoogle, loading: authLoading } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [localLoading, setLocalLoading] = useState(false);
  const [isDriver, setIsDriver] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Combined loading state
  const isLoading = localLoading || authLoading;

  const handleSignUp = async () => {
    if (!email || !password || !confirmPassword || !fullName) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }

    setLocalLoading(true);
    try {
      // Save user type preference before the request
      await AsyncStorage.setItem('userType', isDriver ? 'driver' : 'passenger');

      const { error } = await signUp(email, password, fullName);

      if (error) {
        Alert.alert('Registration Failed', error.message || 'Something went wrong');
      } else {
        // Success: Supabase sends a confirmation email by default.
        // The onAuthStateChange in AuthContext will handle navigation once verified.
        Alert.alert('Success', 'Please check your email to confirm your account.');
        router.replace('/Auth/signInScreen');
      }
    } catch (err: any) {
      Alert.alert('Registration Failed', 'An unexpected error occurred');
    } finally {
      setLocalLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    try {
      // Save user type preference before redirecting to browser
      await AsyncStorage.setItem('userType', isDriver ? 'driver' : 'passenger');
      await signInWithGoogle();
      // Navigation is handled globally by AuthContext upon return
    } catch (err: any) {
      Alert.alert('Google Sign Up Failed', err.message || 'An unexpected error occurred');
    }
  };

  return (
    <KeyboardAvoidingView 
      style={styles.keyboardContainer}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView 
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Join Zuum Today</Text>
        
        <View style={styles.userTypeContainer}>
          <TouchableOpacity
            style={[styles.userTypeButton, !isDriver && styles.selectedUserType]}
            onPress={() => setIsDriver(false)}
          >
            <Text style={[styles.userTypeText, !isDriver && styles.selectedUserTypeText]}>Passenger</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.userTypeButton, isDriver && styles.selectedUserType]}
            onPress={() => setIsDriver(true)}
          >
            <Text style={[styles.userTypeText, isDriver && styles.selectedUserTypeText]}>Driver</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity 
          style={[styles.googleButton, isLoading && styles.buttonDisabled]} 
          onPress={handleGoogleSignUp}
          disabled={isLoading}
        >
          <Image 
            source={{ uri: 'https://developers.google.com/identity/images/g-logo.png' }}
            style={styles.googleIcon}
          />
          <Text style={styles.googleButtonText}>
            {isLoading ? 'Processing...' : 'Continue with Google'}
          </Text>
        </TouchableOpacity>

        <View style={styles.dividerContainer}>
          <div style={styles.dividerLine} />
          <Text style={styles.dividerText}>or</Text>
          <div style={styles.dividerLine} />
        </View>

        <TextInput
          style={styles.input}
          placeholder="Full Name"
          value={fullName}
          onChangeText={setFullName}
          autoCapitalize="words"
          editable={!isLoading}
        />

        <TextInput
          style={styles.input}
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          editable={!isLoading}
        />
        
        <View style={styles.passwordContainer}>
          <TextInput
            style={styles.passwordInput}
            placeholder="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            editable={!isLoading}
          />
          <TouchableOpacity style={styles.eyeIcon} onPress={() => setShowPassword(!showPassword)}>
            <Ionicons name={showPassword ? "eye" : "eye-off"} size={24} color="#666" />
          </TouchableOpacity>
        </View>

        <View style={styles.passwordContainer}>
          <TextInput
            style={styles.passwordInput}
            placeholder="Confirm Password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry={!showConfirmPassword}
            editable={!isLoading}
          />
          <TouchableOpacity style={styles.eyeIcon} onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
            <Ionicons name={showConfirmPassword ? "eye" : "eye-off"} size={24} color="#666" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.button, isLoading && styles.buttonDisabled]}
          onPress={handleSignUp}
          disabled={isLoading}
        >
          <Text style={styles.buttonText}>
            {isLoading ? 'Creating Account...' : `Sign Up as ${isDriver ? 'Driver' : 'Passenger'}`}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push('/Auth/signInScreen')}>
          <Text style={styles.linkText}>Already have an account? Sign In</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

// ... Styles remain the same as your provided code ...
const styles = StyleSheet.create({
  keyboardContainer: { flex: 1, backgroundColor: '#fff' },
  container: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 30, paddingVertical: 20 },
  title: { fontSize: 28, fontWeight: 'bold', textAlign: 'center', marginBottom: 30, color: '#333' },
  userTypeContainer: { flexDirection: 'row', marginBottom: 30, backgroundColor: '#f5f5f5', borderRadius: 10, padding: 4 },
  userTypeButton: { flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: 8 },
  selectedUserType: { backgroundColor: '#0282F8' },
  userTypeText: { fontSize: 16, fontWeight: '500', color: '#666' },
  selectedUserTypeText: { color: 'white' },
  googleButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#ddd', borderRadius: 10, paddingVertical: 12, marginBottom: 20 },
  googleIcon: { width: 20, height: 20, marginRight: 12 },
  googleButtonText: { fontSize: 16, fontWeight: '500', color: '#333' },
  dividerContainer: { flexDirection: 'row', alignItems: 'center', marginVertical: 20 },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#ddd' },
  dividerText: { marginHorizontal: 15, color: '#666', fontSize: 14 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 12, fontSize: 16, marginBottom: 15, backgroundColor: '#f9f9f9' },
  passwordContainer: { position: 'relative', marginBottom: 15 },
  passwordInput: { borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 12, fontSize: 16, backgroundColor: '#f9f9f9', paddingRight: 50 },
  eyeIcon: { position: 'absolute', right: 15, top: 12 },
  button: { backgroundColor: '#0282F8', borderRadius: 10, paddingVertical: 15, marginTop: 10 },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', textAlign: 'center', fontSize: 16, fontWeight: 'bold' },
  linkText: { textAlign: 'center', color: '#0282F8', fontSize: 14, marginTop: 20, textDecorationLine: 'underline' },
});

export default SignUpScreen;