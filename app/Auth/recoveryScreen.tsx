import { NavigationProp, useNavigation } from '@react-navigation/native';
import React, { useState } from 'react';
import {
    Alert,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { useAuth } from '../../contexts/AuthContext';

type RootStackParamList = {
  signInScreen: undefined;
};

type RecoveryNavigationProp = NavigationProp<RootStackParamList>;

const RecoveryScreen: React.FC = () => {
  const navigation = useNavigation<RecoveryNavigationProp>();
  const { resetPassword } = useAuth();

  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleResetPassword = async () => {
    if (!email) {
      Alert.alert('Error', 'Please enter your email address');
      return;
    }

    setIsLoading(true);
    try {
      const { error } = await resetPassword(email);

      if (error) {
        Alert.alert(
          'Error',
          error.message || 'Failed to send reset email. Please try again.'
        );
      } else {
        Alert.alert(
          'Success',
          'Password reset instructions have been sent to your email.',
          [{ text: 'OK', onPress: () => navigation.navigate('signInScreen' as never) }]
        );
      }
    } catch (err: any) {
      console.error('Password reset error:', err);
      Alert.alert(
        'Error',
        'Failed to send reset email. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={recoveryStyles.container}>
      <Text style={recoveryStyles.title}>Reset Password</Text>
      <Text style={recoveryStyles.subtitle}>
        Enter your email address and we&apos;ll send you instructions to reset your password.
      </Text>

      <TextInput
        style={recoveryStyles.input}
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
      />

      <TouchableOpacity
        style={[recoveryStyles.button, isLoading && recoveryStyles.buttonDisabled]}
        onPress={handleResetPassword}
        disabled={isLoading}
      >
        <Text style={recoveryStyles.buttonText}>
          {isLoading ? 'Sending...' : 'Send Reset Instructions'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity 
        style={recoveryStyles.linkButton}
        onPress={() => navigation.navigate('signInScreen' as never)}
      >
        <Text style={recoveryStyles.linkText}>Back to Sign In</Text>
      </TouchableOpacity>
    </View>
  );
};

const recoveryStyles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 30,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: '#333',
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 40,
    color: '#666',
    lineHeight: 22,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 20,
    backgroundColor: '#f9f9f9',
  },
  button: {
    backgroundColor: '#0282F8',
    borderRadius: 10,
    paddingVertical: 15,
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
  linkButton: {
    padding: 10,
  },
  linkText: {
    textAlign: 'center',
    color: '#0282F8',
    fontSize: 14,
    textDecorationLine: 'underline',
  },
});

export default RecoveryScreen;