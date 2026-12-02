import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/styles';

interface HeaderBarProps {
  roomId: number;
  configured: boolean;
}

export function HeaderBar({ roomId, configured }: HeaderBarProps) {
  return (
    <View style={styles.headerRow}>
      <View style={styles.headerTitleBlock}>
        <Text style={styles.screenTitle}>Ruang {roomId}</Text>
        <Text style={styles.screenSubtitle}>
          {configured
            ? 'Terhubung ke Firebase RTDB'
            : 'EXPO_PUBLIC_FIREBASE_URL belum diatur di .env'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerTitleBlock: {
    flex: 1,
    marginRight: 12,
  },
  screenTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
    letterSpacing: -0.4,
  },
  screenSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
});
