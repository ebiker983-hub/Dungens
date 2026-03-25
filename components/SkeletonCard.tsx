import React, { useEffect, useRef } from 'react';
import { View, Animated } from 'react-native';
import { COLORS } from '@/constants/Colors';

function SkeletonLine({ width, height = 14 }: { width: number | string; height?: number }) {
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.7, duration: 800, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.3, duration: 800, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  return (
    <Animated.View
      style={{
        width,
        height,
        borderRadius: height / 2,
        backgroundColor: COLORS.surfaceSecondary,
        opacity,
      }}
    />
  );
}

export function HeroSkeletonCard() {
  return (
    <View
      style={{
        backgroundColor: COLORS.surface,
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        flexDirection: 'row',
        gap: 12,
        borderWidth: 1,
        borderColor: COLORS.border,
      }}
    >
      <SkeletonLine width={60} height={60} />
      <View style={{ flex: 1, gap: 8 }}>
        <SkeletonLine width="60%" height={16} />
        <SkeletonLine width="40%" height={12} />
        <SkeletonLine width="80%" height={12} />
      </View>
    </View>
  );
}

export function DungeonSkeletonCard() {
  return (
    <View
      style={{
        backgroundColor: COLORS.surface,
        borderRadius: 20,
        marginBottom: 16,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: COLORS.border,
      }}
    >
      <SkeletonLine width="100%" height={160} />
      <View style={{ padding: 16, gap: 8 }}>
        <SkeletonLine width="50%" height={20} />
        <SkeletonLine width="70%" height={14} />
        <SkeletonLine width="40%" height={14} />
      </View>
    </View>
  );
}

export function ShopSkeletonCard() {
  return (
    <View
      style={{
        backgroundColor: COLORS.surface,
        borderRadius: 16,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: COLORS.border,
        flex: 1,
      }}
    >
      <SkeletonLine width="100%" height={120} />
      <View style={{ padding: 12, gap: 8 }}>
        <SkeletonLine width="70%" height={14} />
        <SkeletonLine width="50%" height={12} />
        <SkeletonLine width="60%" height={32} />
      </View>
    </View>
  );
}
