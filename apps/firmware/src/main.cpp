#include <Arduino.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <Wire.h>
#include <SPI.h>
#include <RTClib.h>
#include <LiquidCrystal_I2C.h>
#include <MFRC522.h>

#include "shared_config.h"
#include "secrets.h"

// Forward declarations sesuai panduan PlatformIO (.ino -> .cpp)
bool firebaseReady();
String fbUrl(const String& path);
String fbRequest(const char* method, const String& path, const String& payload = "");
String nowTimestamp();
void syncStateToFirebase(const char* door, const String& statusMsg, bool addLog = true, bool resetRemote = false);
bool checkRemoteUnlockFirebase();
bool applyRtcString(const String& input);
void beep(int times, int onMs, int offMs);
void showMessage(const char* l1, const char* l2);
bool parseDate(const String& s, int& d, int& mo, int& y, int defaultYear);
int parseTimeMin(const String& s);
int findStudentIndex(const String& uid);
bool hasReservationInFirebase(int studentIdx, const DateTime& now, int nowMin);
bool hasAccessNow(int studentIdx);
void checkSerialCommand();
String readCard();
void unlockDoor(const char* name);
void alarmLockout();
void denyAccess(const String& firebaseReason,
                const char* l1, const char* l2,
                const char* l3 = nullptr, const char* l4 = nullptr,
                const char* l5 = nullptr, const char* l6 = nullptr);
void setup();
void loop();

// Konfigurasi WiFi (Default untuk Wokwi; ganti jika di ESP32 asli)
const char* WIFI_SSID = "Wokwi-GUEST";
const char* WIFI_PASS = "";

#define SS_PIN      5
#define RST_PIN     27
#define RELAY_PIN   26
#define LED_GREEN   25
#define LED_RED     33
#define BUZZER_PIN  14

#define RELAY_ON  HIGH
#define RELAY_OFF LOW

const unsigned long UNLOCK_MS      = 5000;
const int           MAX_FAIL       = 3;
const unsigned long LOCKOUT_MS     = 10000;
const unsigned long REMOTE_POLL_MS = 3000;

MFRC522 rfid(SS_PIN, RST_PIN);
LiquidCrystal_I2C lcd(0x27, 16, 2);
RTC_DS1307 rtc;
// shortcut: setInsecure() melewati verifikasi sertifikat TLS demi kemudahan Wokwi, gunakan setCACert() untuk produksi
WiFiClientSecure tlsClient;

int failCount = 0;
unsigned long lastClockUpdate = 0;
unsigned long lastRemotePoll  = 0;

bool firebaseReady() {
  return WiFi.status() == WL_CONNECTED &&
         strlen(FIREBASE_URL) > 0 &&
         !String(FIREBASE_URL).startsWith("https://GANTI");
}

String fbUrl(const String& path) {
  String base = FIREBASE_URL;
  if (base.endsWith("/")) base.remove(base.length() - 1);
  String url = base + path + ".json";
  if (strlen(FIREBASE_SECRET) > 0) url += String("?auth=") + FIREBASE_SECRET;
  return url;
}

String fbRequest(const char* method, const String& path, const String& payload) {
  if (!firebaseReady()) return "";
  HTTPClient http;
  http.setFollowRedirects(HTTPC_STRICT_FOLLOW_REDIRECTS);
  http.setReuse(true);
  if (!http.begin(tlsClient, fbUrl(path))) return "";
  http.addHeader("Content-Type", "application/json");

  int code = -1;
  if (strcmp(method, "GET") == 0) {
    code = http.GET();
  } else if (strcmp(method, "PUT") == 0) {
    code = http.PUT(payload);
  } else if (strcmp(method, "POST") == 0) {
    code = http.POST(payload);
  } else {
    code = http.sendRequest(method, payload);
  }

  String resp = (code >= 200 && code < 300) ? http.getString() : "";
  if (code < 200 || code >= 300) {
    Serial.printf("[Firebase %s %s] HTTP %d\n", method, path.c_str(), code);
  }
  http.end();
  return resp;
}

String nowTimestamp() {
  DateTime now = rtc.now();
  char buf[24];
  snprintf(buf, sizeof(buf), "%02d/%02d/%04d %02d:%02d:%02d",
           now.day(), now.month(), now.year(),
           now.hour(), now.minute(), now.second());
  return String(buf);
}

void syncStateToFirebase(const char* door, const String& statusMsg, bool addLog, bool resetRemote) {
  Serial.printf("[Firebase] door=%s | status=%s\n", door, statusMsg.c_str());
  if (!firebaseReady()) return;

  JsonDocument stateDoc;
  stateDoc["door"]      = door;
  stateDoc["status"]    = statusMsg;
  stateDoc["updatedAt"] = nowTimestamp();
  if (resetRemote) stateDoc["remoteUnlock"] = false;

  String body;
  serializeJson(stateDoc, body);
  fbRequest("PATCH", "/rooms/" + String(ROOM_ID) + "/state", body);

  if (addLog) {
    JsonDocument logDoc;
    logDoc["waktu"]  = nowTimestamp();
    logDoc["status"] = statusMsg;
    String logBody;
    serializeJson(logDoc, logBody);
    fbRequest("POST", "/rooms/" + String(ROOM_ID) + "/logs", logBody);
  }
}

bool checkRemoteUnlockFirebase() {
  if (!firebaseReady()) return false;
  String resp = fbRequest("GET", "/rooms/" + String(ROOM_ID) + "/state");
  resp.trim();
  if (resp.length() == 0 || resp == "null") return false;

  JsonDocument doc;
  if (deserializeJson(doc, resp)) return false;

  const char* setRtcRaw = doc["setRtc"] | "";
  String setRtc = String(setRtcRaw);
  setRtc.trim();
  if (setRtc.length() > 0) {
    fbRequest("PATCH", "/rooms/" + String(ROOM_ID) + "/state", "{\"setRtc\":\"\"}");
    if (applyRtcString(setRtc)) {
      syncStateToFirebase("Locked", "RTC Demo: " + setRtc, false);
    }
  }

  bool remoteUnlock = doc["remoteUnlock"] | false;
  if (remoteUnlock) {
    fbRequest("PUT", "/rooms/" + String(ROOM_ID) + "/state/remoteUnlock", "false");
    return true;
  }
  return false;
}

void beep(int times, int onMs, int offMs) {
  for (int i = 0; i < times; i++) {
    tone(BUZZER_PIN, 2000);
    delay(onMs);
    noTone(BUZZER_PIN);
    if (i < times - 1) delay(offMs);
  }
}

void showMessage(const char* l1, const char* l2) {
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print(l1);
  lcd.setCursor(0, 1);
  lcd.print(l2);
}

bool parseDate(const String& s, int& d, int& mo, int& y, int defaultYear) {
  String t = s;
  t.trim();
  int a, b, c;
  if (sscanf(t.c_str(), "%d/%d/%d", &a, &b, &c) == 3 ||
      sscanf(t.c_str(), "%d-%d-%d", &a, &b, &c) == 3) {
    if (a > 1900) { y = a; mo = b; d = c; }
    else { d = a; mo = b; y = (c < 100) ? c + 2000 : c; }
  } else if (sscanf(t.c_str(), "%d/%d", &d, &mo) == 2 ||
             sscanf(t.c_str(), "%d-%d", &d, &mo) == 2) {
    y = defaultYear;
  } else {
    return false;
  }
  return mo >= 1 && mo <= 12 && d >= 1 && d <= 31 &&
         DateTime(y, mo, d, 0, 0, 0).isValid();
}

int parseTimeMin(const String& s) {
  String t = s;
  t.trim();
  if (t.length() == 0) return -1;
  int h = -1, m = 0;
  char extra;
  if (sscanf(t.c_str(), "%d:%d%c", &h, &m, &extra) == 2 ||
      sscanf(t.c_str(), "%d.%d%c", &h, &m, &extra) == 2 ||
      sscanf(t.c_str(), "%d%c", &h, &extra) == 1) {
    if (h >= 0 && h < 24 && m >= 0 && m < 60) return h * 60 + m;
  }
  return -1;
}

int findStudentIndex(const String& uid) {
  for (int i = 0; i < STUDENT_COUNT; i++) {
    if (uid.equalsIgnoreCase(students[i].uid)) return i;
  }
  return -1;
}

bool hasReservationInFirebase(int studentIdx, const DateTime& now, int nowMin) {
  if (!firebaseReady()) return false;
  String json = fbRequest("GET", "/rooms/" + String(ROOM_ID) + "/reservations");
  if (json.length() == 0 || json == "null") return false;

  JsonDocument doc;
  if (deserializeJson(doc, json)) return false;

  auto matchItem = [&](JsonObject item) -> bool {
    if (item.isNull()) return false;
    const char* rUid  = item["uid"] | "";
    const char* rName = item["siswa"] | (item["name"] | "");
    bool sameStudent = String(rUid).equalsIgnoreCase(students[studentIdx].uid) ||
                       String(rName).equalsIgnoreCase(students[studentIdx].name);
    if (!sameStudent) return false;

    const char* rDate  = item["tanggal"] | (item["date"] | "");
    const char* rStart = item["jam"] | (item["start"] | "");
    const char* rEnd   = item["jam_selesai"] | (item["end"] | "");

    int d, mo, y;
    if (!parseDate(rDate, d, mo, y, now.year())) return false;
    if (y != now.year() || mo != now.month() || d != now.day()) return false;

    int startMin = parseTimeMin(rStart);
    int endMin   = parseTimeMin(rEnd);
    return startMin >= 0 && endMin > startMin && nowMin >= startMin && nowMin < endMin;
  };

  if (doc.is<JsonObject>()) {
    for (JsonPair kv : doc.as<JsonObject>()) {
      if (kv.value().is<JsonObject>() && matchItem(kv.value().as<JsonObject>())) return true;
    }
  } else if (doc.is<JsonArray>()) {
    for (JsonVariant v : doc.as<JsonArray>()) {
      if (v.is<JsonObject>() && matchItem(v.as<JsonObject>())) return true;
    }
  }
  return false;
}

bool hasAccessNow(int studentIdx) {
  DateTime now = rtc.now();
  int nowMin = now.hour() * 60 + now.minute();
  int dow = now.dayOfTheWeek();
  byte classId = students[studentIdx].classId;

  for (int i = 0; i < SCHEDULE_COUNT; i++) {
    const Schedule& s = schedules[i];
    if (s.classId != classId) continue;
    if (s.room != ROOM_ID) continue;
    if (!(s.dayMask & (1 << dow))) continue;
    if (nowMin >= s.startMin && nowMin < s.endMin) return true;
  }

  showMessage("Checking Cloud", "Please wait...");
  return hasReservationInFirebase(studentIdx, now, nowMin);
}

bool applyRtcString(const String& input) {
  String t = input;
  t.trim();
  int d, mo, y, h, m;
  if (sscanf(t.c_str(), "%d/%d/%d %d:%d", &d, &mo, &y, &h, &m) == 5 &&
      h >= 0 && h < 24 && m >= 0 && m < 60 && DateTime(y, mo, d, h, m, 0).isValid()) {
    rtc.adjust(DateTime(y, mo, d, h, m, 0));
    Serial.printf("RTC set to %02d/%02d/%04d %02d:%02d\n", d, mo, y, h, m);
    return true;
  }
  if (sscanf(t.c_str(), "%d:%d", &h, &m) == 2 &&
      h >= 0 && h < 24 && m >= 0 && m < 60) {
    DateTime now = rtc.now();
    rtc.adjust(DateTime(now.year(), now.month(), now.day(), h, m, 0));
    Serial.printf("RTC time set to %02d:%02d\n", h, m);
    return true;
  }
  return false;
}

void checkSerialCommand() {
  if (!Serial.available()) return;
  String line = Serial.readStringUntil('\n');
  line.trim();
  line.toUpperCase();
  if (!line.startsWith("SET ")) return;

  if (!applyRtcString(line.substring(4))) {
    Serial.println("Invalid format. Example: SET 15:30 or SET 29/11/2026 15:30");
  }
}

String readCard() {
  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) return "";
  String uid = "";
  for (byte i = 0; i < rfid.uid.size; i++) {
    if (rfid.uid.uidByte[i] < 0x10) uid += "0";
    uid += String(rfid.uid.uidByte[i], HEX);
  }
  uid.toUpperCase();
  rfid.PICC_HaltA();
  rfid.PCD_StopCrypto1();
  return uid;
}

void unlockDoor(const char* name) {
  failCount = 0;
  digitalWrite(LED_RED, LOW);
  digitalWrite(LED_GREEN, HIGH);
  digitalWrite(RELAY_PIN, RELAY_ON);

  char line2[17];
  snprintf(line2, sizeof(line2), "Welcome %s", name);
  showMessage("Access Granted", line2);
  beep(1, 150, 0);

  unsigned long start = millis();
  syncStateToFirebase("Unlocked", String("Masuk: ") + name, true);

  while (millis() - start < UNLOCK_MS) {
    int remaining = (UNLOCK_MS - (millis() - start)) / 1000 + 1;
    lcd.setCursor(14, 0);
    lcd.print(remaining);
    lcd.print("s");
    delay(100);
  }

  digitalWrite(RELAY_PIN, RELAY_OFF);
  digitalWrite(LED_GREEN, LOW);
  showMessage("Door Locked", "");
  beep(2, 80, 80);
  syncStateToFirebase("Locked", String("Terkunci (Last: ") + name + ")", false);
  delay(500);
}

void alarmLockout() {
  showMessage("!! ALARM !!", "System Locked");
  Serial.println("-> ALARM: too many failed attempts, system locked");
  syncStateToFirebase("ALARM", "ALARM! 3x Gagal - System Locked", true);

  unsigned long start = millis();
  while (millis() - start < LOCKOUT_MS) {
    digitalWrite(LED_RED, HIGH);
    tone(BUZZER_PIN, 2500);
    delay(200);
    digitalWrite(LED_RED, LOW);
    noTone(BUZZER_PIN);
    delay(200);
  }
  failCount = 0;
  syncStateToFirebase("Locked", "Terkunci (Lockout Selesai)", false);
  lcd.clear();
}

void denyAccess(const String& firebaseReason,
                const char* l1, const char* l2,
                const char* l3, const char* l4,
                const char* l5, const char* l6) {
  failCount++;
  digitalWrite(LED_RED, HIGH);

  showMessage(l1, l2);
  beep(3, 100, 100);
  unsigned long stepStart = millis();
  syncStateToFirebase("Locked", firebaseReason, true);
  while (millis() - stepStart < 1500) delay(50);

  if (l3 != nullptr) {
    showMessage(l3, l4);
    delay(1500);
  }
  if (l5 != nullptr) {
    showMessage(l5, l6);
    delay(1500);
  }

  digitalWrite(LED_RED, LOW);

  if (failCount >= MAX_FAIL) alarmLockout();
}

void setup() {
  Serial.begin(115200);

  pinMode(RELAY_PIN, OUTPUT);
  pinMode(LED_GREEN, OUTPUT);
  pinMode(LED_RED, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  digitalWrite(RELAY_PIN, RELAY_OFF);
  digitalWrite(LED_GREEN, LOW);
  digitalWrite(LED_RED, LOW);
  digitalWrite(BUZZER_PIN, LOW);

  Wire.begin(21, 22);
  lcd.init();
  lcd.backlight();
  showMessage("Clagate", "Room 105");

  if (!rtc.begin()) {
    showMessage("RTC Error!", "Check wiring");
    Serial.println("RTC error! Check wiring.");
    while (true) delay(1000);
  }
  if (!rtc.isrunning()) {
    rtc.adjust(DateTime(F(__DATE__), F(__TIME__)));
  }

  SPI.begin();
  rfid.PCD_Init();

  tlsClient.setInsecure();

  showMessage("Connecting WiFi", WIFI_SSID);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  unsigned long wifiStart = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - wifiStart < 8000) {
    delay(250);
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("WiFi connected.");
    if (strlen(FIREBASE_URL) == 0 || String(FIREBASE_URL).startsWith("https://GANTI")) {
      Serial.println("PERHATIAN: Isi EXPO_PUBLIC_FIREBASE_URL di .env lalu jalankan `npm run sync:firmware`!");
    } else {
      syncStateToFirebase("Locked", "Online - R105 Ready", false, true);
    }
  } else {
    Serial.println("WiFi timeout, running offline.");
  }

  Serial.println("Clagate Room 105 ready.");
  Serial.println("Set RTC: SET HH:MM  atau  SET DD/MM/YYYY HH:MM");

  beep(1, 100, 0);
  delay(1000);
  lcd.clear();
}

void loop() {
  checkSerialCommand();

  if (millis() - lastRemotePoll >= REMOTE_POLL_MS) {
    lastRemotePoll = millis();
    if (checkRemoteUnlockFirebase()) {
      Serial.println("-> Remote Unlock dari Firebase App");
      unlockDoor("Admin App");
      lcd.clear();
      return;
    }
  }

  if (millis() - lastClockUpdate >= 1000) {
    lastClockUpdate = millis();
    DateTime now = rtc.now();
    char buf[17];
    lcd.setCursor(0, 0);
    lcd.print("R105 Tap Card   ");
    snprintf(buf, sizeof(buf), "%02d:%02d:%02d %02d/%02d ",
             now.hour(), now.minute(), now.second(), now.day(), now.month());
    lcd.setCursor(0, 1);
    lcd.print(buf);
  }

  String uid = readCard();
  if (uid.length() == 0) return;

  Serial.println("UID: " + uid);

  int idx = findStudentIndex(uid);
  if (idx < 0) {
    Serial.println("-> Card not registered");
    denyAccess("Ditolak: Invalid (" + uid + ")",
               "Access Denied", "Invalid Card",
               "Please check", "your card",
               "or contact", "the staff");
  } else if (!hasAccessNow(idx)) {
    const char* name = students[idx].name;
    Serial.printf("-> %s: no schedule/reservation in room %d\n", name, ROOM_ID);
    denyAccess(String("Ditolak: ") + name + " (No Sched)",
               name, "No Schedule",
               "Please check", "your schedule");
  } else {
    const char* name = students[idx].name;
    Serial.printf("-> %s: Access Granted\n", name);
    unlockDoor(name);
  }
  lcd.clear();
}
