import { router } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { Animated, Image, StyleSheet, View } from 'react-native';

const Splash: React.FC = () => {
  const fadeAnim = useRef<Animated.Value>(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 1500,
      useNativeDriver: true,
    }).start();

    const timer = setTimeout(() => {
      // Use Expo Router's router instead of React Navigation
      router.replace('/onboarding');
    }, 3000);
    
    return () => clearTimeout(timer);
  }, [fadeAnim]);

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.logoContainer, { opacity: fadeAnim }]}>
        <Image 
          resizeMode='contain'   
          source={require('../assets/images/Main_Logo.png')} 
          style={styles.mainLogo}  
        />
      </Animated.View>
      
      <Animated.View style={[styles.bottomContainer, { opacity: fadeAnim }]}>
        <Image 
          resizeMode='contain'   
          source={require('../assets/images/bottomLogo.png')} 
          style={styles.bottomLogo}  
        />
      </Animated.View>
    </View>
  );
};

export default Splash;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0282F8'
  },
  logoContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mainLogo: {
    width: 200, 
    height: 100,
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 2,
  },
  bottomLogo: {
    width: 550,  
    height: 320,
  },
});