import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FIXED_SCHEDULES, ReservationItem, STUDENTS } from '@clagate/shared';
import { COLORS, commonStyles } from '../theme/styles';

interface ScheduleListPanelProps {
  reservations: ReservationItem[];
  deletingId: string | null;
  onDeleteReservation: (item: ReservationItem) => void;
}

export function ScheduleListPanel({
  reservations,
  deletingId,
  onDeleteReservation,
}: ScheduleListPanelProps) {
  return (
    <View style={commonStyles.panel}>
      <Text style={styles.subGroupLabel}>Jadwal Kuliah Reguler (Setiap Hari)</Text>
      {FIXED_SCHEDULES.map((sched) => (
        <View key={sched.classId} style={styles.listRow}>
          <Text style={commonStyles.listPrimaryText}>{sched.label}</Text>
          <Text style={[styles.listTimeBadge, commonStyles.tabularText]}>
            {sched.timeRange}
          </Text>
        </View>
      ))}

      <View style={styles.divider} />

      <Text style={styles.subGroupLabel}>Reservasi Tambahan (Firebase)</Text>
      {reservations.length === 0 ? (
        <Text style={commonStyles.emptyText}>
          Belum ada reservasi tambahan. Simpan reservasi di atas agar kartu RFID mahasiswa dapat membuka pintu di luar jam kuliah reguler.
        </Text>
      ) : (
        reservations.map((item) => {
          const isDeleting = deletingId === item.id;
          const student = STUDENTS.find(
            (s) =>
              (item.uid && s.uid.toUpperCase() === item.uid.toUpperCase()) ||
              s.name.toLowerCase() === item.siswa.toLowerCase(),
          );
          return (
            <View key={item.id} style={styles.reservationRow}>
              <View style={styles.reservationInfo}>
                <View style={styles.studentNameRow}>
                  {student && (
                    <View
                      style={[
                        styles.cardDot,
                        { backgroundColor: student.cardColor },
                      ]}
                    />
                  )}
                  <Text style={commonStyles.listPrimaryText}>
                    {item.siswa}
                    {student ? ` (${student.cardNote})` : ''}
                  </Text>
                </View>
                <Text
                  style={[
                    commonStyles.listSecondaryText,
                    commonStyles.tabularText,
                  ]}
                >
                  {item.tanggal} · {item.jam}–{item.jam_selesai}
                </Text>
              </View>
              <Pressable
                onPress={() => onDeleteReservation(item)}
                disabled={isDeleting}
                style={({ pressed }) => [
                  styles.dangerBtn,
                  isDeleting && commonStyles.btnDisabled,
                  pressed && styles.dangerBtnPressed,
                ]}
              >
                <Text style={styles.dangerBtnText}>
                  {isDeleting ? 'Menghapus...' : 'Batalkan'}
                </Text>
              </Pressable>
            </View>
          );
        })
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  subGroupLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textLabel,
    marginBottom: 8,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 7,
  },
  listTimeBadge: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textLabel,
    backgroundColor: COLORS.lockedBg,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 6,
    paddingVertical: 3,
    paddingHorizontal: 8,
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 14,
  },
  reservationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  reservationInfo: {
    flex: 1,
    marginRight: 12,
  },
  studentNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardDot: {
    width: 9,
    height: 9,
    borderRadius: 999,
  },
  dangerBtn: {
    backgroundColor: COLORS.alarmBg,
    borderWidth: 1,
    borderColor: COLORS.alarmBorder,
    borderRadius: 8,
    paddingVertical: 7,
    paddingHorizontal: 12,
  },
  dangerBtnPressed: {
    backgroundColor: COLORS.alarmPressed,
  },
  dangerBtnText: {
    color: COLORS.alarmText,
    fontSize: 13,
    fontWeight: '600',
  },
});
