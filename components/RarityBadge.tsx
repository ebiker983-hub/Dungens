import React from 'react';
import { View, Text } from 'react-native';
import { RARITY_COLORS } from '@/constants/Colors';

interface RarityBadgeProps {
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  size?: 'sm' | 'md';
}

export function RarityBadge({ rarity, size = 'md' }: RarityBadgeProps) {
  const color = RARITY_COLORS[rarity] || RARITY_COLORS.common;
  const rarityLabel = rarity.charAt(0).toUpperCase() + rarity.slice(1);

  const fontSize = size === 'sm' ? 10 : 11;
  const paddingH = size === 'sm' ? 6 : 8;
  const paddingV = size === 'sm' ? 2 : 3;

  return (
    <View
      style={{
        backgroundColor: `${color}22`,
        borderRadius: 6,
        paddingHorizontal: paddingH,
        paddingVertical: paddingV,
        borderWidth: 1,
        borderColor: `${color}55`,
        alignSelf: 'flex-start',
      }}
    >
      <Text
        style={{
          fontSize,
          fontWeight: '600',
          color,
          fontFamily: 'Inter_600SemiBold',
          letterSpacing: 0.5,
          textTransform: 'uppercase',
        }}
      >
        {rarityLabel}
      </Text>
    </View>
  );
}
