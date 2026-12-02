import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import {
  AccessLogItem,
  DEFAULT_FIREBASE_SECRET,
  DEFAULT_FIREBASE_URL,
  findConflict,
  formatMinutes,
  FormNotice,
  parseDateInput,
  parseTimeInput,
  POLL_INTERVAL_MS,
  ReservationItem,
  RoomState,
  STUDENTS,
} from '@clagate/shared';
import {
  createReservation,
  deleteReservation,
  fetchRoomSnapshot,
  isUrlConfigured,
  triggerRemoteUnlock,
  triggerSetRtc,
} from '../services/firebaseApi';

export function useSmartDoor() {
  const firebaseUrl = DEFAULT_FIREBASE_URL;
  const firebaseSecret = DEFAULT_FIREBASE_SECRET;
  const configured = isUrlConfigured(firebaseUrl);

  const [roomState, setRoomState] = useState<RoomState>({
    door: 'Locked',
    status: configured
      ? 'Menghubungkan ke Firebase...'
      : 'EXPO_PUBLIC_FIREBASE_URL belum diatur di .env',
    remoteUnlock: false,
  });
  const [reservations, setReservations] = useState<ReservationItem[]>([]);
  const [logs, setLogs] = useState<AccessLogItem[]>([]);

  const [initialLoading, setInitialLoading] = useState(configured);
  const [refreshing, setRefreshing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(
    configured
      ? null
      : 'EXPO_PUBLIC_FIREBASE_URL belum diatur di file .env.',
  );
  const [unlockPending, setUnlockPending] = useState(false);
  const [rtcPending, setRtcPending] = useState(false);
  const [rtcNotice, setRtcNotice] = useState<FormNotice | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [submittingReservation, setSubmittingReservation] = useState(false);
  const [formNotice, setFormNotice] = useState<FormNotice | null>(null);

  const appActiveRef = useRef(true);

  const refresh = useCallback(
    async (silent = false) => {
      if (!isUrlConfigured(firebaseUrl)) {
        setInitialLoading(false);
        return;
      }
      if (!silent) setRefreshing(true);
      try {
        const data = await fetchRoomSnapshot(firebaseUrl, firebaseSecret);
        setRoomState(data.state);
        setReservations(data.reservations);
        setLogs(data.logs);
        setSyncError(null);
      } catch (err: any) {
        setSyncError(err?.message || 'Gagal menghubungi Firebase Realtime Database.');
      } finally {
        setInitialLoading(false);
        if (!silent) setRefreshing(false);
      }
    },
    [firebaseUrl, firebaseSecret],
  );

  useEffect(() => {
    refresh(false);
  }, [refresh]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      appActiveRef.current = nextState === 'active';
      if (appActiveRef.current) refresh(true);
    });

    const interval = setInterval(() => {
      if (appActiveRef.current && isUrlConfigured(firebaseUrl)) {
        refresh(true);
      }
    }, POLL_INTERVAL_MS);

    return () => {
      sub.remove();
      clearInterval(interval);
    };
  }, [firebaseUrl, refresh]);

  const requestRemoteUnlock = async () => {
    if (!configured || unlockPending) return;
    setUnlockPending(true);
    setSyncError(null);
    try {
      await triggerRemoteUnlock(firebaseUrl, firebaseSecret);
      setRoomState((prev) => ({
        ...prev,
        remoteUnlock: true,
        status: 'Perintah buka pintu dikirim ke Wokwi (maks 3 detik)...',
      }));
      setTimeout(() => refresh(true), 1800);
    } catch (err: any) {
      setSyncError(err?.message || 'Gagal mengirim perintah buka pintu.');
    } finally {
      setUnlockPending(false);
    }
  };

  const requestSetRtc = async (tanggal: string, jam: string) => {
    setRtcNotice(null);
    if (!configured) {
      setRtcNotice({
        tone: 'error',
        text: 'EXPO_PUBLIC_FIREBASE_URL belum diatur di file .env.',
      });
      return;
    }

    const parsedDate = parseDateInput(tanggal);
    if (!parsedDate) {
      setRtcNotice({
        tone: 'error',
        text: 'Format tanggal tidak valid. Gunakan DD/MM/YYYY.',
      });
      return;
    }

    const parsedMin = parseTimeInput(jam);
    if (parsedMin === null) {
      setRtcNotice({
        tone: 'error',
        text: 'Format jam tidak valid. Gunakan HH:MM, misalnya 15:30.',
      });
      return;
    }

    const formattedTime = formatMinutes(parsedMin);
    const value = `${parsedDate.display} ${formattedTime}`;
    setRtcPending(true);
    try {
      await triggerSetRtc(firebaseUrl, value, firebaseSecret);
      setRtcNotice({
        tone: 'success',
        text: `Perintah ubah RTC ke ${value} dikirim ke Wokwi (maks 3 detik).`,
      });
      setTimeout(() => refresh(true), 2000);
    } catch (err: any) {
      setRtcNotice({
        tone: 'error',
        text: err?.message || 'Gagal mengirim perintah ubah RTC.',
      });
    } finally {
      setRtcPending(false);
    }
  };

  const submitReservation = async (params: {
    selectedUid: string;
    tanggal: string;
    jamMulai: string;
    jamSelesai: string;
  }) => {
    setFormNotice(null);

    if (!configured) {
      setFormNotice({
        tone: 'error',
        text: 'EXPO_PUBLIC_FIREBASE_URL belum diatur di file .env.',
      });
      return;
    }

    const parsedDate = parseDateInput(params.tanggal);
    if (!parsedDate) {
      setFormNotice({
        tone: 'error',
        text: 'Format tanggal tidak valid. Gunakan DD/MM/YYYY, misalnya 01/12/2026.',
      });
      return;
    }

    const startMin = parseTimeInput(params.jamMulai);
    const endMin = parseTimeInput(params.jamSelesai);
    if (startMin === null || endMin === null) {
      setFormNotice({
        tone: 'error',
        text: 'Format jam tidak valid. Gunakan format 24 jam HH:MM, misalnya 15:00.',
      });
      return;
    }

    if (endMin <= startMin) {
      setFormNotice({
        tone: 'error',
        text: 'Jam selesai harus lebih besar dari jam mulai.',
      });
      return;
    }

    const conflict = findConflict(parsedDate, startMin, endMin, reservations);
    if (conflict) {
      setFormNotice({ tone: 'error', text: conflict });
      return;
    }

    const student =
      STUDENTS.find((s) => s.uid === params.selectedUid) ?? STUDENTS[0];
    const formattedStart = formatMinutes(startMin);
    const formattedEnd = formatMinutes(endMin);

    setSubmittingReservation(true);
    try {
      await createReservation(
        firebaseUrl,
        {
          uid: student.uid,
          siswa: student.name,
          tanggal: parsedDate.display,
          jam: formattedStart,
          jam_selesai: formattedEnd,
        },
        firebaseSecret,
      );
      setFormNotice({
        tone: 'success',
        text: `Reservasi tersimpan untuk ${student.name} (${parsedDate.display} ${formattedStart}–${formattedEnd}). Kartu RFID siap di-tap di Wokwi.`,
      });
      await refresh(true);
    } catch (err: any) {
      setFormNotice({
        tone: 'error',
        text: err?.message || 'Gagal menyimpan reservasi ke Firebase.',
      });
    } finally {
      setSubmittingReservation(false);
    }
  };

  const removeReservation = async (item: ReservationItem) => {
    if (!configured || deletingId) return;
    setDeletingId(item.id);
    try {
      await deleteReservation(firebaseUrl, item.id, firebaseSecret);
      await refresh(true);
    } catch (err: any) {
      setSyncError(err?.message || 'Gagal membatalkan reservasi.');
    } finally {
      setDeletingId(null);
    }
  };

  return {
    configured,
    roomState,
    reservations,
    logs,
    initialLoading,
    refreshing,
    syncError,
    unlockPending,
    rtcPending,
    rtcNotice,
    deletingId,
    submittingReservation,
    formNotice,
    refresh,
    requestRemoteUnlock,
    requestSetRtc,
    submitReservation,
    removeReservation,
  };
}
