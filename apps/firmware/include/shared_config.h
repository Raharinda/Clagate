#pragma once
#include <Arduino.h>

// File ini di-generate otomatis dari packages/shared/src/config.ts
// Jalankan `npm run sync:firmware` dari root monorepo setelah mengubah konfigurasi bersama.

const char* FIREBASE_URL    = "https://GANTI-PROJECT-ANDA-default-rtdb.firebaseio.com";
const char* FIREBASE_SECRET = "";

const int ROOM_ID = 105;

struct Student {
  const char* uid;
  const char* name;
  byte        classId;
};

const Student students[] = {
  { "01020304", "Kamalah", 1 }, // Kelas 1 · Kartu Biru
  { "55667788", "Nanta", 1 }, // Kelas 1 · Kartu Kuning
  { "11223344", "Dita", 2 }, // Kelas 2 · Kartu Hijau
  { "AABBCCDD", "Zahir", 3 }, // Kelas 3 · Kartu Merah
};
const int STUDENT_COUNT = sizeof(students) / sizeof(students[0]);

struct Schedule {
  byte classId;
  int  room;
  byte dayMask;
  int  startMin;
  int  endMin;
};

const Schedule schedules[] = {
  { 1, 105, 0x7F, 480, 660 }, // Kelas 1: 08:00–11:00
  { 2, 105, 0x7F, 720, 780 }, // Kelas 2: 12:00–13:00
  { 3, 105, 0x7F, 840, 900 }, // Kelas 3: 14:00–15:00
};
const int SCHEDULE_COUNT = sizeof(schedules) / sizeof(schedules[0]);
