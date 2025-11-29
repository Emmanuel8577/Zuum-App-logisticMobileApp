import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
    Alert,
    Animated,
    Dimensions,
    Image,
    Keyboard,
    KeyboardAvoidingView,
    Platform,
    SafeAreaView,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { supabase } from '../../utils/supabase';

const { width, height } = Dimensions.get('window');

interface Message {
  id: string;
  text: string;
  timestamp: string;
  isUser: boolean;
  status?: 'sending' | 'sent' | 'delivered' | 'read';
  created_at?: string;
}

interface DriverInfo {
  id: string;
  name: string;
  avatar: string;
  rating: number;
  vehicleType: string;
  vehiclePlate: string;
  isOnline: boolean;
  lastSeen?: string;
}

const ChatScreen: React.FC = () => {
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const [driverInfo, setDriverInfo] = useState<DriverInfo | null>(null);
  const [userId, setUserId] = useState<string>(''); // Will be set after getting session
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const params = useLocalSearchParams();

  const scrollViewRef = useRef<ScrollView>(null);
  const typingAnimation = useRef(new Animated.Value(0)).current;

  // Get driver info from navigation params or use defaults
  const driverId = params.driverId as string || '550e8400-e29b-41d4-a716-446655440000'; // Valid UUID format
  const driverName = params.driverName as string || 'Musa Ibrahim';
  const driverImage = params.driverAvatar as string || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face';

  useEffect(() => {
    // Get current user from Supabase session
    getCurrentUser();
    loadDriverInfo();
    
    // Keyboard listeners
    const keyboardDidShowListener = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => {
        setKeyboardHeight(e.endCoordinates.height);
      }
    );
    const keyboardDidHideListener = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        setKeyboardHeight(0);
      }
    );

    return () => {
      keyboardDidShowListener.remove();
      keyboardDidHideListener.remove();
    };
  }, [driverId]);

  useEffect(() => {
    if (userId) {
      loadMessages();
      setupRealTimeUpdates();
      
      // Set up Supabase real-time subscription
      const subscription = setupRealtimeSubscription();
      
      return () => {
        // Cleanup subscription
        subscription?.unsubscribe();
      };
    }
  }, [userId, driverId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping, keyboardHeight]);

  useEffect(() => {
    // Simulate driver typing animation
    if (isTyping) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(typingAnimation, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(typingAnimation, {
            toValue: 0,
            duration: 500,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      typingAnimation.setValue(0);
    }
  }, [isTyping]);

  const getCurrentUser = async () => {
    try {
      // Get current session from Supabase
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setUserId(session.user.id);
      } else {
        // Use mock user ID for demo (in valid UUID format)
        setUserId('123e4567-e89b-12d3-a456-426614174000');
      }
    } catch (error) {
      console.error('Error getting user session:', error);
      setUserId('123e4567-e89b-12d3-a456-426614174000'); // Fallback to mock user ID
    }
  };

  const setupRealtimeSubscription = () => {
    if (!userId) return null;

    const conversationId = `conversation-${userId}-${driverId}`;
    
    const subscription = supabase
      .channel(`chat:${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const newMessage = payload.new;
          // Only add message if it's from the driver (not from current user)
          if (newMessage.sender_id !== userId) {
            const formattedMessage: Message = {
              id: newMessage.id,
              text: newMessage.content,
              timestamp: new Date(newMessage.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              isUser: false,
              status: 'read',
              created_at: newMessage.created_at
            };
            setMessages(prev => [...prev, formattedMessage]);
            setIsTyping(false);
          }
        }
      )
      .subscribe();

    return subscription;
  };

  const loadDriverInfo = async () => {
    try {
      // Fetch driver info from Supabase
      const { data, error } = await supabase
        .from('drivers')
        .select('*')
        .eq('id', driverId)
        .single();

      if (error) {
        console.log('Driver not found, using mock data:', error.message);
        // Use mock data if driver not found
        setDriverInfo({
          id: driverId,
          name: driverName,
          avatar: driverImage,
          rating: 4.8,
          vehicleType: 'Toyota Camry',
          vehiclePlate: 'BOR-123-ZU',
          isOnline: true,
          lastSeen: '2 min ago'
        });
        return;
      }

      if (data) {
        setDriverInfo({
          id: data.id,
          name: data.full_name || driverName,
          avatar: data.avatar_url || driverImage,
          rating: data.rating || 4.8,
          vehicleType: data.vehicle_type || 'Standard',
          vehiclePlate: data.vehicle_plate || 'BOR-123-ZU',
          isOnline: data.is_online || true,
          lastSeen: data.last_seen || '2 min ago'
        });
      }
    } catch (error) {
      console.error('Error loading driver info:', error);
      // Fallback to mock data
      setDriverInfo({
        id: driverId,
        name: driverName,
        avatar: driverImage,
        rating: 4.8,
        vehicleType: 'Toyota Camry',
        vehiclePlate: 'BOR-123-ZU',
        isOnline: true,
        lastSeen: '2 min ago'
      });
    }
  };

  const loadMessages = async () => {
    if (!userId) return;
    
    try {
      setLoading(true);
      const conversationId = `conversation-${userId}-${driverId}`;
      
      // Fetch messages from Supabase
      const { data: chatMessages, error } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });

      if (error) {
        console.log('Error loading messages, using welcome message:', error.message);
        // Create welcome message on error
        const welcomeMessage: Message = {
          id: 'welcome',
          text: `Hello! I'm ${driverInfo?.name || driverName}, your driver. I'll be arriving in approximately 5 minutes. Please let me know if you have any special requirements.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isUser: false,
          status: 'read'
        };
        setMessages([welcomeMessage]);
        return;
      }

      // If no messages, create welcome message
      if (!chatMessages || chatMessages.length === 0) {
        const welcomeMessage: Message = {
          id: 'welcome',
          text: `Hello! I'm ${driverInfo?.name || driverName}, your driver. I'll be arriving in approximately 5 minutes. Please let me know if you have any special requirements.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isUser: false,
          status: 'read'
        };
        setMessages([welcomeMessage]);
      } else {
        const formattedMessages: Message[] = chatMessages.map((msg: any) => ({
          id: msg.id,
          text: msg.content,
          timestamp: new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isUser: msg.sender_id === userId,
          status: msg.sender_id === userId ? 'delivered' : undefined,
          created_at: msg.created_at
        }));
        setMessages(formattedMessages);
      }
    } catch (error) {
      console.error('Error loading messages:', error);
      // Create default welcome message on error
      const welcomeMessage: Message = {
        id: 'welcome',
        text: `Hello! I'm ${driverInfo?.name || driverName}, your driver. I'll be arriving in approximately 5 minutes. Please let me know if you have any special requirements.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isUser: false,
        status: 'read'
      };
      setMessages([welcomeMessage]);
    } finally {
      setLoading(false);
    }
  };

  const setupRealTimeUpdates = () => {
    // Simulate real-time updates and typing indicators
    const typingInterval = setInterval(() => {
      if (Math.random() > 0.7 && messages.length > 0 && !messages[messages.length - 1].isUser) {
        setIsTyping(true);
        setTimeout(() => {
          setIsTyping(false);
        }, 2000);
      }
    }, 15000);

    return () => clearInterval(typingInterval);
  };

  const scrollToBottom = () => {
    if (scrollViewRef.current) {
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  };

  const sendMessage = async () => {
    if (!message.trim() || !userId) return;
    
    try {
      const conversationId = `conversation-${userId}-${driverId}`;
      const messageText = message.trim();
      
      // Add message to UI immediately with sending status
      const tempMessage: Message = {
        id: `temp-${Date.now()}`,
        text: messageText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isUser: true,
        status: 'sending'
      };
      setMessages(prev => [...prev, tempMessage]);
      setMessage('');

      // Create a UUID-compatible driver ID
      const formattedDriverId = driverId.includes('_') 
        ? driverId.replace('_', '-') // Convert driver_2 to driver-2
        : driverId;

      // Insert message into Supabase
      const { data, error } = await supabase
        .from('messages')
        .insert({
          conversation_id: conversationId,
          sender_id: userId,
          receiver_id: formattedDriverId, // Use formatted ID
          content: messageText,
          message_type: 'text'
        })
        .select()
        .single();

      if (error) {
        console.error('Supabase error:', error);
        throw error;
      }

      // Update message status to sent
      setMessages(prev => prev.map(msg => 
        msg.id === tempMessage.id 
          ? { 
              ...msg, 
              id: data.id, 
              status: 'sent' as const,
              created_at: data.created_at
            }
          : msg
      ));

      // Simulate delivery status after a delay
      setTimeout(() => {
        setMessages(prev => prev.map(msg => 
          msg.id === data.id 
            ? { ...msg, status: 'delivered' as const }
            : msg
        ));
      }, 1000);

    } catch (error: any) {
      console.error('Error sending message:', error);
      // Update message status to failed
      setMessages(prev => prev.map(msg => 
        msg.id.startsWith('temp-') 
          ? { ...msg, status: 'sent' as const } // Keep as sent for demo
          : msg
      ));
      
      // Show user-friendly error message
      if (error.code === '22P02') {
        Alert.alert('Error', 'There was an issue with the message format. Please try again.');
      } else {
        Alert.alert('Error', 'Failed to send message. Please check your connection and try again.');
      }
    }
  };

  const handleCallDriver = () => {
    Alert.alert(
      'Call Driver',
      `Call ${driverInfo?.name || driverName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Call', onPress: () => console.log('Calling driver...') }
      ]
    );
  };

  const handleViewProfile = () => {
    Alert.alert(
      'Driver Profile',
      `${driverInfo?.name || driverName}\nRating: ${driverInfo?.rating || 4.8}⭐\nVehicle: ${driverInfo?.vehicleType || 'Standard'} (${driverInfo?.vehiclePlate || 'BOR-123-ZU'})`,
      [{ text: 'OK' }]
    );
  };

  const renderMessageStatus = (status: Message['status']) => {
    switch (status) {
      case 'sending':
        return <Ionicons name="time" size={12} color="#FFA000" />; // Amber for sending
      case 'sent':
        return <Ionicons name="checkmark" size={12} color="#4CAF50" />; // Green for sent
      case 'delivered':
        return <Ionicons name="checkmark-done" size={12} color="#4CAF50" />; // Green for delivered
      case 'read':
        return <Ionicons name="checkmark-done" size={12} color="#4CAF50" />; // Green for read
      default:
        return null;
    }
  };

  const renderMessage = (msg: Message, index: number) => {
    const showAvatar = !msg.isUser && (index === 0 || messages[index - 1].isUser);
    const showTimestamp = index === 0 || 
      (msg.created_at && messages[index - 1].created_at && 
       new Date(msg.created_at).getTime() - new Date(messages[index - 1].created_at!).getTime() > 300000); // 5 minutes

    return (
      <View key={msg.id}>
        {showTimestamp && (
          <View style={styles.timestampContainer}>
            <Text style={styles.timestampText}>{msg.timestamp}</Text>
          </View>
        )}
        
        <View style={[
          styles.messageRow,
          msg.isUser ? styles.userMessageRow : styles.driverMessageRow
        ]}>
          {!msg.isUser && showAvatar && (
            <Image 
              source={{ uri: driverInfo?.avatar || driverImage }} 
              style={styles.avatar} 
            />
          )}
          
          {!msg.isUser && !showAvatar && <View style={styles.avatarPlaceholder} />}
          
          <View style={[
            styles.messageContainer,
            msg.isUser ? styles.userMessage : styles.driverMessage
          ]}>
            <Text style={[
              styles.messageText,
              msg.isUser ? styles.userMessageText : styles.driverMessageText
            ]}>
              {msg.text}
            </Text>
            
            <View style={styles.messageFooter}>
              <Text style={[
                styles.messageTime,
                msg.isUser ? styles.userMessageTime : styles.driverMessageTime
              ]}>
                {msg.timestamp}
              </Text>
              {msg.isUser && renderMessageStatus(msg.status)}
            </View>
          </View>
        </View>
      </View>
    );
  };

  const typingOpacity = typingAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 1]
  });

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0282F8" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Ionicons name="chevron-back" size={24} color="white" />
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.headerInfo}
          onPress={handleViewProfile}
        >
          <Image 
            source={{ uri: driverInfo?.avatar || driverImage }} 
            style={styles.headerAvatar} 
          />
          <View style={styles.headerText}>
            <Text style={styles.headerTitle}>{driverInfo?.name || driverName}</Text>
            <View style={styles.statusContainer}>
              <View style={[
                styles.statusIndicator,
                driverInfo?.isOnline ? styles.statusOnline : styles.statusOffline
              ]} />
              <Text style={styles.statusText}>
                {driverInfo?.isOnline ? 'Online' : driverInfo?.lastSeen || 'Offline'}
              </Text>
            </View>
          </View>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.callButton}
          onPress={handleCallDriver}
        >
          <Ionicons name="call" size={20} color="white" />
        </TouchableOpacity>
      </View>

      {/* Messages Area - Takes full available space */}
      <View style={styles.messagesArea}>
        <ScrollView
          ref={scrollViewRef}
          style={styles.messagesContainer}
          contentContainerStyle={styles.messagesContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {loading ? (
            <View style={styles.loadingContainer}>
              <Ionicons name="chatbubbles" size={40} color="#0282F8" />
              <Text style={styles.loadingText}>Loading conversation...</Text>
            </View>
          ) : (
            <>
              {messages.map(renderMessage)}
              
              {/* Typing Indicator */}
              {isTyping && (
                <View style={styles.typingContainer}>
                  <Image 
                    source={{ uri: driverInfo?.avatar || driverImage }} 
                    style={styles.typingAvatar} 
                  />
                  <View style={styles.typingBubble}>
                    <Animated.View style={[styles.typingDot, { opacity: typingOpacity }]} />
                    <Animated.View style={[styles.typingDot, { opacity: typingOpacity }]} />
                    <Animated.View style={[styles.typingDot, { opacity: typingOpacity }]} />
                  </View>
                </View>
              )}
            </>
          )}
        </ScrollView>
      </View>

      {/* Input Area - Fixed at bottom with minimal gap */}
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0} // REDUCED GAP: Changed from 90 to 0
        style={[
          styles.inputArea,
          { marginBottom: keyboardHeight } // REDUCED GAP: Input sits directly on top of keyboard
        ]}
      >
        <View style={styles.inputWrapper}>
          <TextInput
            style={styles.textInput}
            value={message}
            onChangeText={setMessage}
            placeholder="Type a message..."
            placeholderTextColor="#999"
            multiline
            maxLength={500}
            textAlignVertical="center"
          />
          
          <TouchableOpacity 
            style={[
              styles.sendButton,
              !message.trim() && styles.sendButtonDisabled
            ]}
            onPress={sendMessage}
            disabled={!message.trim()}
          >
            <Ionicons 
              name="send" 
              size={20} 
              color={message.trim() ? 'white' : '#999'} 
            />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    backgroundColor: '#0282F8',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  backButton: {
    padding: 8,
  },
  headerInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 8,
  },
  headerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'white',
  },
  headerText: {
    marginLeft: 12,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
    marginBottom: 2,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusOnline: {
    backgroundColor: '#4CAF50',
  },
  statusOffline: {
    backgroundColor: '#999',
  },
  statusText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
  },
  callButton: {
    padding: 8,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 20,
  },
  messagesArea: {
    flex: 1,
  },
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    paddingHorizontal: 16,
    paddingVertical: 20,
    paddingBottom: 20, // REDUCED GAP: Adequate padding for messages
  },
  messageRow: {
    flexDirection: 'row',
    marginVertical: 2,
    alignItems: 'flex-end',
  },
  userMessageRow: {
    justifyContent: 'flex-end',
  },
  driverMessageRow: {
    justifyContent: 'flex-start',
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 8,
  },
  avatarPlaceholder: {
    width: 32,
    marginRight: 8,
  },
  messageContainer: {
    maxWidth: '75%',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    marginBottom: 4,
  },
  userMessage: {
    backgroundColor: '#0282F8',
    borderBottomRightRadius: 6,
  },
  driverMessage: {
    backgroundColor: 'white',
    borderBottomLeftRadius: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 20,
  },
  userMessageText: {
    color: 'white',
  },
  driverMessageText: {
    color: '#333',
  },
  messageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  messageTime: {
    fontSize: 11,
    marginRight: 4,
  },
  userMessageTime: {
    color: 'rgba(255,255,255,0.7)',
  },
  driverMessageTime: {
    color: '#666',
  },
  timestampContainer: {
    alignItems: 'center',
    marginVertical: 16,
  },
  timestampText: {
    fontSize: 12,
    color: '#999',
    backgroundColor: 'rgba(255,255,255,0.8)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  inputArea: {
    backgroundColor: 'white',
    paddingHorizontal: 16,
    paddingVertical: 8, // REDUCED GAP: Minimal padding
    borderTopWidth: 1,
    borderTopColor: '#E5E5EA',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#F8F9FA',
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 6,
    minHeight: 40,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: '#333',
    maxHeight: 80,
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  sendButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#0282F8',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
    marginBottom: 2,
  },
  sendButtonDisabled: {
    backgroundColor: '#E5E5EA',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 50,
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
    marginTop: 12,
  },
  typingContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginVertical: 8,
  },
  typingAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 8,
  },
  typingBubble: {
    flexDirection: 'row',
    backgroundColor: 'white',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    borderBottomLeftRadius: 6,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  typingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#999',
    marginHorizontal: 2,
  },
});

export default ChatScreen;