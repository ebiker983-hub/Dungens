import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import {
  Sword,
  Trophy,
  Target,
  Coins,
  Gem,
  Users,
  LogOut,
  TrendingUp,
} from "lucide-react-native";
import { COLORS } from "@/constants/Colors";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { useAuth } from "@/contexts/AuthContext";
import { apiGet } from "@/utils/api";

interface PlayerProgress {
  id: string;
  gold: number;
  gems: number;
  total_level: number;
  dungeons_completed: number;
  battles_won: number;
  battles_lost: number;
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string; color: string }) {
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: COLORS.surfaceSecondary,
        borderRadius: 14,
        padding: 14,
        alignItems: "center",
        gap: 6,
        borderWidth: 1,
        borderColor: COLORS.border,
      }}
    >
      {icon}
      <Text style={{ fontSize: 18, fontFamily: "Cinzel_700Bold", color }}>{value}</Text>
      <Text style={{ fontSize: 11, fontFamily: "Inter_400Regular", color: COLORS.textSecondary, textAlign: "center" }}>{label}</Text>
    </View>
  );
}

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const [progress, setProgress] = useState<PlayerProgress | null>(null);
  const [heroCount, setHeroCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const fetchData = useCallback(async () => {
    console.log("[Profile] Fetching player progress");
    setLoading(true);
    setError(null);
    try {
      const [progressData, heroesData] = await Promise.all([
        apiGet<PlayerProgress>("/api/player/progress"),
        apiGet<{ id: string }[]>("/api/player/heroes"),
      ]);
      console.log("[Profile] Loaded progress:", progressData);
      setProgress(progressData);
      setHeroCount(heroesData.length);
    } catch (err: any) {
      console.error("[Profile] Failed to fetch:", err);
      setError(err?.message || "Failed to load profile");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSignOut = async () => {
    console.log("[Profile] Sign out pressed");
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          setSigningOut(true);
          try {
            await signOut();
            router.replace("/auth-screen");
          } catch (err) {
            console.error("[Profile] Sign out error:", err);
          } finally {
            setSigningOut(false);
          }
        },
      },
    ]);
  };

  const initials = user?.name
    ? user.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
    : user?.email?.slice(0, 2).toUpperCase() || "??";

  const displayName = user?.name || user?.email?.split("@")[0] || "Hero";
  const displayEmail = user?.email || "";

  const goldDisplay = progress ? Number(progress.gold).toLocaleString() : "—";
  const gemsDisplay = progress ? Number(progress.gems).toLocaleString() : "—";
  const dungeonsDisplay = progress ? String(progress.dungeons_completed) : "—";
  const battlesWonDisplay = progress ? String(progress.battles_won) : "—";
  const totalBattles = progress ? progress.battles_won + progress.battles_lost : 0;
  const winRateDisplay = totalBattles > 0 ? `${Math.round((progress!.battles_won / totalBattles) * 100)}%` : "—";
  const levelDisplay = progress ? String(progress.total_level) : "—";

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background, justifyContent: "center", alignItems: "center", padding: 24 }}>
        <Text style={{ fontSize: 17, fontFamily: "Cinzel_700Bold", color: COLORS.text, textAlign: "center" }}>
          Failed to load profile
        </Text>
        <Text style={{ fontSize: 14, fontFamily: "Inter_400Regular", color: COLORS.textSecondary, marginTop: 8, textAlign: "center" }}>
          {error}
        </Text>
        <AnimatedPressable
          onPress={fetchData}
          style={{ marginTop: 16, backgroundColor: COLORS.primary, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12 }}
        >
          <Text style={{ color: "#fff", fontFamily: "Inter_600SemiBold" }}>Try Again</Text>
        </AnimatedPressable>
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: COLORS.background }}
      contentInsetAdjustmentBehavior="automatic"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 120, paddingTop: 16 }}
    >
      {/* Avatar & User Info */}
      <View style={{ alignItems: "center", marginBottom: 28 }}>
        <View
          style={{
            width: 80,
            height: 80,
            borderRadius: 40,
            backgroundColor: COLORS.primaryMuted,
            borderWidth: 2,
            borderColor: COLORS.primary,
            justifyContent: "center",
            alignItems: "center",
            marginBottom: 14,
            boxShadow: `0 0 20px ${COLORS.primary}44`,
          }}
        >
          <Text style={{ fontSize: 28, fontFamily: "Cinzel_700Bold", color: COLORS.primary }}>
            {initials}
          </Text>
        </View>
        <Text style={{ fontSize: 20, fontFamily: "Cinzel_700Bold", color: COLORS.text, marginBottom: 4 }}>
          {displayName}
        </Text>
        <Text style={{ fontSize: 13, fontFamily: "Inter_400Regular", color: COLORS.textSecondary }}>
          {displayEmail}
        </Text>
        <View
          style={{
            marginTop: 10,
            backgroundColor: COLORS.primaryMuted,
            borderRadius: 20,
            paddingHorizontal: 14,
            paddingVertical: 5,
            borderWidth: 1,
            borderColor: COLORS.primary,
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
          }}
        >
          <TrendingUp size={13} color={COLORS.primary} />
          <Text style={{ fontSize: 12, fontFamily: "Inter_600SemiBold", color: COLORS.primary }}>
            Level {levelDisplay}
          </Text>
        </View>
      </View>

      {/* Currency */}
      <Text style={{ fontSize: 13, fontFamily: "Cinzel_700Bold", color: COLORS.textSecondary, marginBottom: 12, letterSpacing: 1 }}>
        TREASURY
      </Text>
      <View style={{ flexDirection: "row", gap: 12, marginBottom: 24 }}>
        <View
          style={{
            flex: 1,
            backgroundColor: COLORS.accentMuted,
            borderRadius: 14,
            padding: 16,
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
            borderWidth: 1,
            borderColor: `${COLORS.accent}33`,
          }}
        >
          <Coins size={24} color={COLORS.accent} />
          <View>
            <Text style={{ fontSize: 20, fontFamily: "Cinzel_700Bold", color: COLORS.accent }}>
              {goldDisplay}
            </Text>
            <Text style={{ fontSize: 11, fontFamily: "Inter_400Regular", color: COLORS.textSecondary }}>
              Gold
            </Text>
          </View>
        </View>
        <View
          style={{
            flex: 1,
            backgroundColor: `${COLORS.rare}15`,
            borderRadius: 14,
            padding: 16,
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
            borderWidth: 1,
            borderColor: `${COLORS.rare}33`,
          }}
        >
          <Gem size={24} color={COLORS.rare} />
          <View>
            <Text style={{ fontSize: 20, fontFamily: "Cinzel_700Bold", color: COLORS.rare }}>
              {gemsDisplay}
            </Text>
            <Text style={{ fontSize: 11, fontFamily: "Inter_400Regular", color: COLORS.textSecondary }}>
              Gems
            </Text>
          </View>
        </View>
      </View>

      {/* Stats */}
      <Text style={{ fontSize: 13, fontFamily: "Cinzel_700Bold", color: COLORS.textSecondary, marginBottom: 12, letterSpacing: 1 }}>
        BATTLE RECORD
      </Text>
      <View style={{ flexDirection: "row", gap: 10, marginBottom: 10 }}>
        <StatCard
          icon={<Trophy size={20} color={COLORS.accent} />}
          label="Dungeons Completed"
          value={dungeonsDisplay}
          color={COLORS.accent}
        />
        <StatCard
          icon={<Sword size={20} color={COLORS.success} />}
          label="Battles Won"
          value={battlesWonDisplay}
          color={COLORS.success}
        />
        <StatCard
          icon={<Target size={20} color={COLORS.primary} />}
          label="Win Rate"
          value={winRateDisplay}
          color={COLORS.primary}
        />
      </View>

      {/* Heroes Summary */}
      <View
        style={{
          backgroundColor: COLORS.surface,
          borderRadius: 16,
          padding: 16,
          borderWidth: 1,
          borderColor: COLORS.border,
          flexDirection: "row",
          alignItems: "center",
          gap: 14,
          marginBottom: 32,
          marginTop: 14,
        }}
      >
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            backgroundColor: COLORS.primaryMuted,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <Users size={22} color={COLORS.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 15, fontFamily: "Cinzel_700Bold", color: COLORS.text }}>
            My Heroes
          </Text>
          <Text style={{ fontSize: 13, fontFamily: "Inter_400Regular", color: COLORS.textSecondary }}>
            {heroCount} {heroCount === 1 ? "hero" : "heroes"} in your roster
          </Text>
        </View>
        <Text style={{ fontSize: 22, fontFamily: "Cinzel_700Bold", color: COLORS.primary }}>
          {heroCount}
        </Text>
      </View>

      {/* Sign Out */}
      <AnimatedPressable
        onPress={handleSignOut}
        disabled={signingOut}
        style={{
          backgroundColor: COLORS.dangerMuted,
          borderRadius: 14,
          height: 52,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 10,
          borderWidth: 1,
          borderColor: `${COLORS.danger}44`,
        }}
      >
        {signingOut ? (
          <ActivityIndicator color={COLORS.danger} size="small" />
        ) : (
          <>
            <LogOut size={18} color={COLORS.danger} />
            <Text style={{ fontSize: 15, fontFamily: "Inter_600SemiBold", color: COLORS.danger }}>
              Sign Out
            </Text>
          </>
        )}
      </AnimatedPressable>
    </ScrollView>
  );
}
