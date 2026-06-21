// app/auth/callback.tsx
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { supabase } from "../utils/supabase";

export default function AuthCallback() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleAuthCallback = async () => {
      try {
        // 1. Small delay to allow the deep link listener (above) to process
        await new Promise((resolve) => setTimeout(resolve, 1500));

        // 2. Try to get session
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (session) {
          router.replace("/(tabs)/home");
        } else {
          // 3. If still no session, wait for one more check
          const { data } = await supabase.auth.refreshSession();
          if (data.session) {
            router.replace("/(tabs)/home");
          } else {
            throw new Error("No session created");
          }
        }
      } catch (err) {
        console.error(err);
        router.replace("/Auth/signInScreen");
      }
    };

    handleAuthCallback();
  }, [params, router]);

  if (error) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          padding: 20,
        }}
      >
        <Text
          style={{
            color: "red",
            fontSize: 16,
            textAlign: "center",
            marginBottom: 20,
          }}
        >
          Error: {error}
        </Text>
        <Text style={{ color: "#666", textAlign: "center" }}>
          Redirecting to sign in...
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <ActivityIndicator size="large" color="#0282F8" />
      <Text style={{ marginTop: 20, fontSize: 16, color: "#333" }}>
        Completing authentication...
      </Text>
      <Text style={{ marginTop: 10, fontSize: 14, color: "#666" }}>
        This may take a moment
      </Text>
    </View>
  );
}
