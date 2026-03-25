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
import { Heart, Sword, Shield, Zap, Sparkles } from "lucide-react-native";
import { COLORS, RARITY_COLORS } from "@/constants/Colors";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { RarityBadge } from "@/components/RarityBadge";
import { apiGet, apiPut } from "@/utils/api";

interface Hero {
  id: string;
  name: string;
  class: string;
  rarity: "common" | "rare" | "epic" | "legendary";
  base_hp: number;
  base_attack: number;
  base_defense: number;
  base_speed: number;
  ability_name: string;
  ability_description: string;
  ability_damage_multiplier: number;
  image_url: string;
}

interface PlayerHero {
  id: string;
  hero_id: string;
  level: number;
  experience: number;
  current_hp: number;
  is_in_party: boolean;
  party_slot?: number;
  hero: Hero;
}

function resolveImageSource(source: string | number | ImageSourcePropType | undefined): ImageSourcePropType {
  if (!source) return { uri: "" };
  if (typeof source === "string") return { uri: source };
  return source as ImageSourcePropType;
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: number; color: string }) {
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
      <Text style={{ fontSize: 20, fontFamily: "Cinzel_700Bold", color }}>{value}</Text>
      <Text style={{ fontSize: 11, fontFamily: "Inter_400Regular", color: COLORS.textSecondary }}>{label}</Text>
    </View>
  );
}

export default function HeroDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [playerHero, setPlayerHero] = useState<PlayerHero | null>(null);
  const [allHeroes, setAllHeroes] = useState<PlayerHero[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);

  const fetchData = useCallback(async () => {
    console.log(`[HeroDetail] Fetching hero detail for hero_id: ${id}`);
    setLoading(true);
    setError(null);
    try {
      const data = await apiGet<PlayerHero[]>("/api/player/heroes");
      setAllHeroes(data);
      const found = data.find((h) => h.hero_id === id);
      if (!found) throw new Error("Hero not found in your roster");
      setPlayerHero(found);
      console.log(`[HeroDetail] Loaded hero: ${found.hero.name}`);
    } catch (err: any) {
      console.error("[HeroDetail] Error:", err);
      setError(err?.message || "Failed to load hero");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handlePartyToggle = async () => {
    if (!playerHero) return;
    const partyHeroes = allHeroes.filter((h) => h.is_in_party);

    if (playerHero.is_in_party) {
      console.log(`[HeroDetail] Removing ${playerHero.hero.name} from party`);
      setUpdating(true);
      try {
        await apiPut(`/api/player/heroes/${playerHero.id}/party`, { is_in_party: false, party_slot: null });
        await fetchData();
      } catch (err: any) {
        Alert.alert("Error", "Failed to update party.");
      } finally {
        setUpdating(false);
      }
    } else {
      if (partyHeroes.length >= 3) {
        Alert.alert("Party Full", "Remove a hero from your party first.");
        return;
      }
      const usedSlots = partyHeroes.map((h) => h.party_slot || 0);
      const nextSlot = [1, 2, 3].find((s) => !usedSlots.includes(s)) || 1;
      console.log(`[HeroDetail] Adding ${playerHero.hero.name} to party slot ${nextSlot}`);
      setUpdating(true);
      try {
        await apiPut(`/api/player/heroes/${playerHero.id}/party`, { is_in_party: true, party_slot: nextSlot });
        await fetchData();
      } catch (err: any) {
        Alert.alert("Error", "Failed to update party.");
      } finally {
        setUpdating(false);
      }
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  if (error || !playerHero) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background, justifyContent: "center", alignItems: "center", padding: 24 }}>
        <Text style={{ fontSize: 17, fontFamily: "Cinzel_700Bold", color: COLORS.text, textAlign: "center" }}>
          {error || "Hero not found"}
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

  const hero = playerHero.hero;
  const rarityColor = RARITY_COLORS[hero.rarity] || COLORS.common;
  const isInParty = playerHero.is_in_party;
  const multiplierDisplay = `${Number(hero.ability_damage_multiplier).toFixed(1)}x`;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: COLORS.background }}
      contentInsetAdjustmentBehavior="automatic"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 120 }}
    >
      {/* Hero Image Header */}
      <View style={{ height: 280, position: "relative" }}>
        <Image
          source={resolveImageSource(hero.image_url)}
          style={{ width: "100%", height: "100%" }}
          resizeMode="cover"
        />
        <LinearGradient
          colors={["transparent", COLORS.background]}
          style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 160 }}
        />
        <LinearGradient
          colors={[`${rarityColor}22`, "transparent"]}
          style={{ position: "absolute", top: 0, left: 0, right: 0, height: 100 }}
        />
      </View>

      <View style={{ paddingHorizontal: 20, marginTop: -40 }}>
        {/* Name & Rarity */}
        <View style={{ gap: 8, marginBottom: 20 }}>
          <Text
            style={{
              fontSize: 28,
              fontFamily: "Cinzel_700Bold",
              color: COLORS.text,
              textShadowColor: rarityColor,
              textShadowOffset: { width: 0, height: 0 },
              textShadowRadius: 12,
            }}
          >
            {hero.name}
          </Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <RarityBadge rarity={hero.rarity} />
            <View
              style={{
                backgroundColor: COLORS.surfaceSecondary,
                borderRadius: 6,
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderWidth: 1,
                borderColor: COLORS.border,
              }}
            >
              <Text style={{ fontSize: 12, fontFamily: "Inter_600SemiBold", color: COLORS.textSecondary }}>
                {hero.class}
              </Text>
            </View>
            <Text style={{ fontSize: 13, fontFamily: "Inter_600SemiBold", color: COLORS.primary }}>
              Level {playerHero.level}
            </Text>
          </View>
        </View>

        {/* Stats Grid */}
        <Text style={{ fontSize: 14, fontFamily: "Cinzel_700Bold", color: COLORS.textSecondary, marginBottom: 12, letterSpacing: 1 }}>
          STATS
        </Text>
        <View style={{ flexDirection: "row", gap: 10, marginBottom: 10 }}>
          <StatCard icon={<Heart size={20} color={COLORS.danger} />} label="HP" value={hero.base_hp} color={COLORS.danger} />
          <StatCard icon={<Sword size={20} color={COLORS.accent} />} label="ATK" value={hero.base_attack} color={COLORS.accent} />
        </View>
        <View style={{ flexDirection: "row", gap: 10, marginBottom: 24 }}>
          <StatCard icon={<Shield size={20} color={COLORS.rare} />} label="DEF" value={hero.base_defense} color={COLORS.rare} />
          <StatCard icon={<Zap size={20} color={COLORS.success} />} label="SPD" value={hero.base_speed} color={COLORS.success} />
        </View>

        {/* Ability Card */}
        <View
          style={{
            backgroundColor: COLORS.surfaceSecondary,
            borderRadius: 16,
            padding: 16,
            borderWidth: 1,
            borderColor: `${COLORS.primary}33`,
            marginBottom: 28,
            boxShadow: `0 0 20px ${COLORS.primary}22`,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <Sparkles size={18} color={COLORS.primary} />
            <Text style={{ fontSize: 15, fontFamily: "Cinzel_700Bold", color: COLORS.text, flex: 1 }}>
              {hero.ability_name}
            </Text>
            <View
              style={{
                backgroundColor: COLORS.primaryMuted,
                borderRadius: 8,
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderWidth: 1,
                borderColor: COLORS.primary,
              }}
            >
              <Text style={{ fontSize: 12, fontFamily: "Inter_600SemiBold", color: COLORS.primary }}>
                {multiplierDisplay} DMG
              </Text>
            </View>
          </View>
          <Text style={{ fontSize: 14, fontFamily: "Inter_400Regular", color: COLORS.textSecondary, lineHeight: 20 }}>
            {hero.ability_description}
          </Text>
        </View>

        {/* Party Button */}
        <AnimatedPressable
          onPress={handlePartyToggle}
          disabled={updating}
          style={{
            backgroundColor: isInParty ? COLORS.dangerMuted : COLORS.primary,
            borderRadius: 14,
            height: 52,
            justifyContent: "center",
            alignItems: "center",
            borderWidth: 1,
            borderColor: isInParty ? COLORS.danger : COLORS.primary,
            boxShadow: isInParty ? undefined : `0 4px 20px ${COLORS.primary}44`,
          }}
        >
          {updating ? (
            <ActivityIndicator color={isInParty ? COLORS.danger : "#fff"} size="small" />
          ) : (
            <Text
              style={{
                fontSize: 16,
                fontFamily: "Inter_600SemiBold",
                color: isInParty ? COLORS.danger : "#fff",
              }}
            >
              {isInParty ? "Remove from Party" : "Add to Party"}
            </Text>
          )}
        </AnimatedPressable>
      </View>
    </ScrollView>
  );
}
