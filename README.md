# Clagate — Room 105

Monorepo sistem kunci pintu ruangan pintar berbasis **ESP32 (RFID + RTC + LCD I2C)**, **Wokwi Simulator**, **Firebase Realtime Database**, dan aplikasi mobile **Expo (React Native)**.

Mahasiswa dapat membuka pintu menggunakan kartu RFID sesuai **jadwal kuliah reguler** maupun melalui **reservasi ruangan** yang dibuat dari aplikasi mobile di luar jam kuliah.

---

## Arsitektur Monorepo

```text
clagate/
├── apps/
│   ├── firmware/                # Firmware C++ ESP32 (PlatformIO) & skema Wokwi
│   │   ├── src/main.cpp         # Program utama RFID, RTC, LCD, & klien REST Firebase
│   │   ├── include/             # Header shared_config.h hasil sinkronisasi otomatis
│   │   ├── diagram.json         # Skema rangkaian Wokwi Simulator
│   │   └── wokwi.toml           # Konfigurasi binary Wokwi
│   └── mobile/                  # Aplikasi Expo React Native (@clagate/mobile)
│       ├── App.tsx              # Halaman utama kontrol pintu, reservasi, & riwayat
│       └── src/                 # Komponen UI modular, hook state, & klien API
├── packages/
│   └── shared/                  # Pusat konfigurasi & utilitas bersama (@clagate/shared)
│       ├── src/config.ts        # ROOM_ID, FIREBASE_URL, daftar UID kartu, & jadwal tetap
│       ├── src/schedule.ts      # Parser tanggal/jam & deteksi bentrok jadwal
│       └── scripts/             # Unit test & generator C++ shared_config.h
├── package.json                 # Konfigurasi npm workspaces & skrip root
├── platformio.ini               # Konfigurasi build ESP32 langsung dari root
└── wokwi.toml                   # Konfigurasi Wokwi Simulator dari root
```

---

## Pemetaan Pin Hardware (ESP32)

| Komponen | Pin Modul | Pin ESP32 |
|---|---|---|
| **RFID MFRC522** | `SDA (SS)`, `RST`, `SCK`, `MOSI`, `MISO` | `GPIO 5`, `GPIO 27`, `GPIO 18`, `GPIO 23`, `GPIO 19` |
| **LCD 16x2 I2C** | `SDA`, `SCL` | `GPIO 21`, `GPIO 22` |
| **RTC DS1307** | `SDA`, `SCL` | `GPIO 21`, `GPIO 22` |
| **Relay Pintu** | `IN` | `GPIO 26` |
| **LED Hijau / Merah** | `Anode` | `GPIO 25` / `GPIO 33` |
| **Buzzer** | `Signal` | `GPIO 14` |

### Daftar Kartu RFID & Jadwal Kuliah Default

| Nama | UID Kartu | Kartu Wokwi | Kelas | Jadwal Reguler |
|---|---|---|---|---|
| Kamalah | `01020304` | Kartu Biru | Kelas 1 | `08:00–11:00` |
| Nanta | `55667788` | Kartu Kuning | Kelas 1 | `08:00–11:00` |
| Dita | `11223344` | Kartu Hijau | Kelas 2 | `12:00–13:00` |
| Zahir | `AABBCCDD` | Kartu Merah | Kelas 3 | `14:00–15:00` |

---

## Persiapan & Cara Menjalankan

### 1. Konfigurasi Firebase Realtime Database
1. Buat database baru di [Firebase Console](https://console.firebase.google.com/) (**Realtime Database** → *Test Mode* untuk pengembangan).
2. Salin URL database ke `DEFAULT_FIREBASE_URL` pada `packages/shared/src/config.ts`.
3. Sinkronkan konfigurasi ke header C++ firmware:
   ```bash
   npm run sync:firmware
   ```

### 2. Build Firmware & Jalankan Simulasi Wokwi
Pastikan ekstensi **PlatformIO IDE** dan **Wokwi Simulator** sudah terpasang di VS Code:
```bash
npm run firmware:build
```
Setelah proses build selesai, buka `apps/firmware/diagram.json` lalu klik tombol **Start Simulation (`▶`)**.

Untuk mengubah jam simulasi secara cepat melalui Serial Monitor:
```text
SET 15:30
SET 01/12/2026 15:30
```

### 3. Jalankan Aplikasi Mobile (Expo)
```bash
npm run mobile
```
Pindai QR code menggunakan **Expo Go** di perangkat ponsel, atau jalankan build Android langsung dengan:
```bash
npm run mobile:android
```

### 4. Pengujian Otomatis
Menjalankan unit test parser tanggal/jam, deteksi bentrok jadwal, serta pengecekan tipe TypeScript:
```bash
npm test
```

---

## Struktur Data Firebase (`/rooms/105`)

```json
{
  "rooms": {
    "105": {
      "state": {
        "door": "Locked",
        "status": "Online - R105 Ready",
        "remoteUnlock": false,
        "updatedAt": "01/12/2026 08:00:00"
      },
      "reservations": {
        "-PushId": {
          "uid": "01020304",
          "siswa": "Kamalah",
          "tanggal": "01/12/2026",
          "jam": "15:00",
          "jam_selesai": "16:00"
        }
      },
      "logs": {
        "-PushId": {
          "waktu": "01/12/2026 15:05:12",
          "status": "Masuk: Kamalah"
        }
      }
    }
  }
}
```
