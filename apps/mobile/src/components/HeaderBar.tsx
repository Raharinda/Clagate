import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, commonStyles } from '../theme/styles';

interface HeaderBarProps {
  roomId: number;
  configured: boolean;
  showConfig: boolean;
  onToggleConfig: () => void;
}

export function HeaderBar({
  roomId,
  configured,
  showConfig,
  onToggleConfig,
}: HeaderBarProps) {
  return (
    <View style={styles.headerRow}>
      <View style={styles.headerTitleBlock}>
        <Text style={styles.screenTitle}>Ruang {roomId}</Text>
        <Text style={styles.screenSubtitle}>
          {configured ? 'Terhubung ke Firebase RTDB' : 'Database belum diatur'}
        </Text>
      </View>
      <Pressable
        onPress={onToggleConfig}
        style={({ pressed }) => [
          commonStyles.secondaryBtn,
          pressed && commonStyles.secondaryBtnPressed,
        ]}
      >
        <Text style={commonStyles.secondaryBtnText}>
          {showConfig ? 'Tutup' : 'Atur URL'}
        </Text>
      </Pressable>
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
