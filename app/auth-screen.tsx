import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Sword, Mail, Lock, User, Eye, EyeOff } from "lucide-react-native";
import { useAuth } from "@/contexts/AuthContext";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { COLORS } from "@/constants/Colors";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function AuthScreen() {
  const { user, loading, signInWithEmail, signUpWithEmail, signInWithApple, signInWithGoogle } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      console.log("[AuthScreen] User authenticated, navigating to heroes tab");
      router.replace("/(tabs)/(heroes)");
    }
  }, [user]);

  const handleEmailAuth = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert("Missing fields", "Please enter your email and password.");
      return;
    }
    console.log(`[AuthScreen] ${isSignUp ? "Sign up" : "Sign in"} pressed with email: ${email}`);
    setAuthLoading(true);
    try {
      if (isSignUp) {
        await signUpWithEmail(email.trim(), password, name.trim() || undefined);
      } else {
        await signInWithEmail(email.trim(), password);
      }
    } catch (err: any) {
      console.error("[AuthScreen] Email auth error:", err);
      Alert.alert("Authentication failed", err?.message || "Please check your credentials and try again.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleApple = async () => {
    console.log("[AuthScreen] Apple sign in pressed");
    setSocialLoading("apple");
    try {
      await signInWithApple();
    } catch (err: any) {
      if (!err?.message?.includes("cancel")) {
        Alert.alert("Apple Sign In failed", err?.message || "Please try again.");
      }
    } finally {
      setSocialLoading(null);
    }
  };

  const handleGoogle = async () => {
    console.log("[AuthScreen] Google sign in pressed");
    setSocialLoading("google");
    try {
      await signInWithGoogle();
    } catch (err: any) {
      Alert.alert("Google Sign In failed", err?.message || "Please try again.");
    } finally {
      setSocialLoading(null);
    }
  };

  const toggleMode = () => {
    console.log(`[AuthScreen] Toggling to ${isSignUp ? "sign in" : "sign up"} mode`);
    setIsSignUp(!isSignUp);
  };

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <LinearGradient
        colors={["rgba(124,92,252,0.15)", "transparent"]}
        style={{ position: "absolute", top: 0, left: 0, right: 0, height: 400 }}
      />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: 24,
            paddingTop: insets.top + 40,
            paddingBottom: insets.bottom + 32,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Hero Section */}
          <View style={{ alignItems: "center", marginBottom: 40 }}>
            <View
              style={{
                width: 96,
                height: 96,
                borderRadius: 24,
                backgroundColor: COLORS.primaryMuted,
                borderWidth: 1,
                borderColor: COLORS.primary,
                justifyContent: "center",
                alignItems: "center",
                marginBottom: 20,
                boxShadow: `0 0 32px ${COLORS.primary}44`,
              }}
            >
              <Sword size={48} color={COLORS.primary} strokeWidth={1.5} />
            </View>
            <Text
              style={{
                fontSize: 32,
                fontFamily: "Cinzel_700Bold",
                color: COLORS.text,
                letterSpacing: 3,
                textAlign: "center",
                textShadowColor: COLORS.primary,
                textShadowOffset: { width: 0, height: 0 },
                textShadowRadius: 16,
              }}
            >
              DUNGEON
            </Text>
            <Text
              style={{
                fontSize: 32,
                fontFamily: "Cinzel_700Bold",
                color: COLORS.text,
                letterSpacing: 3,
                textAlign: "center",
                textShadowColor: COLORS.primary,
                textShadowOffset: { width: 0, height: 0 },
                textShadowRadius: 16,
              }}
            >
              HEROES
            </Text>
            <Text
              style={{
                fontSize: 14,
                fontFamily: "Inter_400Regular",
                color: COLORS.textSecondary,
                marginTop: 8,
                letterSpacing: 1,
              }}
            >
              Begin Your Adventure
            </Text>
          </View>

          {/* Social Buttons */}
          <View style={{ gap: 12, marginBottom: 24 }}>
            {/* Apple — MUST be first */}
            <AnimatedPressable
              onPress={handleApple}
              disabled={socialLoading !== null || authLoading}
              style={{
                backgroundColor: "#1C1C1E",
                borderRadius: 14,
                height: 52,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 10,
                borderWidth: 1,
                borderColor: "rgba(255,255,255,0.12)",
              }}
            >
              {socialLoading === "apple" ? (
                <ActivityIndicator color={COLORS.text} size="small" />
              ) : (
                <>
                  <Text style={{ fontSize: 18, color: COLORS.text }}></Text>
                  <Text style={{ fontSize: 15, fontFamily: "Inter_600SemiBold", color: COLORS.text }}>
                    Continue with Apple
                  </Text>
                </>
              )}
            </AnimatedPressable>

            {/* Google */}
            <AnimatedPressable
              onPress={handleGoogle}
              disabled={socialLoading !== null || authLoading}
              style={{
                backgroundColor: COLORS.surfaceSecondary,
                borderRadius: 14,
                height: 52,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 10,
                borderWidth: 1,
                borderColor: COLORS.border,
              }}
            >
              {socialLoading === "google" ? (
                <ActivityIndicator color={COLORS.text} size="small" />
              ) : (
                <>
                  <Text style={{ fontSize: 16 }}>🌐</Text>
                  <Text style={{ fontSize: 15, fontFamily: "Inter_600SemiBold", color: COLORS.text }}>
                    Continue with Google
                  </Text>
                </>
              )}
            </AnimatedPressable>
          </View>

          {/* Divider */}
          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 24, gap: 12 }}>
            <View style={{ flex: 1, height: 1, backgroundColor: COLORS.divider }} />
            <Text style={{ fontSize: 12, color: COLORS.textTertiary, fontFamily: "Inter_400Regular" }}>
              or continue with email
            </Text>
            <View style={{ flex: 1, height: 1, backgroundColor: COLORS.divider }} />
          </View>

          {/* Email Form */}
          <View style={{ gap: 16, marginBottom: 24 }}>
            {isSignUp && (
              <View style={{ gap: 6 }}>
                <Text style={{ fontSize: 13, fontFamily: "Inter_600SemiBold", color: COLORS.textSecondary }}>
                  Name
                </Text>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    backgroundColor: COLORS.surfaceSecondary,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: COLORS.border,
                    paddingHorizontal: 14,
                    height: 52,
                    gap: 10,
                  }}
                >
                  <User size={18} color={COLORS.textTertiary} />
                  <TextInput
                    value={name}
                    onChangeText={setName}
                    placeholder="Your hero name"
                    placeholderTextColor={COLORS.textTertiary}
                    style={{ flex: 1, fontSize: 15, color: COLORS.text, fontFamily: "Inter_400Regular" }}
                    autoCapitalize="words"
                  />
                </View>
              </View>
            )}

            <View style={{ gap: 6 }}>
              <Text style={{ fontSize: 13, fontFamily: "Inter_600SemiBold", color: COLORS.textSecondary }}>
                Email
              </Text>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  backgroundColor: COLORS.surfaceSecondary,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: COLORS.border,
                  paddingHorizontal: 14,
                  height: 52,
                  gap: 10,
                }}
              >
                <Mail size={18} color={COLORS.textTertiary} />
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="hero@dungeon.com"
                  placeholderTextColor={COLORS.textTertiary}
                  style={{ flex: 1, fontSize: 15, color: COLORS.text, fontFamily: "Inter_400Regular" }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
            </View>

            <View style={{ gap: 6 }}>
              <Text style={{ fontSize: 13, fontFamily: "Inter_600SemiBold", color: COLORS.textSecondary }}>
                Password
              </Text>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  backgroundColor: COLORS.surfaceSecondary,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: COLORS.border,
                  paddingHorizontal: 14,
                  height: 52,
                  gap: 10,
                }}
              >
                <Lock size={18} color={COLORS.textTertiary} />
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="••••••••"
                  placeholderTextColor={COLORS.textTertiary}
                  secureTextEntry={!showPassword}
                  style={{ flex: 1, fontSize: 15, color: COLORS.text, fontFamily: "Inter_400Regular" }}
                  autoCapitalize="none"
                />
                <AnimatedPressable onPress={() => setShowPassword(!showPassword)}>
                  {showPassword ? (
                    <EyeOff size={18} color={COLORS.textTertiary} />
                  ) : (
                    <Eye size={18} color={COLORS.textTertiary} />
                  )}
                </AnimatedPressable>
              </View>
            </View>
          </View>

          {/* Submit Button */}
          <AnimatedPressable
            onPress={handleEmailAuth}
            disabled={authLoading || socialLoading !== null}
            style={{
              backgroundColor: COLORS.primary,
              borderRadius: 14,
              height: 52,
              justifyContent: "center",
              alignItems: "center",
              marginBottom: 20,
              boxShadow: `0 4px 20px ${COLORS.primary}55`,
            }}
          >
            {authLoading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={{ fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#fff" }}>
                {isSignUp ? "Create Account" : "Sign In"}
              </Text>
            )}
          </AnimatedPressable>

          {/* Toggle */}
          <AnimatedPressable onPress={toggleMode} style={{ alignItems: "center" }}>
            <Text style={{ fontSize: 14, fontFamily: "Inter_400Regular", color: COLORS.textSecondary }}>
              {isSignUp ? "Already have an account? " : "New hero? "}
              <Text style={{ color: COLORS.primary, fontFamily: "Inter_600SemiBold" }}>
                {isSignUp ? "Sign In" : "Create Account"}
              </Text>
            </Text>
          </AnimatedPressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
