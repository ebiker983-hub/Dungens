import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  Animated,
  Image,
  ActivityIndicator,
  ImageSourcePropType,
  Platform,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Sword, Sparkles, LogOut, X, Trophy, Skull } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS } from "@/constants/Colors";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { HpBar } from "@/components/HpBar";
import { apiGet, apiPost } from "@/utils/api";

interface BattleHeroState {
  hero_id: string;
  name: string;
  current_hp: number;
  max_hp: number;
  attack: number;
  defense: number;
  speed: number;
  image_url: string;
  ability_name: string;
  ability_damage_multiplier: number;
}

interface BattleEnemyState {
  name: string;
  current_hp: number;
  max_hp: number;
  attack: number;
  defense: number;
  speed: number;
  image_url: string;
}

interface Battle {
  id: string;
  dungeon_id: string;
  status: "in_progress" | "victory" | "defeat";
  current_floor: number;
  hero_states: BattleHeroState[];
  enemy_states: BattleEnemyState[];
  turn_log: { message: string; type: string }[];
  gold_earned: number;
  gems_earned: number;
  experience_earned: number;
}

function resolveImageSource(source: string | number | ImageSourcePropType | undefined): ImageSourcePropType {
  if (!source) return { uri: "" };
  if (typeof source === "string") return { uri: source };
  return source as ImageSourcePropType;
}

export default function BattleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [battle, setBattle] = useState<Battle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedHeroId, setSelectedHeroId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const logScrollRef = useRef<ScrollView>(null);

  const fetchBattle = useCallback(async () => {
    console.log(`[Battle] Fetching battle state: ${id}`);
    try {
      const data = await apiGet<Battle>(`/api/battles/${id}`);
      setBattle(data);
      // Auto-select first living hero
      const firstLiving = data.hero_states.find((h) => h.current_hp > 0);
      if (firstLiving && !selectedHeroId) {
        setSelectedHeroId(firstLiving.hero_id);
      }
    } catch (err: any) {
      console.error("[Battle] Failed to fetch battle:", err);
      setError(err?.message || "Failed to load battle");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchBattle();
  }, [fetchBattle]);

  const performAction = async (actionType: "attack" | "ability" | "flee") => {
    if (!battle || !selectedHeroId) return;
    console.log(`[Battle] Action pressed: ${actionType} with hero ${selectedHeroId}`);
    setActionLoading(true);
    try {
      const updated = await apiPost<Battle>(`/api/battles/${id}/action`, {
        action_type: actionType,
        hero_id: selectedHeroId,
        target_index: 0,
      });
      console.log(`[Battle] Action result — status: ${updated.status}`);
      setBattle(updated);
      // Re-select first living hero after action
      const firstLiving = updated.hero_states.find((h) => h.current_hp > 0);
      if (firstLiving) setSelectedHeroId(firstLiving.hero_id);
      // Scroll log to bottom
      setTimeout(() => logScrollRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (err: any) {
      console.error("[Battle] Action failed:", err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleFlee = () => {
    console.log("[Battle] Flee button pressed");
    performAction("flee");
  };

  const handleContinue = () => {
    console.log("[Battle] Continue after victory pressed");
    router.replace("/(tabs)/(dungeons)");
  };

  const handleRetreat = () => {
    console.log("[Battle] Retreat after defeat pressed");
    router.replace("/(tabs)/(dungeons)");
  };

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator color={COLORS.primary} size="large" />
        <Text style={{ marginTop: 12, fontSize: 14, fontFamily: "Inter_400Regular", color: COLORS.textSecondary }}>
          Entering dungeon...
        </Text>
      </View>
    );
  }

  if (error || !battle) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background, justifyContent: "center", alignItems: "center", padding: 24 }}>
        <Text style={{ fontSize: 17, fontFamily: "Cinzel_700Bold", color: COLORS.text, textAlign: "center" }}>
          {error || "Battle not found"}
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

  const isInProgress = battle.status === "in_progress";
  const isVictory = battle.status === "victory";
  const isDefeat = battle.status === "defeat";
  const recentLogs = battle.turn_log.slice(-5);
  const goldEarned = Number(battle.gold_earned).toLocaleString();
  const gemsEarned = Number(battle.gems_earned).toLocaleString();
  const xpEarned = Number(battle.experience_earned).toLocaleString();

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <LinearGradient
        colors={["rgba(124,92,252,0.08)", "transparent"]}
        style={{ position: "absolute", top: 0, left: 0, right: 0, height: 300 }}
      />

      {/* Top Bar */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 20,
          paddingTop: insets.top + 12,
          paddingBottom: 12,
        }}
      >
        <View
          style={{
            backgroundColor: COLORS.surfaceSecondary,
            borderRadius: 10,
            paddingHorizontal: 14,
            paddingVertical: 6,
            borderWidth: 1,
            borderColor: COLORS.border,
          }}
        >
          <Text style={{ fontSize: 13, fontFamily: "Cinzel_700Bold", color: COLORS.text }}>
            Floor {battle.current_floor}
          </Text>
        </View>
        <AnimatedPressable
          onPress={handleFlee}
          disabled={!isInProgress || actionLoading}
          style={{
            backgroundColor: COLORS.dangerMuted,
            borderRadius: 10,
            paddingHorizontal: 14,
            paddingVertical: 6,
            borderWidth: 1,
            borderColor: `${COLORS.danger}44`,
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
          }}
        >
          <LogOut size={14} color={COLORS.danger} />
          <Text style={{ fontSize: 13, fontFamily: "Inter_600SemiBold", color: COLORS.danger }}>Flee</Text>
        </AnimatedPressable>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Enemies */}
        <Text style={{ fontSize: 12, fontFamily: "Cinzel_400Regular", color: COLORS.textTertiary, letterSpacing: 1, marginBottom: 10, textAlign: "center" }}>
          ENEMIES
        </Text>
        <View style={{ flexDirection: "row", gap: 10, marginBottom: 16, justifyContent: "center" }}>
          {battle.enemy_states.map((enemy, idx) => {
            const isDead = enemy.current_hp <= 0;
            return (
              <View
                key={idx}
                style={{
                  flex: 1,
                  maxWidth: 120,
                  backgroundColor: COLORS.surface,
                  borderRadius: 14,
                  padding: 10,
                  alignItems: "center",
                  gap: 6,
                  borderWidth: 1,
                  borderColor: isDead ? COLORS.divider : `${COLORS.danger}44`,
                  opacity: isDead ? 0.4 : 1,
                }}
              >
                <View style={{ position: "relative" }}>
                  <Image
                    source={resolveImageSource(enemy.image_url)}
                    style={{ width: 72, height: 72, borderRadius: 10 }}
                    resizeMode="cover"
                  />
                  {isDead && (
                    <View
                      style={{
                        position: "absolute",
                        top: 0, left: 0, right: 0, bottom: 0,
                        backgroundColor: "rgba(0,0,0,0.6)",
                        borderRadius: 10,
                        justifyContent: "center",
                        alignItems: "center",
                      }}
                    >
                      <X size={28} color={COLORS.danger} />
                    </View>
                  )}
                </View>
                <Text numberOfLines={1} style={{ fontSize: 11, fontFamily: "Cinzel_400Regular", color: COLORS.text, textAlign: "center" }}>
                  {enemy.name}
                </Text>
                <View style={{ width: "100%" }}>
                  <HpBar current={enemy.current_hp} max={enemy.max_hp} color={COLORS.danger} height={6} showText={false} />
                  <Text style={{ fontSize: 10, fontFamily: "Inter_400Regular", color: COLORS.textSecondary, textAlign: "center", marginTop: 2 }}>
                    {Math.max(0, enemy.current_hp)}/{enemy.max_hp}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>

        {/* Turn Log */}
        <View
          style={{
            backgroundColor: COLORS.surface,
            borderRadius: 12,
            padding: 12,
            borderWidth: 1,
            borderColor: COLORS.border,
            marginBottom: 16,
            minHeight: 80,
          }}
        >
          <ScrollView
            ref={logScrollRef}
            style={{ maxHeight: 100 }}
            showsVerticalScrollIndicator={false}
          >
            {recentLogs.length === 0 ? (
              <Text style={{ fontSize: 12, fontFamily: "Inter_400Regular", color: COLORS.textTertiary, textAlign: "center" }}>
                Battle begins...
              </Text>
            ) : (
              recentLogs.map((log, idx) => {
                const logColor = log.type === "damage" ? COLORS.danger : log.type === "heal" ? COLORS.success : COLORS.textSecondary;
                return (
                  <Text key={idx} style={{ fontSize: 12, fontFamily: "Inter_400Regular", color: logColor, marginBottom: 3, lineHeight: 18 }}>
                    {log.message}
                  </Text>
                );
              })
            )}
          </ScrollView>
        </View>

        {/* Heroes */}
        <Text style={{ fontSize: 12, fontFamily: "Cinzel_400Regular", color: COLORS.textTertiary, letterSpacing: 1, marginBottom: 10, textAlign: "center" }}>
          YOUR PARTY
        </Text>
        <View style={{ flexDirection: "row", gap: 10, marginBottom: 20, justifyContent: "center" }}>
          {battle.hero_states.map((hero) => {
            const isDead = hero.current_hp <= 0;
            const isSelected = selectedHeroId === hero.hero_id;
            return (
              <AnimatedPressable
                key={hero.hero_id}
                onPress={() => {
                  if (!isDead) {
                    console.log(`[Battle] Selected hero: ${hero.name}`);
                    setSelectedHeroId(hero.hero_id);
                  }
                }}
                disabled={isDead}
                style={{
                  flex: 1,
                  maxWidth: 110,
                  backgroundColor: COLORS.surface,
                  borderRadius: 14,
                  padding: 10,
                  alignItems: "center",
                  gap: 6,
                  borderWidth: isSelected ? 2 : 1,
                  borderColor: isSelected ? COLORS.primary : isDead ? COLORS.divider : `${COLORS.success}44`,
                  opacity: isDead ? 0.4 : 1,
                  boxShadow: isSelected ? `0 0 12px ${COLORS.primary}55` : undefined,
                }}
              >
                <View style={{ position: "relative" }}>
                  <Image
                    source={resolveImageSource(hero.image_url)}
                    style={{ width: 64, height: 64, borderRadius: 10 }}
                    resizeMode="cover"
                  />
                  {isDead && (
                    <View
                      style={{
                        position: "absolute",
                        top: 0, left: 0, right: 0, bottom: 0,
                        backgroundColor: "rgba(0,0,0,0.6)",
                        borderRadius: 10,
                        justifyContent: "center",
                        alignItems: "center",
                      }}
                    >
                      <X size={24} color={COLORS.danger} />
                    </View>
                  )}
                </View>
                <Text numberOfLines={1} style={{ fontSize: 10, fontFamily: "Cinzel_400Regular", color: COLORS.text, textAlign: "center" }}>
                  {hero.name}
                </Text>
                <View style={{ width: "100%" }}>
                  <HpBar current={hero.current_hp} max={hero.max_hp} color={COLORS.success} height={6} showText={false} />
                  <Text style={{ fontSize: 10, fontFamily: "Inter_400Regular", color: COLORS.textSecondary, textAlign: "center", marginTop: 2 }}>
                    {Math.max(0, hero.current_hp)}/{hero.max_hp}
                  </Text>
                </View>
              </AnimatedPressable>
            );
          })}
        </View>

        {/* Action Buttons */}
        <View style={{ gap: 10 }}>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <AnimatedPressable
              onPress={() => performAction("attack")}
              disabled={!isInProgress || actionLoading || !selectedHeroId}
              style={{
                flex: 1,
                backgroundColor: COLORS.primary,
                borderRadius: 14,
                height: 52,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                boxShadow: `0 4px 16px ${COLORS.primary}44`,
              }}
            >
              {actionLoading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <>
                  <Sword size={18} color="#fff" />
                  <Text style={{ fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" }}>Attack</Text>
                </>
              )}
            </AnimatedPressable>

            <AnimatedPressable
              onPress={() => performAction("ability")}
              disabled={!isInProgress || actionLoading || !selectedHeroId}
              style={{
                flex: 1,
                backgroundColor: COLORS.surfaceElevated,
                borderRadius: 14,
                height: 52,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                borderWidth: 1,
                borderColor: `${COLORS.epic}55`,
              }}
            >
              <Sparkles size={18} color={COLORS.epic} />
              <Text style={{ fontSize: 15, fontFamily: "Inter_600SemiBold", color: COLORS.epic }}>Ability</Text>
            </AnimatedPressable>
          </View>
        </View>
      </ScrollView>

      {/* Victory Overlay */}
      {isVictory && (
        <View
          style={{
            position: "absolute",
            top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: "rgba(13,15,26,0.92)",
            justifyContent: "center",
            alignItems: "center",
            padding: 32,
          }}
        >
          <LinearGradient
            colors={[`${COLORS.success}22`, "transparent"]}
            style={{ position: "absolute", top: 0, left: 0, right: 0, height: 300 }}
          />
          <View
            style={{
              width: 80,
              height: 80,
              borderRadius: 20,
              backgroundColor: COLORS.successMuted,
              justifyContent: "center",
              alignItems: "center",
              marginBottom: 20,
              borderWidth: 1,
              borderColor: COLORS.success,
            }}
          >
            <Trophy size={40} color={COLORS.success} strokeWidth={1.5} />
          </View>
          <Text style={{ fontSize: 32, fontFamily: "Cinzel_700Bold", color: COLORS.success, marginBottom: 8, textAlign: "center" }}>
            Victory!
          </Text>
          <Text style={{ fontSize: 14, fontFamily: "Inter_400Regular", color: COLORS.textSecondary, marginBottom: 28, textAlign: "center" }}>
            The dungeon has been conquered
          </Text>
          <View style={{ flexDirection: "row", gap: 20, marginBottom: 32 }}>
            <View style={{ alignItems: "center", gap: 4 }}>
              <Text style={{ fontSize: 22, fontFamily: "Cinzel_700Bold", color: COLORS.accent }}>{goldEarned}</Text>
              <Text style={{ fontSize: 12, fontFamily: "Inter_400Regular", color: COLORS.textSecondary }}>Gold</Text>
            </View>
            <View style={{ width: 1, backgroundColor: COLORS.divider }} />
            <View style={{ alignItems: "center", gap: 4 }}>
              <Text style={{ fontSize: 22, fontFamily: "Cinzel_700Bold", color: COLORS.rare }}>{gemsEarned}</Text>
              <Text style={{ fontSize: 12, fontFamily: "Inter_400Regular", color: COLORS.textSecondary }}>Gems</Text>
            </View>
            <View style={{ width: 1, backgroundColor: COLORS.divider }} />
            <View style={{ alignItems: "center", gap: 4 }}>
              <Text style={{ fontSize: 22, fontFamily: "Cinzel_700Bold", color: COLORS.primary }}>{xpEarned}</Text>
              <Text style={{ fontSize: 12, fontFamily: "Inter_400Regular", color: COLORS.textSecondary }}>XP</Text>
            </View>
          </View>
          <AnimatedPressable
            onPress={handleContinue}
            style={{
              backgroundColor: COLORS.success,
              borderRadius: 14,
              height: 52,
              paddingHorizontal: 40,
              justifyContent: "center",
              alignItems: "center",
              boxShadow: `0 4px 20px ${COLORS.success}55`,
            }}
          >
            <Text style={{ fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#fff" }}>Continue</Text>
          </AnimatedPressable>
        </View>
      )}

      {/* Defeat Overlay */}
      {isDefeat && (
        <View
          style={{
            position: "absolute",
            top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: "rgba(13,15,26,0.92)",
            justifyContent: "center",
            alignItems: "center",
            padding: 32,
          }}
        >
          <LinearGradient
            colors={[`${COLORS.danger}22`, "transparent"]}
            style={{ position: "absolute", top: 0, left: 0, right: 0, height: 300 }}
          />
          <View
            style={{
              width: 80,
              height: 80,
              borderRadius: 20,
              backgroundColor: COLORS.dangerMuted,
              justifyContent: "center",
              alignItems: "center",
              marginBottom: 20,
              borderWidth: 1,
              borderColor: COLORS.danger,
            }}
          >
            <Skull size={40} color={COLORS.danger} strokeWidth={1.5} />
          </View>
          <Text style={{ fontSize: 32, fontFamily: "Cinzel_700Bold", color: COLORS.danger, marginBottom: 8, textAlign: "center" }}>
            Defeated!
          </Text>
          <Text style={{ fontSize: 14, fontFamily: "Inter_400Regular", color: COLORS.textSecondary, marginBottom: 32, textAlign: "center" }}>
            Your party has fallen in battle
          </Text>
          <View style={{ gap: 12, width: "100%" }}>
            <AnimatedPressable
              onPress={() => {
                console.log("[Battle] Try Again pressed");
                router.back();
              }}
              style={{
                backgroundColor: COLORS.primary,
                borderRadius: 14,
                height: 52,
                justifyContent: "center",
                alignItems: "center",
                boxShadow: `0 4px 20px ${COLORS.primary}44`,
              }}
            >
              <Text style={{ fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#fff" }}>Try Again</Text>
            </AnimatedPressable>
            <AnimatedPressable
              onPress={handleRetreat}
              style={{
                backgroundColor: COLORS.surfaceSecondary,
                borderRadius: 14,
                height: 52,
                justifyContent: "center",
                alignItems: "center",
                borderWidth: 1,
                borderColor: COLORS.border,
              }}
            >
              <Text style={{ fontSize: 16, fontFamily: "Inter_600SemiBold", color: COLORS.textSecondary }}>Retreat</Text>
            </AnimatedPressable>
          </View>
        </View>
      )}
    </View>
  );
}
