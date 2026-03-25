import React from "react";
import { View } from "react-native";
import { Slot, usePathname } from "expo-router";
import FloatingTabBar from "@/components/FloatingTabBar";
import { COLORS } from "@/constants/Colors";

const TABS = [
  {
    name: "heroes",
    route: "/(tabs)/(heroes)" as const,
    icon: "people" as const,
    label: "Heroes",
  },
  {
    name: "dungeons",
    route: "/(tabs)/(dungeons)" as const,
    icon: "map" as const,
    label: "Dungeons",
  },
  {
    name: "shop",
    route: "/(tabs)/(shop)" as const,
    icon: "shopping-bag" as const,
    label: "Shop",
  },
  {
    name: "profile",
    route: "/(tabs)/(profile)" as const,
    icon: "person" as const,
    label: "Profile",
  },
];

export default function TabLayout() {
  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <Slot />
      <FloatingTabBar tabs={TABS} containerWidth={320} />
    </View>
  );
}
