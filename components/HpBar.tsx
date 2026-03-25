import React, { useEffect, useRef } from 'react';
import { View, Text, Animated } from 'react-native';
import { COLORS } from '@/constants/Colors';

interface HpBarProps {
  current: number;
  max: number;
  color?: string;
  height?: number;
  showText?: boolean;
}

export function HpBar({ current, max, color = COLORS.success, height = 8, showText = true }: HpBarProps) {
  const animatedWidth = useRef(new Animated.Value(max > 0 ? current / max : 0)).current;

  useEffect(() => {
    const ratio = max > 0 ? Math.max(0, Math.min(1, current / max)) : 0;
    Animated.timing(animatedWidth, {
      toValue: ratio,
      duration: 400,
      useNativeDriver: false,
    }).start();
  }, [current, max]);

  const ratio = max > 0 ? Math.max(0, Math.min(1, current / max)) : 0;
  const barColor = ratio > 0.5 ? color : ratio > 0.25 ? COLORS.accent : COLORS.danger;

  const currentDisplay = Math.max(0, current);
  const maxDisplay = Math.max(0, max);

  return (
    <View>
      <View
        style={{
          height,
          backgroundColor: 'rgba(255,255,255,0.08)',
          borderRadius: height / 2,
          overflow: 'hidden',
        }}
      >
        <Animated.View
          style={{
            height: '100%',
            borderRadius: height / 2,
            backgroundColor: barColor,
            width: animatedWidth.interpolate({
              inputRange: [0, 1],
              outputRange: ['0%', '100%'],
            }),
          }}
        />
      </View>
      {showText && (
        <Text
          style={{
            fontSize: 11,
            color: COLORS.textSecondary,
            marginTop: 2,
            fontFamily: 'Inter_400Regular',
          }}
        >
          {currentDisplay} / {maxDisplay}
        </Text>
      )}
    </View>
  );
}
