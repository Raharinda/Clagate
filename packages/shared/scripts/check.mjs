import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch {
      return nextResolve(`${specifier}.ts`, context);
    }
  },
});

const { findConflict, parseDateInput, parseTimeInput, ROOM_ID, STUDENTS } =
  await import('../src/index.ts');

assert.equal(ROOM_ID, 105);
assert.equal(STUDENTS.length, 4);

assert.deepEqual(parseDateInput('01/12/2026'), {
  day: 1,
  month: 12,
  year: 2026,
  display: '01/12/2026',
});
assert.deepEqual(parseDateInput('2026-12-01'), {
  day: 1,
  month: 12,
  year: 2026,
  display: '01/12/2026',
});
assert.equal(parseDateInput('31/02/2026'), null);

assert.equal(parseTimeInput('15:30'), 15 * 60 + 30);
assert.equal(parseTimeInput('08.00'), 8 * 60);
assert.equal(parseTimeInput('25:00'), null);
assert.equal(parseTimeInput('15:99'), null);

const targetDate = parseDateInput('01/12/2026');
const existing = [
  {
    id: 'r1',
    siswa: 'Kamalah',
    tanggal: '01/12/2026',
    jam: '15:00',
    jam_selesai: '16:00',
  },
];

assert.ok(findConflict(targetDate, 9 * 60, 10 * 60, existing)?.includes('Kelas 1'));
assert.ok(findConflict(targetDate, 15 * 60 + 30, 16 * 60 + 30, existing)?.includes('Kamalah'));
assert.equal(findConflict(targetDate, 11 * 60, 12 * 60, existing), null);

const nextDay = parseDateInput('02/12/2026');
assert.equal(findConflict(nextDay, 15 * 60, 16 * 60, existing), null);

console.log('@clagate/shared checks passed.');
