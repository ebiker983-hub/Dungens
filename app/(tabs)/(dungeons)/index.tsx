import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  FlatList,
  Animated,
  Image,
  ImageSourcePropType,
  StyleSheet,
} from "react-native";
import { useRouter } from "expo-router";
import { Map, Lock, Coins, Gem, ChevronRight } from "lucide-react-native";
import { LinearGradient } from "expo-linear-gradient";
import { COLORS, DIFFICULTY_COLORS } from "@/constants/Colors";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { DungeonSkeletonCard } from "@/components/SkeletonCard";
import { apiGet } from "@/utils/api";

interface Dungeon {
  id: string;
  name: string;
  description: string;
  difficulty: "easy" | "medium" | "hard" | "legendary";
  min_level: number;
  floors: number;
  boss_name: string;
  boss_hp: number;
  boss_attack: number;
  boss_defense: number;
  boss_image_url: string;
  reward_gold: number;
  reward_gems: number;
  reward_experience: number;
  image_url: string;
  is_locked: boolean;
  unlock_level: number;
}

function resolveImageSource(source: string | number | ImageSourcePropType | undefined): ImageSourcePropType {
  if (!source) return { uri: "" };
  if (typeof source === "string") return { uri: source };
  return source as ImageSourcePropType;
}

function AnimatedListItem({ index, children }: { index: number; children: React.ReactNode }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(16)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 400, delay: index * 80, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 400, delay: index * 80, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <Animated.View style={{ opacity, transform: [{ translateY }] }}>
      {children}
    </Animated.View>
  );
}

export default function DungeonMapScreen() {
  const router = useRouter();
  const [dungeons, setDungeons] = useState<Dungeon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDungeons = useCallback(async () => {
    console.log("[DungeonMap] Fetching dungeons");
    setLoading(true);
    setError(null);
    try {
      const data = await apiGet<Dungeon[]>("/api/dungeons");
      console.log(`[DungeonMap] Loaded ${data.length} dungeons`);
      setDungeons(data);
    } catch (err: any) {
      console.error("[DungeonMap] Failed to fetch dungeons:", err);
      setError(err?.message || "Failed to load dungeons");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDungeons();
  }, [fetchDungeons]);

  const renderDungeonCard = ({ item, index }: { item: Dungeon; index: number }) => {
    const diffColor = DIFFICULTY_COLORS[item.difficulty] || COLORS.textSecondary;
    const diffLabel = item.difficulty.charAt(0).toUpperCase() + item.difficulty.slice(1);
    const floorLabel = `Floors 1–${item.floors}`;
    const minLevelLabel = `Min Lv.${item.min_level}`;
    const rewardGold = Number(item.reward_gold).toLocaleString();
    const rewardGems = Number(item.reward_gems).toLocaleString();

    return (
      <AnimatedListItem index={index}>
        <AnimatedPressable
          onPress={() => {
            console.log(`[DungeonMap] Navigating to dungeon: ${item.id} (${item.name})`);
            router.push(`/dungeon/${item.id}`);
          }}
          style={{
            borderRadius: 20,
            marginBottom: 16,
            overflow: "hidden",
            borderWidth: 1,
            borderColor: item.is_locked ? COLORS.border : `${diffColor}33`,
            boxShadow: item.is_locked ? undefined : `0 4px 20px ${diffColor}22`,
          }}
        >
          {/* Background Image */}
          <View style={{ height: 180, position: "relative" }}>
            <Image
              source={resolveImageSource(item.image_url)}
              style={{ width: "100%", height: "100%" }}
              resizeMode="cover"
            />
            <LinearGradient
              colors={["transparent", "rgba(13,15,26,0.95)"]}
              style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 120 }}
            />
            {item.is_locked && (
              <View
                style={{
                  ...StyleSheet.absoluteFillObject,
                  backgroundColor: "rgba(13,15,26,0.75)",
                  justifyContent: "center",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <Lock size={32} color={COLORS.textSecondary} strokeWidth={1.5} />
                <Text style={{ fontSize: 14, fontFamily: "Inter_600SemiBold", color: COLORS.textSecondary }}>
                  Requires Level {item.unlock_level}
                </Text>
              </View>
            )}
            {/* Difficulty badge — top right to avoid back button collision */}
            <View
              style={{
                position: "absolute",
                top: 12,
                right: 12,
                backgroundColor: `${diffColor}22`,
                borderRadius: 8,
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderWidth: 1,
                borderColor: `${diffColor}66`,
              }}
            >
              <Text style={{ fontSize: 11, fontFamily: "Inter_600SemiBold", color: diffColor, textTransform: "uppercase", letterSpacing: 0.5 }}>
                {diffLabel}
              </Text>
            </View>
          </View>

          {/* Content */}
          <View style={{ backgroundColor: COLORS.surface, padding: 16, gap: 10 }}>
            <Text style={{ fontSize: 20, fontFamily: "Cinzel_700Bold", color: COLORS.text }}>
              {item.name}
            </Text>

            <View style={{ flexDirection: "row", gap: 12 }}>
              <Text style={{ fontSize: 12, fontFamily: "Inter_400Regular", color: COLORS.textSecondary }}>
                {floorLabel}
              </Text>
              <Text style={{ fontSize: 12, color: COLORS.textTertiary }}>•</Text>
              <Text style={{ fontSize: 12, fontFamily: "Inter_400Regular", color: COLORS.textSecondary }}>
                {minLevelLabel}
              </Text>
            </View>

            {/* Rewards */}
            <View style={{ flexDirection: "row", gap: 16 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <Coins size={14} color={COLORS.accent} />
                <Text style={{ fontSize: 13, fontFamily: "Inter_600SemiBold", color: COLORS.accent }}>
                  {rewardGold}
                </Text>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <Gem size={14} color={COLORS.rare} />
                <Text style={{ fontSize: 13, fontFamily: "Inter_600SemiBold", color: COLORS.rare }}>
                  {rewardGems}
                </Text>
              </View>
            </View>

            {/* Boss preview */}
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Image
                source={resolveImageSource(item.boss_image_url)}
                style={{ width: 28, height: 28, borderRadius: 6 }}
                resizeMode="cover"
              />
              <Text style={{ fontSize: 12, fontFamily: "Inter_400Regular", color: COLORS.textSecondary }}>
                Boss:
              </Text>
              <Text style={{ fontSize: 12, fontFamily: "Inter_600SemiBold", color: COLORS.text }}>
                {item.boss_name}
              </Text>
            </View>

            {/* Enter button */}
            <AnimatedPressable
              onPress={() => {
                console.log(`[DungeonMap] Enter dungeon pressed: ${item.id}`);
                router.push(`/dungeon/${item.id}`);
              }}
              disabled={item.is_locked}
              style={{
                backgroundColor: item.is_locked ? COLORS.surfaceSecondary : COLORS.primary,
                borderRadius: 12,
                height: 44,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                marginTop: 4,
              }}
            >
              <Text
                style={{
                  fontSize: 14,
                  fontFamily: "Inter_600SemiBold",
                  color: item.is_locked ? COLORS.textTertiary : "#fff",
                }}
              >
                {item.is_locked ? `Locked — Level ${item.unlock_level}` : "Enter Dungeon"}
              </Text>
              {!item.is_locked && <ChevronRight size={16} color="#fff" />}
            </AnimatedPressable>
          </View>
        </AnimatedPressable>
      </AnimatedListItem>
    );
  };

  if (error) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background, justifyContent: "center", alignItems: "center", padding: 24 }}>
        <Map size={48} color={COLORS.danger} strokeWidth={1.5} />
        <Text style={{ fontSize: 18, fontFamily: "Cinzel_700Bold", color: COLORS.text, marginTop: 16, textAlign: "center" }}>
          Failed to load dungeons
        </Text>
        <Text style={{ fontSize: 14, fontFamily: "Inter_400Regular", color: COLORS.textSecondary, marginTop: 8, textAlign: "center" }}>
          {error}
        </Text>
        <AnimatedPressable
          onPress={fetchDungeons}
          style={{ marginTop: 20, backgroundColor: COLORS.primary, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12 }}
        >
          <Text style={{ color: "#fff", fontFamily: "Inter_600SemiBold", fontSize: 15 }}>Try Again</Text>
        </AnimatedPressable>
      </View>
    );
  }

  return (
    <FlatList
      data={loading ? [] : dungeons}
      keyExtractor={(item) => item.id}
      renderItem={renderDungeonCard}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120, paddingTop: 8 }}
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={
        loading ? (
          <View>
            {[0, 1, 2].map((i) => <DungeonSkeletonCard key={i} />)}
          </View>
        ) : null
      }
      ListEmptyComponent={
        !loading ? (
          <View style={{ alignItems: "center", paddingTop: 60, gap: 12 }}>
            <View style={{ width: 72, height: 72, borderRadius: 20, backgroundColor: COLORS.primaryMuted, justifyContent: "center", alignItems: "center" }}>
              <Map size={32} color={COLORS.primary} strokeWidth={1.5} />
            </View>
            <Text style={{ fontSize: 17, fontFamily: "Cinzel_700Bold", color: COLORS.text }}>No dungeons found</Text>
          </View>
        ) : null
      }
    />
  );
}


