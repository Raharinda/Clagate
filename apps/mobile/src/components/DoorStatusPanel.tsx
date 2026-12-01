import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { RoomState } from '@clagate/shared';
import { COLORS, commonStyles } from '../theme/styles';

interface DoorStatusPanelProps {
  configured: boolean;
  roomState: RoomState;
  initialLoading: boolean;
  refreshing: boolean;
  unlockPending: boolean;
  onRefresh: () => void;
  onRemoteUnlock: () => void;
}

export function DoorStatusPanel({
  configured,
  roomState,
  initialLoading,
  refreshing,
  unlockPending,
  onRefresh,
  onRemoteUnlock,
}: DoorStatusPanelProps) {
  const isUnlocked = roomState.door === 'Unlocked';
  const isAlarm = roomState.door === 'ALARM';
  const isWaitingRemote = Boolean(roomState.remoteUnlock) && !isUnlocked;

  const badgeStyle = isAlarm
    ? styles.badgeAlarm
    : isUnlocked
      ? styles.badgeUnlocked
      : isWaitingRemote
        ? styles.badgePending
        : styles.badgeLocked;

  const dotColor = isAlarm
    ? COLORS.alarmText
    : isUnlocked
      ? COLORS.unlockedText
      : isWaitingRemote
        ? COLORS.pendingText
        : COLORS.lockedText;

  const doorLabel = isAlarm
    ? 'ALARM Lockout'
    : isUnlocked
      ? 'Pintu Terbuka'
      : isWaitingRemote
        ? 'Menunggu Respons Wokwi'
        : 'Pintu Terkunci';

  const unlockDisabled =
    !configured || unlockPending || isAlarm || isWaitingRemote;

  return (
    <View style={commonStyles.panel}>
      <View style={styles.statusTopRow}>
        <View style={[styles.statusBadge, badgeStyle]}>
          <View style={[styles.statusDot, { backgroundColor: dotColor }]} />
          <Text style={[styles.statusBadgeText, { color: dotColor }]}>
            {doorLabel}
          </Text>
        </View>

        {configured && (
          <Pressable
            onPress={onRefresh}
            disabled={refreshing}
            style={({ pressed }) => [
              commonStyles.inlineLinkBtn,
              pressed && commonStyles.inlineLinkBtnPressed,
            ]}
          >
            <Text style={commonStyles.inlineLinkText}>
              {refreshing ? 'Menyegarkan...' : 'Segarkan'}
            </Text>
          </Pressable>
        )}
      </View>

      {initialLoading ? (
        <View style={styles.skeletonBlock}>
          <View style={styles.skeletonLineWide} />
          <View style={styles.skeletonLineShort} />
        </View>
      ) : (
        <>
          <Text style={styles.liveStatusMessage}>{roomState.status}</Text>
          {roomState.updatedAt ? (
            <Text style={styles.timestampText}>
              Pembaruan Wokwi: {roomState.updatedAt}
            </Text>
          ) : null}
        </>
      )}

      <Pressable
        onPress={onRemoteUnlock}
        disabled={unlockDisabled}
        style={({ pressed }) => [
          commonStyles.primaryBtn,
          unlockDisabled && commonStyles.btnDisabled,
          pressed && !unlockDisabled && commonStyles.primaryBtnPressed,
        ]}
      >
        {unlockPending ? (
          <ActivityIndicator color="#FFFFFF" size="small" />
        ) : (
          <Text style={commonStyles.primaryBtnText}>
            {isWaitingRemote
              ? 'Menunggu ESP32 Membuka Pintu...'
              : 'Buka Pintu dari Aplikasi'}
          </Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  statusTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
  badgeLocked: {
    backgroundColor: COLORS.lockedBg,
    borderColor: COLORS.lockedBorder,
  },
  badgeUnlocked: {
    backgroundColor: COLORS.unlockedBg,
    borderColor: COLORS.unlockedBorder,
  },
  badgePending: {
    backgroundColor: COLORS.pendingBg,
    borderColor: COLORS.pendingBorder,
  },
  badgeAlarm: {
    backgroundColor: COLORS.alarmBg,
    borderColor: COLORS.alarmBorder,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 7,
  },
  statusBadgeText: {
    fontSize: 13,
    fontWeight: '700',
  },
  liveStatusMessage: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    lineHeight: 22,
  },
  timestampText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  skeletonBlock: {
    paddingVertical: 4,
  },
  skeletonLineWide: {
    height: 16,
    width: '72%',
    backgroundColor: '#E2E8F0',
    borderRadius: 4,
    marginBottom: 8,
  },
  skeletonLineShort: {
    height: 13,
    width: '45%',
    backgroundColor: '#E2E8F0',
    borderRadius: 4,
  },
});
