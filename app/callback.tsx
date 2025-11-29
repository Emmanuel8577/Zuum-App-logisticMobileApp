// app/callback.tsx
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../utils/supabase';

export default function Callback() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [hasProcessed, setHasProcessed] = useState(false);

  useEffect(() => {
    console.log('🔄 Callback screen - Auth state:', { 
      user: user?.email, 
      loading 
    });

    // Only process once
    if (hasProcessed) return;

    const processAuth = async () => {
      setHasProcessed(true);

      // If we have a user and not loading, navigate immediately
      if (user && !loading) {
        console.log('✅ User authenticated, navigating to home');
        router.replace('/(tabs)/home');
        return;
      }

      // If no user but not loading, check session manually
      if (!loading) {
        console.log('🔍 Checking session manually...');
        const { data: { session } } = await supabase.auth.getSession();
        
        if (session?.user) {
          console.log('✅ Manual session check successful');
          router.replace('/(tabs)/home');
          return;
        }

        // If still no session, wait longer for auth state changes
        console.log('⏳ Waiting for auth state to update...');
        const timeoutId = setTimeout(() => {
          console.log('❌ Timeout - no auth state change');
          router.replace('/Auth/signInScreen');
        }, 8000); // 8 seconds

        return () => clearTimeout(timeoutId);
      }
    };

    processAuth();
  }, [user, loading, hasProcessed]);

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
      <ActivityIndicator size="large" color="#0282F8" />
      <Text style={{ marginTop: 16, fontSize: 16, textAlign: 'center' }}>
        Completing sign in...
      </Text>
    </View>
  );
}