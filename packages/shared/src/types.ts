export interface StudentOption {
  uid: string;
  name: string;
  classId: number;
  cardNote: string;
  cardColor: string;
}

export interface ClassSchedule {
  label: string;
  classId: number;
  room: number;
  dayMask: number;
  startMin: number;
  endMin: number;
  timeRange: string;
}

export interface QuickSlot {
  label: string;
  start: string;
  end: string;
}

export interface RoomState {
  door: 'Locked' | 'Unlocked' | 'ALARM' | string;
  status: string;
  remoteUnlock?: boolean;
  setRtc?: string;
  updatedAt?: string;
}

export interface ReservationItem {
  id: string;
  uid?: string;
  siswa: string;
  tanggal: string;
  jam: string;
  jam_selesai: string;
}

export interface AccessLogItem {
  id: string;
  waktu: string;
  status: string;
}

export interface ParsedDate {
  day: number;
  month: number;
  year: number;
  display: string;
}

export interface FormNotice {
  tone: 'error' | 'success';
  text: string;
}
