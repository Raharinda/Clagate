import {
  AccessLogItem,
  ReservationItem,
  ROOM_ID,
  RoomState,
} from '@clagate/shared';

export function isUrlConfigured(baseUrl: string): boolean {
  const clean = baseUrl.trim();
  return (
    clean.startsWith('https://') &&
    !clean.startsWith('https://GANTI') &&
    clean.includes('firebase')
  );
}

function buildFirebaseUrl(
  baseUrl: string,
  path: string,
  secret = '',
  query = '',
): string {
  const cleanBase = baseUrl.trim().replace(/\/+$/, '');
  const params: string[] = [];
  if (secret.trim()) params.push(`auth=${encodeURIComponent(secret.trim())}`);
  if (query) params.push(query);
  const qs = params.length > 0 ? `?${params.join('&')}` : '';
  return `${cleanBase}${path}.json${qs}`;
}

export async function fetchRoomSnapshot(
  baseUrl: string,
  secret = '',
): Promise<{
  state: RoomState;
  reservations: ReservationItem[];
  logs: AccessLogItem[];
}> {
  const [stateRes, resvRes, logsRes] = await Promise.all([
    fetch(buildFirebaseUrl(baseUrl, `/rooms/${ROOM_ID}/state`, secret)),
    fetch(buildFirebaseUrl(baseUrl, `/rooms/${ROOM_ID}/reservations`, secret)),
    fetch(
      buildFirebaseUrl(
        baseUrl,
        `/rooms/${ROOM_ID}/logs`,
        secret,
        'orderBy=%22$key%22&limitToLast=15',
      ),
    ),
  ]);

  if (!stateRes.ok) {
    throw new Error(
      `HTTP ${stateRes.status}: Periksa URL Firebase atau aturan akses (Test Mode).`,
    );
  }

  const rawState = await stateRes.json();
  const rawReservations = resvRes.ok ? await resvRes.json() : null;
  const rawLogs = logsRes.ok ? await logsRes.json() : null;

  const state: RoomState = {
    door: rawState?.door ?? 'Locked',
    status: rawState?.status ?? 'Menunggu koneksi ESP32 Wokwi',
    remoteUnlock: Boolean(rawState?.remoteUnlock),
    updatedAt: rawState?.updatedAt,
  };

  const reservations: ReservationItem[] = [];
  if (rawReservations && typeof rawReservations === 'object') {
    for (const [id, val] of Object.entries(rawReservations as Record<string, any>)) {
      if (!val || typeof val !== 'object') continue;
      reservations.push({
        id,
        uid: val.uid,
        siswa: val.siswa ?? val.name ?? 'Mahasiswa',
        tanggal: val.tanggal ?? val.date ?? '',
        jam: val.jam ?? val.start ?? '',
        jam_selesai: val.jam_selesai ?? val.end ?? '',
      });
    }
  }

  const logs: AccessLogItem[] = [];
  if (rawLogs && typeof rawLogs === 'object') {
    for (const [id, val] of Object.entries(rawLogs as Record<string, any>)) {
      if (!val || typeof val !== 'object') continue;
      logs.push({
        id,
        waktu: val.waktu ?? '',
        status: val.status ?? '',
      });
    }
  }
  logs.reverse();

  return { state, reservations, logs };
}

export async function triggerRemoteUnlock(
  baseUrl: string,
  secret = '',
): Promise<void> {
  const res = await fetch(
    buildFirebaseUrl(baseUrl, `/rooms/${ROOM_ID}/state`, secret),
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ remoteUnlock: true }),
    },
  );
  if (!res.ok) {
    throw new Error(`Gagal mengirim perintah buka pintu (HTTP ${res.status}).`);
  }
}

export async function triggerSetRtc(
  baseUrl: string,
  rtcValue: string,
  secret = '',
): Promise<void> {
  const res = await fetch(
    buildFirebaseUrl(baseUrl, `/rooms/${ROOM_ID}/state`, secret),
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ setRtc: rtcValue }),
    },
  );
  if (!res.ok) {
    throw new Error(`Gagal mengirim perintah atur RTC (HTTP ${res.status}).`);
  }
}

export async function createReservation(
  baseUrl: string,
  payload: Omit<ReservationItem, 'id'>,
  secret = '',
): Promise<void> {
  const res = await fetch(
    buildFirebaseUrl(baseUrl, `/rooms/${ROOM_ID}/reservations`, secret),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
  );
  if (!res.ok) {
    throw new Error(`Gagal menyimpan reservasi (HTTP ${res.status}).`);
  }
}

export async function deleteReservation(
  baseUrl: string,
  id: string,
  secret = '',
): Promise<void> {
  const res = await fetch(
    buildFirebaseUrl(baseUrl, `/rooms/${ROOM_ID}/reservations/${id}`, secret),
    { method: 'DELETE' },
  );
  if (!res.ok) {
    throw new Error(`Gagal menghapus reservasi (HTTP ${res.status}).`);
  }
}
