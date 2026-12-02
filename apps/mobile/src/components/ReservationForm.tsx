import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  FormNotice,
  QUICK_SLOTS,
  STUDENTS,
  todayFormatted,
} from '@clagate/shared';
import { COLORS, commonStyles } from '../theme/styles';

interface ReservationFormProps {
  submitting: boolean;
  notice: FormNotice | null;
  onSubmit: (params: {
    selectedUid: string;
    tanggal: string;
    jamMulai: string;
    jamSelesai: string;
  }) => void;
}

export function ReservationForm({
  submitting,
  notice,
  onSubmit,
}: ReservationFormProps) {
  const [selectedUid, setSelectedUid] = useState(STUDENTS[0].uid);
  const [tanggal, setTanggal] = useState(todayFormatted);
  const [jamMulai, setJamMulai] = useState('15:00');
  const [jamSelesai, setJamSelesai] = useState('16:00');

  return (
    <View style={commonStyles.panel}>
      <Text style={commonStyles.fieldLabelNoTop}>Mahasiswa</Text>
      <View style={styles.studentGrid}>
        {STUDENTS.map((st) => {
          const active = st.uid === selectedUid;
          return (
            <Pressable
              key={st.uid}
              onPress={() => setSelectedUid(st.uid)}
              style={({ pressed }) => [
                styles.studentOption,
                active && styles.studentOptionActive,
                pressed && !active && styles.studentOptionPressed,
              ]}
            >
              <View style={styles.studentHeaderRow}>
                <View
                  style={[styles.cardColorDot, { backgroundColor: st.cardColor }]}
                />
                <Text
                  style={[styles.studentName, active && styles.studentNameActive]}
                >
                  {st.name}
                </Text>
              </View>
              <Text
                style={[styles.studentMeta, active && styles.studentMetaActive]}
              >
                {st.cardNote} · {st.uid}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.labelWithAction}>
        <Text style={commonStyles.fieldLabel}>Tanggal (DD/MM/YYYY)</Text>
        <Pressable
          onPress={() => setTanggal(todayFormatted())}
          style={({ pressed }) => [
            commonStyles.inlineLinkBtn,
            pressed && commonStyles.inlineLinkBtnPressed,
          ]}
        >
          <Text style={commonStyles.inlineLinkText}>Gunakan Hari Ini</Text>
        </Pressable>
      </View>
      <TextInput
        value={tanggal}
        onChangeText={setTanggal}
        placeholder="01/12/2026"
        placeholderTextColor={COLORS.placeholder}
        style={commonStyles.input}
      />

      <Text style={commonStyles.fieldLabel}>Pilih Cepat Slot Kosong</Text>
      <View style={styles.slotRow}>
        {QUICK_SLOTS.map((slot) => {
          const selected = jamMulai === slot.start && jamSelesai === slot.end;
          return (
            <Pressable
              key={slot.label}
              onPress={() => {
                setJamMulai(slot.start);
                setJamSelesai(slot.end);
              }}
              style={({ pressed }) => [
                styles.slotChip,
                selected && styles.slotChipActive,
                pressed && !selected && commonStyles.secondaryBtnPressed,
              ]}
            >
              <Text
                style={[
                  styles.slotChipText,
                  selected && styles.slotChipTextActive,
                ]}
              >
                {slot.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.timeRow}>
        <View style={styles.timeCol}>
          <Text style={commonStyles.fieldLabel}>Jam Mulai</Text>
          <TextInput
            value={jamMulai}
            onChangeText={setJamMulai}
            placeholder="15:00"
            placeholderTextColor={COLORS.placeholder}
            style={[commonStyles.input, commonStyles.tabularText]}
          />
        </View>
        <View style={styles.timeCol}>
          <Text style={commonStyles.fieldLabel}>Jam Selesai</Text>
          <TextInput
            value={jamSelesai}
            onChangeText={setJamSelesai}
            placeholder="16:00"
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

      <Pressable
        onPress={() =>
          onSubmit({ selectedUid, tanggal, jamMulai, jamSelesai })
        }
        disabled={submitting}
        style={({ pressed }) => [
          commonStyles.primaryBtn,
          submitting && commonStyles.btnDisabled,
          pressed && !submitting && commonStyles.primaryBtnPressed,
        ]}
      >
        {submitting ? (
          <ActivityIndicator color="#FFFFFF" size="small" />
        ) : (
          <Text style={commonStyles.primaryBtnText}>Simpan Reservasi</Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  labelWithAction: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  studentGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  studentOption: {
    flexBasis: '48%',
    flexGrow: 1,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.borderControl,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  studentOptionActive: {
    backgroundColor: COLORS.primaryTint,
    borderColor: COLORS.primary,
  },
  studentOptionPressed: {
    backgroundColor: COLORS.divider,
  },
  studentName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  studentNameActive: {
    color: COLORS.primaryTextDark,
  },
  studentMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  studentMetaActive: {
    color: COLORS.primary,
  },
  studentHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardColorDot: {
    width: 10,
    height: 10,
    borderRadius: 999,
  },
  slotRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  slotChip: {
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.borderControl,
    borderRadius: 8,
    paddingVertical: 7,
    paddingHorizontal: 10,
  },
  slotChipActive: {
    backgroundColor: COLORS.primaryTint,
    borderColor: COLORS.primary,
  },
  slotChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textLabel,
    fontVariant: ['tabular-nums'],
  },
  slotChipTextActive: {
    color: COLORS.primary,
  },
  timeRow: {
    flexDirection: 'row',
    gap: 12,
  },
  timeCol: {
    flex: 1,
  },
});
