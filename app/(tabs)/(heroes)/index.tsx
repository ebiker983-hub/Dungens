import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  FlatList,
  Animated,
  TouchableOpacity,
  Alert,
  Image,
  ImageSourcePropType,
} from "react-native";
import { useRouter } from "expo-router";
import { Plus, Sword, Shield, Zap, Heart, Users } from "lucide-react-native";
import { COLORS, RARITY_COLORS } from "@/constants/Colors";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { RarityBadge } from "@/components/RarityBadge";
import { HeroSkeletonCard } from "@/components/SkeletonCard";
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

function AnimatedListItem({ index, children }: { index: number; children: React.ReactNode }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 350, delay: index * 60, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 350, delay: index * 60, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <Animated.View style={{ opacity, transform: [{ translateY }] }}>
      {children}
    </Animated.View>
  );
}

export default function HeroRosterScreen() {
  const router = useRouter();
  const [playerHeroes, setPlayerHeroes] = useState<PlayerHero[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingParty, setUpdatingParty] = useState<string | null>(null);

  const fetchHeroes = useCallback(async () => {
    console.log("[HeroRoster] Fetching player heroes");
    setLoading(true);
    setError(null);
    try {
      const data = await apiGet<PlayerHero[]>("/api/player/heroes");
      console.log(`[HeroRoster] Loaded ${data.length} heroes`);
      setPlayerHeroes(data);
    } catch (err: any) {
      console.error("[HeroRoster] Failed to fetch heroes:", err);
      setError(err?.message || "Failed to load heroes");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHeroes();
  }, [fetchHeroes]);

  const partyHeroes = playerHeroes.filter((h) => h.is_in_party).sort((a, b) => (a.party_slot || 0) - (b.party_slot || 0));
  const partyCount = partyHeroes.length;

  const handleAddToParty = async (playerHero: PlayerHero) => {
    if (partyCount >= 3) {
      Alert.alert("Party Full", "Remove a hero from your party first.");
      return;
    }
    const usedSlots = partyHeroes.map((h) => h.party_slot || 0);
    const nextSlot = [1, 2, 3].find((s) => !usedSlots.includes(s)) || 1;
    console.log(`[HeroRoster] Adding hero ${playerHero.hero.name} to party slot ${nextSlot}`);
    setUpdatingParty(playerHero.id);
    try {
      await apiPut(`/api/player/heroes/${playerHero.id}/party`, {
        is_in_party: true,
        party_slot: nextSlot,
      });
      await fetchHeroes();
    } catch (err: any) {
      console.error("[HeroRoster] Failed to add to party:", err);
      Alert.alert("Error", "Failed to update party.");
    } finally {
      setUpdatingParty(null);
    }
  };

  const handleRemoveFromParty = async (playerHero: PlayerHero) => {
    console.log(`[HeroRoster] Removing hero ${playerHero.hero.name} from party`);
    setUpdatingParty(playerHero.id);
    try {
      await apiPut(`/api/player/heroes/${playerHero.id}/party`, {
        is_in_party: false,
        party_slot: null,
      });
      await fetchHeroes();
    } catch (err: any) {
      console.error("[HeroRoster] Failed to remove from party:", err);
      Alert.alert("Error", "Failed to update party.");
    } finally {
      setUpdatingParty(null);
    }
  };

  const partyCountLabel = `${partyCount}/3 in party`;

  const renderPartySlot = (slot: number) => {
    const hero = partyHeroes.find((h) => h.party_slot === slot);
    if (hero) {
      const rarityColor = RARITY_COLORS[hero.hero.rarity] || COLORS.common;
      const hpRatio = hero.hero.base_hp > 0 ? hero.current_hp / hero.hero.base_hp : 0;
      return (
        <AnimatedPressable
          key={slot}
          onPress={() => handleRemoveFromParty(hero)}
          disabled={updatingParty === hero.id}
          style={{
            flex: 1,
            backgroundColor: COLORS.surfaceSecondary,
            borderRadius: 14,
            padding: 10,
            borderWidth: 1.5,
            borderColor: rarityColor,
            alignItems: "center",
            gap: 6,
            boxShadow: `0 0 12px ${rarityColor}33`,
          }}
        >
          <Image
            source={resolveImageSource(hero.hero.image_url)}
            style={{ width: 52, height: 52, borderRadius: 10 }}
            resizeMode="cover"
          />
          <Text
            numberOfLines={1}
            style={{ fontSize: 11, fontFamily: "Cinzel_400Regular", color: COLORS.text, textAlign: "center" }}
          >
            {hero.hero.name}
          </Text>
          <Text style={{ fontSize: 10, fontFamily: "Inter_400Regular", color: COLORS.textSecondary }}>
            Lv.{hero.level}
          </Text>
          <View style={{ width: "100%", height: 4, backgroundColor: "rgba(255,255,255,0.08)", borderRadius: 2, overflow: "hidden" }}>
            <View style={{ width: `${Math.max(0, Math.min(100, hpRatio * 100))}%`, height: "100%", backgroundColor: COLORS.success, borderRadius: 2 }} />
          </View>
        </AnimatedPressable>
      );
    }
    return (
      <View
        key={slot}
        style={{
          flex: 1,
          backgroundColor: COLORS.surfaceSecondary,
          borderRadius: 14,
          padding: 10,
          borderWidth: 1,
          borderColor: COLORS.border,
          borderStyle: "dashed",
          alignItems: "center",
          justifyContent: "center",
          gap: 4,
          minHeight: 110,
        }}
      >
        <Plus size={20} color={COLORS.textTertiary} />
        <Text style={{ fontSize: 11, fontFamily: "Inter_400Regular", color: COLORS.textTertiary }}>
          Empty Slot
        </Text>
      </View>
    );
  };

  const renderHeroCard = ({ item, index }: { item: PlayerHero; index: number }) => {
    const rarityColor = RARITY_COLORS[item.hero.rarity] || COLORS.common;
    const isInParty = item.is_in_party;
    const isUpdating = updatingParty === item.id;
    const partyFull = partyCount >= 3;

    return (
      <AnimatedListItem index={index}>
        <AnimatedPressable
          onPress={() => {
            console.log(`[HeroRoster] Navigating to hero detail: ${item.hero_id}`);
            router.push(`/hero/${item.hero_id}`);
          }}
          style={{
            backgroundColor: COLORS.surface,
            borderRadius: 16,
            marginBottom: 12,
            flexDirection: "row",
            overflow: "hidden",
            borderWidth: 1,
            borderColor: COLORS.border,
          }}
        >
          {/* Rarity strip */}
          <View style={{ width: 4, backgroundColor: rarityColor }} />
          <Image
            source={resolveImageSource(item.hero.image_url)}
            style={{ width: 72, height: 72, margin: 12, borderRadius: 12 }}
            resizeMode="cover"
          />
          <View style={{ flex: 1, paddingVertical: 12, paddingRight: 12, gap: 4 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text numberOfLines={1} style={{ fontSize: 15, fontFamily: "Cinzel_700Bold", color: COLORS.text, flex: 1 }}>
                {item.hero.name}
              </Text>
              <RarityBadge rarity={item.hero.rarity} size="sm" />
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Text style={{ fontSize: 12, fontFamily: "Inter_400Regular", color: COLORS.textSecondary }}>
                {item.hero.class}
              </Text>
              <Text style={{ fontSize: 12, color: COLORS.textTertiary }}>•</Text>
              <Text style={{ fontSize: 12, fontFamily: "Inter_600SemiBold", color: COLORS.primary }}>
                Lv.{item.level}
              </Text>
            </View>
            <View style={{ flexDirection: "row", gap: 10, marginTop: 2 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
                <Heart size={11} color={COLORS.danger} />
                <Text style={{ fontSize: 11, color: COLORS.textSecondary, fontFamily: "Inter_400Regular" }}>
                  {item.hero.base_hp}
                </Text>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
                <Sword size={11} color={COLORS.accent} />
                <Text style={{ fontSize: 11, color: COLORS.textSecondary, fontFamily: "Inter_400Regular" }}>
                  {item.hero.base_attack}
                </Text>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
                <Shield size={11} color={COLORS.rare} />
                <Text style={{ fontSize: 11, color: COLORS.textSecondary, fontFamily: "Inter_400Regular" }}>
                  {item.hero.base_defense}
                </Text>
              </View>
            </View>
          </View>
          <View style={{ justifyContent: "center", paddingRight: 12 }}>
            {isInParty ? (
              <View
                style={{
                  backgroundColor: COLORS.primaryMuted,
                  borderRadius: 8,
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderWidth: 1,
                  borderColor: COLORS.primary,
                }}
              >
                <Text style={{ fontSize: 11, fontFamily: "Inter_600SemiBold", color: COLORS.primary }}>
                  In Party
                </Text>
              </View>
            ) : (
              <AnimatedPressable
                onPress={() => handleAddToParty(item)}
                disabled={partyFull || isUpdating}
                style={{
                  backgroundColor: partyFull ? COLORS.surfaceSecondary : COLORS.primary,
                  borderRadius: 8,
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                }}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontFamily: "Inter_600SemiBold",
                    color: partyFull ? COLORS.textTertiary : "#fff",
                  }}
                >
                  {partyFull ? "Full" : "+ Party"}
                </Text>
              </AnimatedPressable>
            )}
          </View>
        </AnimatedPressable>
      </AnimatedListItem>
    );
  };

  if (error) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background, justifyContent: "center", alignItems: "center", padding: 24 }}>
        <Sword size={48} color={COLORS.danger} strokeWidth={1.5} />
        <Text style={{ fontSize: 18, fontFamily: "Cinzel_700Bold", color: COLORS.text, marginTop: 16, textAlign: "center" }}>
          Failed to load heroes
        </Text>
        <Text style={{ fontSize: 14, fontFamily: "Inter_400Regular", color: COLORS.textSecondary, marginTop: 8, textAlign: "center" }}>
          {error}
        </Text>
        <AnimatedPressable
          onPress={fetchHeroes}
          style={{
            marginTop: 20,
            backgroundColor: COLORS.primary,
            borderRadius: 12,
            paddingHorizontal: 24,
            paddingVertical: 12,
          }}
        >
          <Text style={{ color: "#fff", fontFamily: "Inter_600SemiBold", fontSize: 15 }}>Try Again</Text>
        </AnimatedPressable>
      </View>
    );
  }

  return (
    <FlatList
      data={loading ? [] : playerHeroes}
      keyExtractor={(item) => item.id}
      renderItem={renderHeroCard}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120, paddingTop: 8 }}
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={
        <View style={{ marginBottom: 20 }}>
          {/* Party count badge */}
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 16 }}>
            <Users size={16} color={COLORS.primary} />
            <Text style={{ fontSize: 13, fontFamily: "Inter_600SemiBold", color: COLORS.textSecondary }}>
              {partyCountLabel}
            </Text>
          </View>

          {/* Party slots */}
          <View style={{ flexDirection: "row", gap: 10, marginBottom: 24 }}>
            {[1, 2, 3].map(renderPartySlot)}
          </View>

          <Text style={{ fontSize: 16, fontFamily: "Cinzel_700Bold", color: COLORS.text, marginBottom: 4 }}>
            All Heroes
          </Text>
          <View style={{ height: 1, backgroundColor: COLORS.divider, marginBottom: 12 }} />

          {loading && (
            <View>
              {[0, 1, 2, 3].map((i) => <HeroSkeletonCard key={i} />)}
            </View>
          )}
        </View>
      }
      ListEmptyComponent={
        !loading ? (
          <View style={{ alignItems: "center", paddingTop: 40, gap: 12 }}>
            <View
              style={{
                width: 72,
                height: 72,
                borderRadius: 20,
                backgroundColor: COLORS.primaryMuted,
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <Sword size={32} color={COLORS.primary} strokeWidth={1.5} />
            </View>
            <Text style={{ fontSize: 17, fontFamily: "Cinzel_700Bold", color: COLORS.text }}>
              No heroes yet
            </Text>
            <Text style={{ fontSize: 14, fontFamily: "Inter_400Regular", color: COLORS.textSecondary, textAlign: "center", maxWidth: 260 }}>
              Visit the Shop to summon powerful heroes for your party
            </Text>
          </View>
        ) : null
      }
    />
  );
}
