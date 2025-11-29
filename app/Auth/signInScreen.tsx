import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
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

const SignInScreen: React.FC = () => {
  const { signIn, signInWithGoogle, loading } = useAuth(); // Added loading here
  
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isDriver, setIsDriver] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);

  // Load user type preference
  useEffect(() => {
    loadUserTypePreference();
  }, []);

  const loadUserTypePreference = async () => {
    try {
      const storedUserType = await AsyncStorage.getItem('userType');
      if (storedUserType === 'driver') {
        setIsDriver(true);
      }
    } catch (error) {
      console.log('No stored user type preference');
    }
  };

  const handleSignIn = async (): Promise<void> => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setIsLoading(true);
    try {
      const { error } = await signIn(email, password);

      if (error) {
        Alert.alert('Sign In Failed', error.message || 'Invalid credentials');
      } else {
        // Store user type preference
        await AsyncStorage.setItem('userType', isDriver ? 'driver' : 'passenger');
        
        // Navigate based on user type
        if (isDriver) {
          router.replace('/(driver-tabs)/dashboard');
        } else {
          router.replace('/(tabs)/home');
        }
      }
    } catch (err: any) {
      Alert.alert('Sign In Failed', 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async (): Promise<void> => {
    try {
      const { error, success } = await signInWithGoogle();

      if (error) {
        Alert.alert('Google Sign In Failed', error.message || 'Failed to sign in with Google');
      } else if (success) {
        // Store user type preference
        await AsyncStorage.setItem('userType', isDriver ? 'driver' : 'passenger');
        
        // Google sign in will automatically redirect through auth state change
      }
    } catch (err: any) {
      Alert.alert('Google Sign In Failed', 'An unexpected error occurred');
    }
  };

  const handleDriverOnboarding = () => {
    router.push('/driver/onboarding');
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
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
      <Text style={styles.title}>Welcome Back to Zuum</Text>
      
      {/* User Type Selection */}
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

      {/* Google Sign In Button */}
      <TouchableOpacity 
        style={[styles.googleButton, loading && styles.buttonDisabled]} 
        onPress={handleGoogleSignIn}
        disabled={loading}
      >
        <Image 
          source={{ uri: 'https://developers.google.com/identity/images/g-logo.png' }}
          style={styles.googleIcon}
        />
        <Text style={styles.googleButtonText}>
          {loading ? 'Signing In...' : 'Continue with Google'}
        </Text>
      </TouchableOpacity>

      {/* Divider */}
      <View style={styles.dividerContainer}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>or</Text>
        <View style={styles.dividerLine} />
      </View>
      
      <TextInput
        style={styles.input}
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
      />
      
      {/* Password Input with Eye Toggle */}
      <View style={styles.passwordContainer}>
        <TextInput
          style={styles.passwordInput}
          placeholder="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          autoCorrect={false}
          textContentType="password"
          returnKeyType="done"
          onSubmitEditing={handleSignIn}
        />
        <TouchableOpacity 
          style={styles.eyeIcon}
          onPress={togglePasswordVisibility}
        >
          <Ionicons 
            name={showPassword ? "eye" : "eye-off"} 
            size={24} 
            color="#666" 
          />
        </TouchableOpacity>
      </View>
      
      <TouchableOpacity 
        style={[styles.button, isLoading && styles.buttonDisabled]} 
        onPress={handleSignIn}
        disabled={isLoading}
      >
        <Text style={styles.buttonText}>
          {isLoading ? 'Signing In...' : `Sign In as ${isDriver ? 'Driver' : 'Passenger'}`}
        </Text>
      </TouchableOpacity>
      
      {/* Driver Quick Access */}
      {!isDriver && (
        <TouchableOpacity style={styles.driverAccessButton} onPress={handleDriverOnboarding}>
          <Text style={styles.driverAccessText}>Want to drive with Zuum? Get started →</Text>
        </TouchableOpacity>
      )}
      
      <TouchableOpacity onPress={() => router.push('/Auth/signUpScreen')}>
        <Text style={styles.linkText}>Don&apos;t have an account? Sign Up</Text>
      </TouchableOpacity>
      
      <TouchableOpacity onPress={() => router.push('/Auth/recoveryScreen')}>
        <Text style={styles.linkText}>Forgot Password?</Text>
      </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  keyboardContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 30,
    paddingVertical: 20,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 30,
    color: '#333',
  },
  userTypeContainer: {
    flexDirection: 'row',
    marginBottom: 30,
    backgroundColor: '#f5f5f5',
    borderRadius: 10,
    padding: 4,
  },
  userTypeButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
  },
  selectedUserType: {
    backgroundColor: '#0282F8',
  },
  userTypeText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#666',
  },
  selectedUserTypeText: {
    color: 'white',
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 20,
    marginBottom: 20,
    backgroundColor: '#fff',
  },
  googleIcon: {
    width: 20,
    height: 20,
    marginRight: 12,
  },
  googleButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#ddd',
  },
  dividerText: {
    marginHorizontal: 15,
    color: '#666',
    fontSize: 14,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 15,
    backgroundColor: '#f9f9f9',
  },
  passwordContainer: {
    position: 'relative',
    marginBottom: 15,
  },
  passwordInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#f9f9f9',
    paddingRight: 50,
  },
  eyeIcon: {
    position: 'absolute',
    right: 15,
    top: 12,
    height: 24,
    width: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  button: {
    backgroundColor: '#0282F8',
    borderRadius: 10,
    paddingVertical: 15,
    marginTop: 10,
    marginBottom: 20,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    textAlign: 'center',
    fontSize: 16,
    fontWeight: 'bold',
  },
  driverAccessButton: {
    backgroundColor: '#E8F5E8',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 15,
  },
  driverAccessText: {
    textAlign: 'center',
    color: '#2E7D32',
    fontSize: 14,
    fontWeight: '500',
  },
  linkText: {
    textAlign: 'center',
    color: '#0282F8',
    fontSize: 14,
    marginTop: 10,
    textDecorationLine: 'underline',
  },
});

export default SignInScreen;