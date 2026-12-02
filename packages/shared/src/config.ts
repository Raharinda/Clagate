import type { ClassSchedule, QuickSlot, StudentOption } from './types';

export const ROOM_ID = 105;
export const POLL_INTERVAL_MS = 2500;

// Satu pusat konfigurasi: isi EXPO_PUBLIC_FIREBASE_URL di .env lalu jalankan `npm run sync:firmware`
export const DEFAULT_FIREBASE_URL =
  typeof process !== 'undefined' && process.env
    ? process.env.EXPO_PUBLIC_FIREBASE_URL || ''
    : '';

export const DEFAULT_FIREBASE_SECRET =
  typeof process !== 'undefined' && process.env
    ? process.env.EXPO_PUBLIC_FIREBASE_SECRET || ''
    : '';

export const STUDENTS: StudentOption[] = [
  { uid: '01020304', name: 'Kamalah', classId: 1, cardNote: 'Kelas 1 · Kartu Biru', cardColor: '#2563EB' },
  { uid: '55667788', name: 'Nanta', classId: 1, cardNote: 'Kelas 1 · Kartu Kuning', cardColor: '#EAB308' },
  { uid: '11223344', name: 'Dita', classId: 2, cardNote: 'Kelas 2 · Kartu Hijau', cardColor: '#16A34A' },
  { uid: 'AABBCCDD', name: 'Zahir', classId: 3, cardNote: 'Kelas 3 · Kartu Merah', cardColor: '#DC2626' },
];

export const FIXED_SCHEDULES: ClassSchedule[] = [
  {
    label: 'Kelas 1',
    classId: 1,
    room: ROOM_ID,
    dayMask: 0x7f,
    startMin: 8 * 60,
    endMin: 11 * 60,
    timeRange: '08:00–11:00',
  },
  {
    label: 'Kelas 2',
    classId: 2,
    room: ROOM_ID,
    dayMask: 0x7f,
    startMin: 12 * 60,
    endMin: 13 * 60,
    timeRange: '12:00–13:00',
  },
  {
    label: 'Kelas 3',
    classId: 3,
    room: ROOM_ID,
    dayMask: 0x7f,
    startMin: 14 * 60,
    endMin: 15 * 60,
    timeRange: '14:00–15:00',
  },
];

export const QUICK_SLOTS: QuickSlot[] = [
  { label: '11:00–12:00', start: '11:00', end: '12:00' },
  { label: '13:00–14:00', start: '13:00', end: '14:00' },
  { label: '15:00–16:00', start: '15:00', end: '16:00' },
  { label: '16:00–17:00', start: '16:00', end: '17:00' },
];
