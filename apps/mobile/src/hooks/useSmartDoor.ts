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
} from '../services/firebaseApi';

export function useSmartDoor() {
  const [firebaseUrl, setFirebaseUrl] = useState(DEFAULT_FIREBASE_URL);
  const [firebaseSecret, setFirebaseSecret] = useState(DEFAULT_FIREBASE_SECRET);
  const [showConfig, setShowConfig] = useState(!isUrlConfigured(DEFAULT_FIREBASE_URL));

  const [roomState, setRoomState] = useState<RoomState>({
    door: 'Locked',
    status: 'Belum terhubung ke Firebase',
    remoteUnlock: false,
  });
  const [reservations, setReservations] = useState<ReservationItem[]>([]);
  const [logs, setLogs] = useState<AccessLogItem[]>([]);

  const [initialLoading, setInitialLoading] = useState(
    isUrlConfigured(DEFAULT_FIREBASE_URL),
  );
  const [refreshing, setRefreshing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [unlockPending, setUnlockPending] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [submittingReservation, setSubmittingReservation] = useState(false);
  const [formNotice, setFormNotice] = useState<FormNotice | null>(null);

  const configured = isUrlConfigured(firebaseUrl);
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

  const saveConfig = (nextUrl: string, nextSecret: string): boolean => {
    const trimmed = nextUrl.trim();
    if (!isUrlConfigured(trimmed)) {
      setSyncError(
        'Masukkan URL HTTPS Firebase Realtime Database yang valid (contoh: https://nama-project-default-rtdb.firebaseio.com).',
      );
      return false;
    }
    setFirebaseUrl(trimmed);
    setFirebaseSecret(nextSecret.trim());
    setSyncError(null);
    setInitialLoading(true);
    setShowConfig(false);
    return true;
  };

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
        text: 'Simpan URL Firebase terlebih dahulu di panel pengaturan atas.',
      });
      setShowConfig(true);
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
    firebaseUrl,
    firebaseSecret,
    configured,
    showConfig,
    setShowConfig,
    saveConfig,
    roomState,
    reservations,
    logs,
    initialLoading,
    refreshing,
    syncError,
    unlockPending,
    deletingId,
    submittingReservation,
    formNotice,
    refresh,
    requestRemoteUnlock,
    submitReservation,
    removeReservation,
  };
}
