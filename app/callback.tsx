// app/callback.tsx
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../contexts/AuthContext';

export default function Callback() {
  const router = useRouter();
  const { user, loading, authUser, session } = useAuth();
  const [status, setStatus] = useState('Processing authentication...');

  useEffect(() => {
    console.log('🔄 Callback screen - Auth state:', { 
      user: user?.email, 
      authUser: authUser?.email,
      session: session?.user?.email,
      loading 
    });

    const processAuth = async () => {
      try {
        // Case 1: Already have user data (fast path)
        if (user && !loading) {
          console.log('✅ User authenticated, navigating to home');
          setStatus('Redirecting to home...');
          router.replace('/(tabs)');
          return;
        }

        // Case 2: Have auth user but profile not loaded yet
        if (authUser && !loading) {
          console.log('✅ Auth user found, waiting for profile...');
          setStatus('Loading profile...');
          // Wait a bit more for profile to load
          await new Promise(resolve => setTimeout(resolve, 2000));
          
          if (user) {
            router.replace('/(tabs)');
            return;
          }
        }

        // Case 3: No user data yet, wait for auth state
        if (loading) {
          console.log('⏳ Auth still loading, waiting...');
          setStatus('Loading authentication...');
          return;
        }

        // Case 4: Not loading but no user data (timeout handling)
        if (!loading && !user && !authUser) {
          console.log('🔍 No user data, checking again...');
          setStatus('Finalizing sign in...');
          
          // Final check after a delay
          await new Promise(resolve => setTimeout(resolve, 3000));
          
          if (!user && !authUser) {
            console.log('❌ No authentication found, redirecting to sign in');
            router.replace('/Auth/signInScreen');
            return;
          }
        }

      } catch (error) {
        console.error('💥 Error in auth callback:', error);
        setStatus('Error occurred, redirecting...');
        setTimeout(() => {
          router.replace('/Auth/signInScreen');
        }, 2000);
      }
    };

    processAuth();
  }, [user, authUser, loading, session, router]);

  // Safety timeout - if stuck for too long, redirect to auth
  useEffect(() => {
    const safetyTimeout = setTimeout(() => {
      console.log('⏰ Safety timeout reached, redirecting to auth');
      router.replace('/Auth/signInScreen');
    }, 15000); // 15 seconds max

    return () => clearTimeout(safetyTimeout);
  }, [router]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#0282F8" />
      <Text style={styles.statusText}>{status}</Text>
      <Text style={styles.debugText}>
        {loading ? 'Loading...' : user ? `User: ${user.email}` : 'No user data'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
  },
  statusText: {
    marginTop: 16,
    fontSize: 16,
    textAlign: 'center',
    color: '#333',
  },
  debugText: {
    marginTop: 8,
    fontSize: 12,
    textAlign: 'center',
    color: '#666',
  },
});