import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
  ImageSourcePropType,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import {
  Layers,
  TrendingUp,
  Skull,
  Heart,
  Sword,
  Shield,
  Coins,
  Gem,
  Star,
  Users,
} from "lucide-react-native";
import { COLORS, DIFFICULTY_COLORS, RARITY_COLORS } from "@/constants/Colors";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { RarityBadge } from "@/components/RarityBadge";
import { apiGet, apiPost } from "@/utils/api";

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

interface Hero {
  id: string;
  name: string;
  class: string;
  rarity: "common" | "rare" | "epic" | "legendary";
  image_url: string;
}

interface PlayerHero {
  id: string;
  hero_id: string;
  level: number;
  is_in_party: boolean;
  party_slot?: number;
  hero: Hero;
}

function resolveImageSource(source: string | number | ImageSourcePropType | undefined): ImageSourcePropType {
  if (!source) return { uri: "" };
  if (typeof source === "string") return { uri: source };
  return source as ImageSourcePropType;
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: COLORS.divider }}>
      {icon}
      <Text style={{ fontSize: 14, fontFamily: "Inter_400Regular", color: COLORS.textSecondary, flex: 1 }}>{label}</Text>
      <Text style={{ fontSize: 14, fontFamily: "Inter_600SemiBold", color: COLORS.text }}>{value}</Text>
    </View>
  );
}

export default function DungeonDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [dungeon, setDungeon] = useState<Dungeon | null>(null);
  const [partyHeroes, setPartyHeroes] = useState<PlayerHero[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  const fetchData = useCallback(async () => {
    console.log(`[DungeonDetail] Fetching dungeon: ${id}`);
    setLoading(true);
    setError(null);
    try {
      const [dungeonData, heroesData] = await Promise.all([
        apiGet<Dungeon>(`/api/dungeons/${id}`),
        apiGet<PlayerHero[]>("/api/player/heroes"),
      ]);
      setDungeon(dungeonData);
      setPartyHeroes(heroesData.filter((h) => h.is_in_party).sort((a, b) => (a.party_slot || 0) - (b.party_slot || 0)));
      console.log(`[DungeonDetail] Loaded dungeon: ${dungeonData.name}`);
    } catch (err: any) {
      console.error("[DungeonDetail] Error:", err);
      setError(err?.message || "Failed to load dungeon");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleStartBattle = async () => {
    if (!dungeon) return;
    if (partyHeroes.length === 0) {
      Alert.alert("No Party", "Add heroes to your party before entering a dungeon.");
      return;
    }
    console.log(`[DungeonDetail] Starting battle for dungeon: ${dungeon.id}`);
    setStarting(true);
    try {
      const battle = await apiPost<{ id: string }>("/api/battles", { dungeon_id: dungeon.id });
      console.log(`[DungeonDetail] Battle started: ${battle.id}`);
      router.push(`/battle/${battle.id}`);
    } catch (err: any) {
      console.error("[DungeonDetail] Failed to start battle:", err);
      Alert.alert("Failed to start battle", err?.message || "Please try again.");
    } finally {
      setStarting(false);
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  if (error || !dungeon) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background, justifyContent: "center", alignItems: "center", padding: 24 }}>
        <Text style={{ fontSize: 17, fontFamily: "Cinzel_700Bold", color: COLORS.text, textAlign: "center" }}>
          {error || "Dungeon not found"}
        </Text>
        <AnimatedPressable
          onPress={() => router.back()}
          style={{ marginTop: 16, backgroundColor: COLORS.primary, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12 }}
        >
          <Text style={{ color: "#fff", fontFamily: "Inter_600SemiBold" }}>Go Back</Text>
        </AnimatedPressable>
      </View>
    );
  }

  const diffColor = DIFFICULTY_COLORS[dungeon.difficulty] || COLORS.textSecondary;
  const diffLabel = dungeon.difficulty.charAt(0).toUpperCase() + dungeon.difficulty.slice(1);
  const rewardGold = Number(dungeon.reward_gold).toLocaleString();
  const rewardGems = Number(dungeon.reward_gems).toLocaleString();
  const rewardXP = Number(dungeon.reward_experience).toLocaleString();
  const bossHp = Number(dungeon.boss_hp).toLocaleString();
  const bossAtk = Number(dungeon.boss_attack).toLocaleString();
  const bossDef = Number(dungeon.boss_defense).toLocaleString();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: COLORS.background }}
      contentInsetAdjustmentBehavior="automatic"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 120 }}
    >
      {/* Header Image */}
      <View style={{ height: 300, position: "relative" }}>
        <Image
          source={resolveImageSource(dungeon.image_url)}
          style={{ width: "100%", height: "100%" }}
          resizeMode="cover"
        />
        <LinearGradient
          colors={["transparent", COLORS.background]}
          style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 180 }}
        />
        {/* Difficulty badge — top right */}
        <View
          style={{
            position: "absolute",
            top: 16,
            right: 16,
            backgroundColor: `${diffColor}22`,
            borderRadius: 8,
            paddingHorizontal: 12,
            paddingVertical: 5,
            borderWidth: 1,
            borderColor: `${diffColor}66`,
          }}
        >
          <Text style={{ fontSize: 12, fontFamily: "Inter_600SemiBold", color: diffColor, textTransform: "uppercase", letterSpacing: 0.5 }}>
            {diffLabel}
          </Text>
        </View>
      </View>

      <View style={{ paddingHorizontal: 20, marginTop: -60 }}>
        {/* Title */}
        <Text
          style={{
            fontSize: 28,
            fontFamily: "Cinzel_700Bold",
            color: COLORS.text,
            marginBottom: 8,
            textShadowColor: diffColor,
            textShadowOffset: { width: 0, height: 0 },
            textShadowRadius: 10,
          }}
        >
          {dungeon.name}
        </Text>
        <Text style={{ fontSize: 14, fontFamily: "Inter_400Regular", color: COLORS.textSecondary, lineHeight: 20, marginBottom: 24 }}>
          {dungeon.description}
        </Text>

        {/* Stats */}
        <View
          style={{
            backgroundColor: COLORS.surface,
            borderRadius: 16,
            padding: 4,
            borderWidth: 1,
            borderColor: COLORS.border,
            marginBottom: 20,
          }}
        >
          <InfoRow icon={<Layers size={16} color={COLORS.primary} />} label="Floors" value={String(dungeon.floors)} />
          <InfoRow icon={<TrendingUp size={16} color={COLORS.success} />} label="Min Level" value={String(dungeon.min_level)} />
          <InfoRow icon={<Skull size={16} color={COLORS.danger} />} label="Boss" value={dungeon.boss_name} />
        </View>

        {/* Rewards */}
        <Text style={{ fontSize: 14, fontFamily: "Cinzel_700Bold", color: COLORS.textSecondary, marginBottom: 12, letterSpacing: 1 }}>
          REWARDS
        </Text>
        <View style={{ flexDirection: "row", gap: 10, marginBottom: 24 }}>
          <View style={{ flex: 1, backgroundColor: COLORS.accentMuted, borderRadius: 14, padding: 14, alignItems: "center", gap: 6, borderWidth: 1, borderColor: `${COLORS.accent}33` }}>
            <Coins size={20} color={COLORS.accent} />
            <Text style={{ fontSize: 18, fontFamily: "Cinzel_700Bold", color: COLORS.accent }}>{rewardGold}</Text>
            <Text style={{ fontSize: 11, fontFamily: "Inter_400Regular", color: COLORS.textSecondary }}>Gold</Text>
          </View>
          <View style={{ flex: 1, backgroundColor: `${COLORS.rare}15`, borderRadius: 14, padding: 14, alignItems: "center", gap: 6, borderWidth: 1, borderColor: `${COLORS.rare}33` }}>
            <Gem size={20} color={COLORS.rare} />
            <Text style={{ fontSize: 18, fontFamily: "Cinzel_700Bold", color: COLORS.rare }}>{rewardGems}</Text>
            <Text style={{ fontSize: 11, fontFamily: "Inter_400Regular", color: COLORS.textSecondary }}>Gems</Text>
          </View>
          <View style={{ flex: 1, backgroundColor: COLORS.primaryMuted, borderRadius: 14, padding: 14, alignItems: "center", gap: 6, borderWidth: 1, borderColor: `${COLORS.primary}33` }}>
            <Star size={20} color={COLORS.primary} />
            <Text style={{ fontSize: 18, fontFamily: "Cinzel_700Bold", color: COLORS.primary }}>{rewardXP}</Text>
            <Text style={{ fontSize: 11, fontFamily: "Inter_400Regular", color: COLORS.textSecondary }}>XP</Text>
          </View>
        </View>

        {/* Boss Section */}
        <Text style={{ fontSize: 14, fontFamily: "Cinzel_700Bold", color: COLORS.textSecondary, marginBottom: 12, letterSpacing: 1 }}>
          BOSS
        </Text>
        <View
          style={{
            backgroundColor: COLORS.surface,
            borderRadius: 16,
            padding: 16,
            borderWidth: 1,
            borderColor: `${COLORS.danger}33`,
            marginBottom: 24,
            flexDirection: "row",
            gap: 14,
            alignItems: "center",
          }}
        >
          <Image
            source={resolveImageSource(dungeon.boss_image_url)}
            style={{ width: 72, height: 72, borderRadius: 12 }}
            resizeMode="cover"
          />
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={{ fontSize: 16, fontFamily: "Cinzel_700Bold", color: COLORS.text }}>{dungeon.boss_name}</Text>
            <View style={{ flexDirection: "row", gap: 12 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <Heart size={13} color={COLORS.danger} />
                <Text style={{ fontSize: 12, color: COLORS.textSecondary, fontFamily: "Inter_400Regular" }}>{bossHp}</Text>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <Sword size={13} color={COLORS.accent} />
                <Text style={{ fontSize: 12, color: COLORS.textSecondary, fontFamily: "Inter_400Regular" }}>{bossAtk}</Text>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <Shield size={13} color={COLORS.rare} />
                <Text style={{ fontSize: 12, color: COLORS.textSecondary, fontFamily: "Inter_400Regular" }}>{bossDef}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Party Preview */}
        <Text style={{ fontSize: 14, fontFamily: "Cinzel_700Bold", color: COLORS.textSecondary, marginBottom: 12, letterSpacing: 1 }}>
          YOUR PARTY
        </Text>
        {partyHeroes.length === 0 ? (
          <View
            style={{
              backgroundColor: COLORS.surface,
              borderRadius: 14,
              padding: 16,
              borderWidth: 1,
              borderColor: COLORS.border,
              alignItems: "center",
              marginBottom: 24,
              gap: 6,
            }}
          >
            <Users size={24} color={COLORS.textTertiary} />
            <Text style={{ fontSize: 13, fontFamily: "Inter_400Regular", color: COLORS.textSecondary }}>
              No heroes in party — add heroes from the Heroes tab
            </Text>
          </View>
        ) : (
          <View style={{ flexDirection: "row", gap: 10, marginBottom: 24 }}>
            {partyHeroes.map((ph) => {
              const rarityColor = RARITY_COLORS[ph.hero.rarity] || COLORS.common;
              return (
                <View
                  key={ph.id}
                  style={{
                    flex: 1,
                    backgroundColor: COLORS.surfaceSecondary,
                    borderRadius: 12,
                    padding: 10,
                    alignItems: "center",
                    gap: 6,
                    borderWidth: 1,
                    borderColor: rarityColor,
                  }}
                >
                  <Image
                    source={resolveImageSource(ph.hero.image_url)}
                    style={{ width: 44, height: 44, borderRadius: 8 }}
                    resizeMode="cover"
                  />
                  <Text numberOfLines={1} style={{ fontSize: 10, fontFamily: "Cinzel_400Regular", color: COLORS.text, textAlign: "center" }}>
                    {ph.hero.name}
                  </Text>
                  <Text style={{ fontSize: 10, fontFamily: "Inter_400Regular", color: COLORS.textSecondary }}>
                    Lv.{ph.level}
                  </Text>
                </View>
              );
            })}
          </View>
        )}

        {/* Start Battle Button */}
        <AnimatedPressable
          onPress={handleStartBattle}
          disabled={starting || dungeon.is_locked || partyHeroes.length === 0}
          style={{
            backgroundColor: dungeon.is_locked ? COLORS.surfaceSecondary : COLORS.primary,
            borderRadius: 14,
            height: 56,
            justifyContent: "center",
            alignItems: "center",
            boxShadow: dungeon.is_locked ? undefined : `0 4px 24px ${COLORS.primary}55`,
          }}
        >
          {starting ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text
              style={{
                fontSize: 17,
                fontFamily: "Cinzel_700Bold",
                color: dungeon.is_locked ? COLORS.textTertiary : "#fff",
                letterSpacing: 1,
              }}
            >
              {dungeon.is_locked ? "Dungeon Locked" : "Start Battle"}
            </Text>
          )}
        </AnimatedPressable>
      </View>
    </ScrollView>
  );
}
