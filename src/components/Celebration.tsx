import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Modal, Pressable, View } from 'react-native';

import { AppText, Button } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';
import { SWATCHES } from '@/theme/tokens';

/** In-memory hand-off so the add-deposit modal can trigger a celebration on the goal screen. */
let pending: { goalId: string; milestone: number } | null = null;
export const celebrationQueue = {
  push(goalId: string, milestone: number) {
    pending = { goalId, milestone };
  },
  take(goalId: string): number | null {
    if (pending && pending.goalId === goalId) {
      const m = pending.milestone;
      pending = null;
      return m;
    }
    return null;
  },
};

const PIECES = Array.from({ length: 18 }, (_, i) => i);

export function Celebration({ visible, title, message, onClose }: { visible: boolean; title: string; message: string; onClose: () => void }) {
  const { colors, radius, spacing } = useTheme();
  const scale = useRef(new Animated.Value(0.6)).current;
  const fall = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!visible) return;
    scale.setValue(0.6);
    fall.setValue(0);
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, friction: 5, useNativeDriver: true }),
      Animated.timing(fall, { toValue: 1, duration: 1800, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]).start();
  }, [visible, scale, fall]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center', padding: spacing.xl }} onPress={onClose} accessibilityLabel="Close celebration">
        {PIECES.map((i) => (
          <Animated.View
            key={i}
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 0,
              left: `${(i * 37) % 100}%`,
              width: 8,
              height: 14,
              borderRadius: 2,
              backgroundColor: SWATCHES[(i * 5) % SWATCHES.length],
              opacity: fall.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
              transform: [
                { translateY: fall.interpolate({ inputRange: [0, 1], outputRange: [-20, 300 + ((i * 53) % 400)] }) },
                { rotate: fall.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${(i % 2 ? 1 : -1) * (180 + i * 20)}deg`] }) },
              ],
            }}
          />
        ))}
        <Animated.View style={{ transform: [{ scale }], width: '100%', maxWidth: 360 }}>
          <View accessibilityViewIsModal style={{ backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.xl, alignItems: 'center', gap: spacing.md }}>
            <Ionicons name="trophy" size={56} color={colors.warning} />
            <AppText variant="title" align="center" accessibilityRole="header">
              {title}
            </AppText>
            <AppText tone="muted" align="center">
              {message}
            </AppText>
            <Button title="Keep going" onPress={onClose} fullWidth />
          </View>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}
