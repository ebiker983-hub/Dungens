import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  FlatList,
  Animated,
  Image,
  Alert,
  ImageSourcePropType,
  ScrollView,
} from "react-native";
import { Coins, Gem, ShoppingBag } from "lucide-react-native";
import { COLORS, RARITY_COLORS } from "@/constants/Colors";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { RarityBadge } from "@/components/RarityBadge";
import { ShopSkeletonCard } from "@/components/SkeletonCard";
import { apiGet, apiPost } from "@/utils/api";
import { Stack } from "expo-router";

interface ShopItem {
  id: string;
  name: string;
  description: string;
  type: "hero_summon" | "gold_pack" | "gem_pack" | "equipment";
  cost_gold?: number;
  cost_gems?: number;
  value?: number;
  rarity: "common" | "rare" | "epic" | "legendary";
  image_url: string;
}

interface PlayerProgress {
  id: string;
  gold: number;
  gems: number;
  total_level: number;
  dungeons_completed: number;
  battles_won: number;
  battles_lost: number;
}

function resolveImageSource(source: string | number | ImageSourcePropType | undefined): ImageSourcePropType {
  if (!source) return { uri: "" };
  if (typeof source === "string") return { uri: source };
  return source as ImageSourcePropType;
}

const TYPE_FILTERS = ["All", "Summon", "Gold", "Gems"] as const;
type FilterType = typeof TYPE_FILTERS[number];

function AnimatedListItem({ index, children }: { index: number; children: React.ReactNode }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 300, delay: index * 50, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 300, delay: index * 50, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <Animated.View style={{ opacity, transform: [{ translateY }], flex: 1 }}>
      {children}
    </Animated.View>
  );
}

export default function ShopScreen() {
  const [items, setItems] = useState<ShopItem[]>([]);
  const [progress, setProgress] = useState<PlayerProgress | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterType>("All");
  const [purchasing, setPurchasing] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    console.log("[Shop] Fetching shop items and player progress");
    setLoading(true);
    setError(null);
    try {
      const [shopData, progressData] = await Promise.all([
        apiGet<ShopItem[]>("/api/shop"),
        apiGet<PlayerProgress>("/api/player/progress"),
      ]);
      console.log(`[Shop] Loaded ${shopData.length} items`);
      setItems(shopData);
      setProgress(progressData);
    } catch (err: any) {
      console.error("[Shop] Failed to fetch:", err);
      setError(err?.message || "Failed to load shop");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handlePurchase = async (item: ShopItem) => {
    console.log(`[Shop] Purchase pressed: ${item.name} (${item.id})`);
    setPurchasing(item.id);
    try {
      const result = await apiPost<{ success: boolean; new_hero?: { name: string; rarity: string }; message?: string }>(
        "/api/shop/purchase",
        { shop_item_id: item.id }
      );
      console.log(`[Shop] Purchase result:`, result);
      if (result.new_hero) {
        Alert.alert(
          "New Hero Summoned!",
          `You summoned ${result.new_hero.name} (${result.new_hero.rarity})!`
        );
      } else {
        Alert.alert("Purchase Successful", result.message || `${item.name} purchased!`);
      }
      // Refresh progress
      const progressData = await apiGet<PlayerProgress>("/api/player/progress");
      setProgress(progressData);
    } catch (err: any) {
      console.error("[Shop] Purchase failed:", err);
      Alert.alert("Purchase Failed", err?.message || "Please try again.");
    } finally {
      setPurchasing(null);
    }
  };

  const filteredItems = items.filter((item) => {
    if (filter === "All") return true;
    if (filter === "Summon") return item.type === "hero_summon";
    if (filter === "Gold") return item.type === "gold_pack";
    if (filter === "Gems") return item.type === "gem_pack";
    return true;
  });

  const goldDisplay = progress ? Number(progress.gold).toLocaleString() : "—";
  const gemsDisplay = progress ? Number(progress.gems).toLocaleString() : "—";

  const renderItem = ({ item, index }: { item: ShopItem; index: number }) => {
    const rarityColor = RARITY_COLORS[item.rarity] || COLORS.common;
    const isPurchasing = purchasing === item.id;
    const costGold = item.cost_gold != null ? Number(item.cost_gold).toLocaleString() : null;
    const costGems = item.cost_gems != null ? Number(item.cost_gems).toLocaleString() : null;
    const typeLabel = item.type === "hero_summon" ? "Summon" : item.type === "gold_pack" ? "Gold Pack" : item.type === "gem_pack" ? "Gem Pack" : "Equipment";

    return (
      <AnimatedListItem index={index}>
        <View
          style={{
            backgroundColor: COLORS.surface,
            borderRadius: 16,
            overflow: "hidden",
            borderWidth: 1,
            borderColor: `${rarityColor}44`,
            flex: 1,
            boxShadow: `0 0 12px ${rarityColor}22`,
          }}
        >
          <Image
            source={resolveImageSource(item.image_url)}
            style={{ width: "100%", height: 120 }}
            resizeMode="cover"
          />
          <View style={{ padding: 12, gap: 6 }}>
            <Text numberOfLines={1} style={{ fontSize: 13, fontFamily: "Cinzel_700Bold", color: COLORS.text }}>
              {item.name}
            </Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <RarityBadge rarity={item.rarity} size="sm" />
              <View
                style={{
                  backgroundColor: COLORS.surfaceSecondary,
                  borderRadius: 4,
                  paddingHorizontal: 6,
                  paddingVertical: 2,
                }}
              >
                <Text style={{ fontSize: 10, fontFamily: "Inter_400Regular", color: COLORS.textSecondary }}>
                  {typeLabel}
                </Text>
              </View>
            </View>
            {/* Cost */}
            <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
              {costGold && (
                <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
                  <Coins size={12} color={COLORS.accent} />
                  <Text style={{ fontSize: 12, fontFamily: "Inter_600SemiBold", color: COLORS.accent }}>
                    {costGold}
                  </Text>
                </View>
              )}
              {costGems && (
                <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
                  <Gem size={12} color={COLORS.rare} />
                  <Text style={{ fontSize: 12, fontFamily: "Inter_600SemiBold", color: COLORS.rare }}>
                    {costGems}
                  </Text>
                </View>
              )}
            </View>
            <AnimatedPressable
              onPress={() => handlePurchase(item)}
              disabled={isPurchasing || purchasing !== null}
              style={{
                backgroundColor: isPurchasing ? COLORS.surfaceSecondary : COLORS.primary,
                borderRadius: 10,
                height: 36,
                justifyContent: "center",
                alignItems: "center",
                marginTop: 4,
              }}
            >
              <Text style={{ fontSize: 13, fontFamily: "Inter_600SemiBold", color: isPurchasing ? COLORS.textTertiary : "#fff" }}>
                {isPurchasing ? "Buying..." : "Buy"}
              </Text>
            </AnimatedPressable>
          </View>
        </View>
      </AnimatedListItem>
    );
  };

  if (error) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background, justifyContent: "center", alignItems: "center", padding: 24 }}>
        <ShoppingBag size={48} color={COLORS.danger} strokeWidth={1.5} />
        <Text style={{ fontSize: 18, fontFamily: "Cinzel_700Bold", color: COLORS.text, marginTop: 16, textAlign: "center" }}>
          Shop unavailable
        </Text>
        <Text style={{ fontSize: 14, fontFamily: "Inter_400Regular", color: COLORS.textSecondary, marginTop: 8, textAlign: "center" }}>
          {error}
        </Text>
        <AnimatedPressable
          onPress={fetchData}
          style={{ marginTop: 20, backgroundColor: COLORS.primary, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12 }}
        >
          <Text style={{ color: "#fff", fontFamily: "Inter_600SemiBold", fontSize: 15 }}>Try Again</Text>
        </AnimatedPressable>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <View style={{ flexDirection: "row", gap: 12, marginRight: 4 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <Coins size={14} color={COLORS.accent} />
                <Text style={{ fontSize: 13, fontFamily: "Inter_600SemiBold", color: COLORS.accent }}>
                  {goldDisplay}
                </Text>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <Gem size={14} color={COLORS.rare} />
                <Text style={{ fontSize: 13, fontFamily: "Inter_600SemiBold", color: COLORS.rare }}>
                  {gemsDisplay}
                </Text>
              </View>
            </View>
          ),
        }}
      />
      <FlatList
        data={loading ? [] : filteredItems}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={{ gap: 12 }}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120, paddingTop: 8, gap: 12 }}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={{ marginBottom: 8 }}>
            {/* Filter tabs */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 4 }}>
              <View style={{ flexDirection: "row", gap: 8, paddingVertical: 4 }}>
                {TYPE_FILTERS.map((f) => {
                  const isActive = filter === f;
                  return (
                    <AnimatedPressable
                      key={f}
                      onPress={() => {
                        console.log(`[Shop] Filter changed to: ${f}`);
                        setFilter(f);
                      }}
                      style={{
                        backgroundColor: isActive ? COLORS.primary : COLORS.surfaceSecondary,
                        borderRadius: 20,
                        paddingHorizontal: 16,
                        paddingVertical: 8,
                        borderWidth: 1,
                        borderColor: isActive ? COLORS.primary : COLORS.border,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 13,
                          fontFamily: "Inter_600SemiBold",
                          color: isActive ? "#fff" : COLORS.textSecondary,
                        }}
                      >
                        {f}
                      </Text>
                    </AnimatedPressable>
                  );
                })}
              </View>
            </ScrollView>

            {loading && (
              <View style={{ flexDirection: "row", gap: 12, flexWrap: "wrap" }}>
                {[0, 1, 2, 3].map((i) => (
                  <View key={i} style={{ flex: 1, minWidth: "45%" }}>
                    <ShopSkeletonCard />
                  </View>
                ))}
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          !loading ? (
            <View style={{ alignItems: "center", paddingTop: 60, gap: 12 }}>
              <View style={{ width: 72, height: 72, borderRadius: 20, backgroundColor: COLORS.primaryMuted, justifyContent: "center", alignItems: "center" }}>
                <ShoppingBag size={32} color={COLORS.primary} strokeWidth={1.5} />
              </View>
              <Text style={{ fontSize: 17, fontFamily: "Cinzel_700Bold", color: COLORS.text }}>No items found</Text>
            </View>
          ) : null
        }
        renderItem={renderItem}
      />
    </>
  );
}
