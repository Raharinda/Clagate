import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { FormNotice, todayFormatted } from '@clagate/shared';
import { COLORS, commonStyles } from '../theme/styles';

const RTC_PRESETS = [
  { label: '09:00 · Kelas 1', time: '09:00' },
  { label: '11:30 · Kosong', time: '11:30' },
  { label: '12:30 · Kelas 2', time: '12:30' },
  { label: '14:30 · Kelas 3', time: '14:30' },
  { label: '15:30 · Kosong', time: '15:30' },
];

interface DemoRtcPanelProps {
  configured: boolean;
  pending: boolean;
  notice: FormNotice | null;
  onSetRtc: (tanggal: string, jam: string) => void;
}

function currentTimeFormatted(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function DemoRtcPanel({
  configured,
  pending,
  notice,
  onSetRtc,
}: DemoRtcPanelProps) {
  const [tanggal, setTanggal] = useState(todayFormatted);
  const [jam, setJam] = useState('15:30');

  const handleResetToNow = () => {
    const nowDate = todayFormatted();
    const nowTime = currentTimeFormatted();
    setTanggal(nowDate);
    setJam(nowTime);
    onSetRtc(nowDate, nowTime);
  };

  return (
    <View style={commonStyles.panel}>
      <Text style={commonStyles.helperText}>
        Ubah waktu RTC di Wokwi untuk menguji akses jadwal rutin maupun reservasi.
      </Text>

      <Text style={commonStyles.fieldLabel}>Preset Cepat</Text>
      <View style={styles.presetRow}>
        {RTC_PRESETS.map((preset) => {
          const active = jam === preset.time;
          return (
            <Pressable
              key={preset.time}
              onPress={() => {
                setJam(preset.time);
                onSetRtc(tanggal, preset.time);
              }}
              disabled={!configured || pending}
              style={({ pressed }) => [
                styles.presetChip,
                active && styles.presetChipActive,
                pressed && styles.presetChipPressed,
              ]}
            >
              <Text
                style={[
                  styles.presetChipText,
                  active && styles.presetChipTextActive,
                ]}
              >
                {preset.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.timeRow}>
        <View style={styles.timeCol}>
          <Text style={commonStyles.fieldLabel}>Tanggal</Text>
          <TextInput
            value={tanggal}
            onChangeText={setTanggal}
            placeholder="DD/MM/YYYY"
            placeholderTextColor={COLORS.placeholder}
            style={[commonStyles.input, commonStyles.tabularText]}
          />
        </View>
        <View style={styles.timeCol}>
          <Text style={commonStyles.fieldLabel}>Jam RTC</Text>
          <TextInput
            value={jam}
            onChangeText={setJam}
            placeholder="HH:MM"
            placeholderTextColor={COLORS.placeholder}
            style={[commonStyles.input, commonStyles.tabularText]}
          />
        </View>
      </View>

      {notice && (
        <View
          style={[
            commonStyles.noticeBox,
            notice.tone === 'error'
              ? commonStyles.noticeError
              : commonStyles.noticeSuccess,
            { marginTop: 12, marginBottom: 0 },
          ]}
        >
          <Text
            style={
              notice.tone === 'error'
                ? commonStyles.noticeErrorText
                : commonStyles.noticeSuccessText
            }
          >
            {notice.text}
          </Text>
        </View>
      )}

      <View style={styles.actionRow}>
        <Pressable
          onPress={() => onSetRtc(tanggal, jam)}
          disabled={!configured || pending}
          style={({ pressed }) => [
            commonStyles.secondaryBtn,
            styles.actionBtn,
            (!configured || pending) && commonStyles.btnDisabled,
            pressed && configured && !pending && commonStyles.secondaryBtnPressed,
          ]}
        >
          {pending ? (
            <ActivityIndicator color={COLORS.primary} />
          ) : (
            <Text style={commonStyles.secondaryBtnText}>Terapkan ke RTC Wokwi</Text>
          )}
        </Pressable>

        <Pressable
          onPress={handleResetToNow}
          disabled={!configured || pending}
          style={({ pressed }) => [
            commonStyles.secondaryBtn,
            styles.actionBtn,
            (!configured || pending) && commonStyles.btnDisabled,
            pressed && configured && !pending && commonStyles.secondaryBtnPressed,
          ]}
        >
          <Text style={commonStyles.secondaryBtnText}>Reset Waktu Sekarang</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presetChip: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6,
    backgroundColor: COLORS.surface,
  },
  presetChipActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryTint,
  },
  presetChipPressed: {
    opacity: 0.75,
  },
  presetChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  presetChipTextActive: {
    color: COLORS.primary,
  },
  timeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  timeCol: {
    flex: 1,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  actionBtn: {
    flex: 1,
    minHeight: 42,
  },
});
