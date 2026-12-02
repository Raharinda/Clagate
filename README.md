# Clagate — Smart Door Lock (Room 105)

Monorepo sistem kunci pintu ruangan pintar berbasis **ESP32 (RFID + RTC + LCD I2C)**, **Wokwi Simulator**, **Firebase Realtime Database**, dan aplikasi mobile **Expo (React Native)**.

Mahasiswa dapat membuka pintu menggunakan kartu RFID sesuai **jadwal kuliah reguler** maupun melalui **reservasi ruangan** yang dibuat dari aplikasi mobile di luar jam kuliah.

---

## Fitur Utama

- **Akses RFID Terjadwal**: Validasi UID kartu terhadap jadwal kuliah tetap maupun reservasi aktif di Firebase.
- **Reservasi Ruangan & Deteksi Bentrok**: Pembuatan reservasi dari aplikasi mobile lengkap dengan validasi jadwal bentrok.
- **Kontrol Jarak Jauh & Demo RTC**: Buka pintu jarak jauh (*Remote Unlock*) serta pengaturan waktu demo RTC langsung dari aplikasi mobile maupun Serial Monitor.
- **Log & Status Real-Time**: Pemantauan status pintu (*Locked/Unlocked*) dan riwayat akses secara langsung melalui Firebase Realtime Database.
- **Single Source of Truth**: Konfigurasi ruangan, daftar kartu, jadwal, dan kredensial `.env` disinkronkan otomatis ke header C++ firmware (`shared_config.h` & `secrets.h`).

---

## Arsitektur Monorepo

```text
clagate/
├── apps/
│   ├── firmware/                # Firmware C++ ESP32 (PlatformIO) & skema Wokwi
│   │   ├── src/main.cpp         # Program utama RFID, RTC, LCD, & klien REST Firebase
│   │   ├── include/             # Header shared_config.h & secrets.h (gitignored) hasil sinkronisasi
│   │   ├── diagram.json         # Skema rangkaian Wokwi Simulator
│   │   └── wokwi.toml           # Konfigurasi binary Wokwi
│   └── mobile/                  # Aplikasi Expo React Native (@clagate/mobile)
│       ├── App.tsx              # Halaman utama kontrol pintu, reservasi, & riwayat
│       ├── .env                 # Symlink ke ../../.env
│       └── src/                 # Komponen UI modular, hook state, & layanan API
├── packages/
│   └── shared/                  # Pusat konfigurasi & utilitas bersama (@clagate/shared)
│       ├── src/config.ts        # ROOM_ID, pembacaan env, daftar UID kartu, & jadwal tetap
│       ├── src/schedule.ts      # Parser tanggal/jam & deteksi bentrok jadwal
│       └── scripts/             # Unit test & generator C++ shared_config.h + secrets.h
├── .env.example                 # Template environment variables
├── package.json                 # Konfigurasi npm workspaces & skrip root
├── platformio.ini               # Konfigurasi build ESP32 langsung dari root
└── wokwi.toml                   # Konfigurasi Wokwi Simulator dari root
```

---

## Prasyarat

- **Node.js** (v18+ disarankan) & **npm**
- **VS Code** dengan ekstensi **PlatformIO IDE** dan **Wokwi Simulator** (untuk build & simulasi firmware)
- **Expo Go** di perangkat ponsel atau Android/iOS emulator (untuk menjalankan aplikasi mobile)

---

## Persiapan & Konfigurasi

### 1. Install Dependensi
Jalankan perintah berikut di root repositori:
```bash
npm install
```

### 2. Konfigurasi Environment (`.env`)
1. Buat database **Realtime Database** di [Firebase Console](https://console.firebase.google.com/) (gunakan *Test Mode* untuk pengembangan).
2. Salin file `.env.example` menjadi `.env` di root proyek:
   ```bash
   cp .env.example .env
   ```
3. Isi variabel pada `.env`:
   - `EXPO_PUBLIC_FIREBASE_URL`: URL Firebase Realtime Database Anda.
   - `EXPO_PUBLIC_FIREBASE_SECRET`: Database secret / token (kosongkan jika menggunakan *Test Mode*).
   > **Catatan:** `apps/mobile/.env` adalah symlink ke `.env` di root sehingga aplikasi Expo dan skrip firmware membaca konfigurasi yang sama.

### 3. Sinkronkan Konfigurasi ke Firmware
Generate ulang `apps/firmware/include/shared_config.h` (konfigurasi non-rahasia) dan `apps/firmware/include/secrets.h` (kredensial Firebase dari `.env`, sudah masuk `.gitignore`):
```bash
npm run sync:firmware
```

---

## Cara Menjalankan

### 1. Build Firmware & Simulasi Wokwi
```bash
npm run firmware:build
```
Setelah proses build selesai, buka `apps/firmware/diagram.json` di VS Code lalu klik tombol **Start Simulation (`▶`)**.

Untuk mengubah jam simulasi RTC secara cepat melalui **Serial Monitor**:
```text
SET 15:30
SET 01/12/2026 15:30
```

### 2. Jalankan Aplikasi Mobile (Expo)
```bash
npm run mobile
```
Pindai QR code menggunakan **Expo Go** di perangkat ponsel, atau jalankan target platform tertentu:
```bash
npm run mobile:android
npm run mobile:ios
npm run mobile:web
```

### 3. Pengujian & Pengecekan Tipe
Menjalankan unit test parser tanggal/jam, deteksi bentrok jadwal, serta pengecekan tipe TypeScript:
```bash
npm test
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
