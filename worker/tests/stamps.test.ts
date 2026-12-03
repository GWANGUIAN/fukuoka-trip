import { strict as assert } from 'node:assert';
import { validateStampLocation, earnStamp } from '../src/stamps';
import type { Env } from '../src/http';

const now = Date.now();
const valid = { lat: 33.593357, lng: 130.411011, accuracy: 20, timestamp: now };
assert.doesNotThrow(() => validateStampLocation('kushida', valid, now));
assert.throws(() => validateStampLocation('not-a-landmark', valid, now));
assert.throws(() => validateStampLocation('kushida', { ...valid, lat: 35 }, now));
assert.throws(() => validateStampLocation('kushida', { ...valid, accuracy: 101 }, now));
assert.throws(() => validateStampLocation('kushida', { ...valid, timestamp: now - 61000 }, now));
assert.throws(() => validateStampLocation('kushida', { ...valid, lat: NaN }, now));

const saved = new Map<string, { member: string; placeId: string; earnedAt: string }>();
const env = { DB: { prepare(sql: string) { return { bind(member: string, placeId: string, earnedAt: string) { return {
  async run() { const key = `${member}:${placeId}`; if (!saved.has(key)) saved.set(key, { member, placeId, earnedAt }); },
  async first() { return saved.get(`${member}:${placeId}`); },
}; } }; } } } as unknown as Env;
const request = () => new Request('https://example.test/stamps', { method: 'POST', body: JSON.stringify({ placeId: 'kushida', ...valid }) });
await earnStamp(request(), env, 'A');
await earnStamp(request(), env, 'A');
await earnStamp(request(), env, 'B');
assert.equal(saved.size, 2);
assert.deepEqual(Object.keys(saved.get('A:kushida')!).sort(), ['earnedAt', 'member', 'placeId']);
console.log('stamp location and per-member idempotency checks passed');
