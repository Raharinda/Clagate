import { FIXED_SCHEDULES } from './config';
import type { ParsedDate, ReservationItem } from './types';

export function parseDateInput(
  input: string,
  defaultYear = new Date().getFullYear(),
): ParsedDate | null {
  const t = input.trim();
  if (!t) return null;

  let day = 0;
  let month = 0;
  let year = defaultYear;

  const threePart = t.match(/^(\d{1,4})[/-](\d{1,2})[/-](\d{1,4})$/);
  const twoPart = t.match(/^(\d{1,2})[/-](\d{1,2})$/);

  if (threePart) {
    const a = Number(threePart[1]);
    const b = Number(threePart[2]);
    const c = Number(threePart[3]);
    if (a > 1900) {
      year = a;
      month = b;
      day = c;
    } else {
      day = a;
      month = b;
      year = c < 100 ? c + 2000 : c;
    }
  } else if (twoPart) {
    day = Number(twoPart[1]);
    month = Number(twoPart[2]);
  } else {
    return null;
  }

  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 2000 || year > 2100) {
    return null;
  }

  const check = new Date(year, month - 1, day);
  if (
    check.getFullYear() !== year ||
    check.getMonth() !== month - 1 ||
    check.getDate() !== day
  ) {
    return null;
  }

  const dd = String(day).padStart(2, '0');
  const mm = String(month).padStart(2, '0');
  return { day, month, year, display: `${dd}/${mm}/${year}` };
}

export function parseTimeInput(input: string): number | null {
  const t = input.trim();
  if (!t) return null;
  const full = t.match(/^(\d{1,2})[:.](\d{2})$/);
  const hourOnly = t.match(/^(\d{1,2})$/);

  let h = -1;
  let m = 0;
  if (full) {
    h = Number(full[1]);
    m = Number(full[2]);
  } else if (hourOnly) {
    h = Number(hourOnly[1]);
  } else {
    return null;
  }

  if (h < 0 || h >= 24 || m < 0 || m >= 60) return null;
  return h * 60 + m;
}

export function formatMinutes(totalMin: number): string {
  const h = String(Math.floor(totalMin / 60)).padStart(2, '0');
  const m = String(totalMin % 60).padStart(2, '0');
  return `${h}:${m}`;
}

export function todayFormatted(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${now.getFullYear()}`;
}

export function findConflict(
  date: ParsedDate,
  startMin: number,
  endMin: number,
  existingReservations: ReservationItem[],
): string | null {
  for (const sched of FIXED_SCHEDULES) {
    if (startMin < sched.endMin && endMin > sched.startMin) {
      return `Bentrok dengan jadwal rutin ${sched.label} (${sched.timeRange}). Pilih jam kosong seperti 11:00–12:00, 13:00–14:00, atau setelah 15:00.`;
    }
  }

  for (const res of existingReservations) {
    const rDate = parseDateInput(res.tanggal, date.year);
    if (!rDate) continue;
    if (rDate.year !== date.year || rDate.month !== date.month || rDate.day !== date.day) {
      continue;
    }
    const rStart = parseTimeInput(res.jam);
    const rEnd = parseTimeInput(res.jam_selesai);
    if (rStart === null || rEnd === null) continue;
    if (startMin < rEnd && endMin > rStart) {
      return `Bentrok dengan reservasi ${res.siswa} (${formatMinutes(rStart)}–${formatMinutes(rEnd)}) di tanggal ${date.display}.`;
    }
  }

  return null;
}
