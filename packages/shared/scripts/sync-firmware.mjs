import fs from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch {
      return nextResolve(`${specifier}.ts`, context);
    }
  },
});

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootEnvPath = path.resolve(__dirname, '../../../.env');
if (fs.existsSync(rootEnvPath)) {
  const envContent = fs.readFileSync(rootEnvPath, 'utf8');
  for (const rawLine of envContent.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

const {
  DEFAULT_FIREBASE_SECRET,
  DEFAULT_FIREBASE_URL,
  FIXED_SCHEDULES,
  ROOM_ID,
  STUDENTS,
} = await import('../src/config.ts');

const esc = (str) => String(str).replace(/\\/g, '\\\\').replace(/"/g, '\\"');

const studentRows = STUDENTS.map(
  (s) => `  { "${esc(s.uid)}", "${esc(s.name)}", ${s.classId} }, // ${s.cardNote}`,
).join('\n');

const scheduleRows = FIXED_SCHEDULES.map(
  (sc) =>
    `  { ${sc.classId}, ${sc.room}, 0x${sc.dayMask.toString(16).toUpperCase()}, ${sc.startMin}, ${sc.endMin} }, // ${sc.label}: ${sc.timeRange}`,
).join('\n');

const header = `#pragma once
#include <Arduino.h>

// File ini di-generate otomatis dari packages/shared/src/config.ts
// Jalankan \`npm run sync:firmware\` dari root monorepo setelah mengubah konfigurasi bersama.

const int ROOM_ID = ${ROOM_ID};

struct Student {
  const char* uid;
  const char* name;
  byte        classId;
};

const Student students[] = {
${studentRows}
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
${scheduleRows}
};
const int SCHEDULE_COUNT = sizeof(schedules) / sizeof(schedules[0]);
`;

const secretsHeader = `#pragma once

// File ini di-generate otomatis dari .env (jangan di-commit ke git).
// Jalankan \`npm run sync:firmware\` dari root monorepo setelah mengubah .env.

const char* FIREBASE_URL    = "${esc(DEFAULT_FIREBASE_URL)}";
const char* FIREBASE_SECRET = "${esc(DEFAULT_FIREBASE_SECRET)}";
`;

const outPath = path.resolve(
  __dirname,
  '../../../apps/firmware/include/shared_config.h',
);
const secretsOutPath = path.resolve(
  __dirname,
  '../../../apps/firmware/include/secrets.h',
);
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, header, 'utf8');
fs.writeFileSync(secretsOutPath, secretsHeader, 'utf8');
console.log(`Synced shared config -> ${path.relative(process.cwd(), outPath)}`);
console.log(`Synced secrets       -> ${path.relative(process.cwd(), secretsOutPath)}`);
