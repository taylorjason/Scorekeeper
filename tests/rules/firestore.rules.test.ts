// Tests firestore.rules on the local emulator. Run with `npm run test:rules`.
import { beforeEach, describe, expect, it } from 'vitest';
import { generateRoomId } from '../../src/firebase-sync';
import { appData, rounds } from '../fixtures';

const HOST = `http://127.0.0.1:${process.env['FIRESTORE_EMULATOR_PORT']}`;
const ROOT = 'projects/demo-scorekeeper/databases/(default)/documents';
const b64 = (v: unknown): string => Buffer.from(JSON.stringify(v)).toString('base64url');
/** The emulator accepts unsigned tokens. */
const USER = `Bearer ${b64({ alg: 'none', type: 'JWT' })}.${b64({ sub: 'someone', user_id: 'someone', firebase: { sign_in_provider: 'anonymous' } })}.`;
const OWNER = 'Bearer owner'; // skips the rules

function encode(v: unknown): unknown {
  if (v === null) return { nullValue: null };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(encode) } };
  switch (typeof v) {
    case 'string': return { stringValue: v };
    case 'boolean': return { booleanValue: v };
    case 'number': return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
    default: return { mapValue: { fields: fields(v as object) } };
  }
}
const fields = (o: object) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => [k, encode(v)]));

const call = async (method: string, path: string, auth: string | null, body?: unknown): Promise<number> => (await fetch(`${HOST}/${path}`, {
  method,
  headers: { 'content-type': 'application/json', ...(auth ? { authorization: auth } : {}) },
  body: body === undefined ? undefined : JSON.stringify(body),
})).status;

const write = (path: string, data: object, exists: boolean, auth: string | null = USER) =>
  call('POST', `v1/${ROOT}:commit`, auth, { writes: [{ update: { name: `${ROOT}/${path}`, fields: fields(data) }, currentDocument: { exists } }] });
const create = (id: string, data: object = room(), auth: string | null = USER) => write(`rooms/${id}`, data, false, auth);
const update = (id: string, data: object = room({ rev: 2 }), auth: string | null = USER) => write(`rooms/${id}`, data, true, auth);
const get = (path: string, auth: string | null = USER) => call('GET', `v1/${ROOT}/${path}`, auth);

const room = (extra: object = {}) => ({ appData: appData(), updatedAt: 1767400000000, updatedByDevice: 'device-1', rev: 1, ...extra });
const [OK, DENIED] = [200, 403];
let id: string;

beforeEach(async () => {
  await call('DELETE', `emulator/v1/${ROOT}`, OWNER);
  id = generateRoomId();
});

describe('a room', () => {
  it('can be created, read and updated by anyone who is signed in and has its ID', async () => {
    expect(await create(id)).toBe(OK);
    expect(await get(`rooms/${id}`)).toBe(OK);
    expect(await update(id)).toBe(OK);
  });

  it('is closed to someone who is not signed in', async () => {
    expect(await create(id, room(), null)).toBe(DENIED);
    await create(id);
    expect(await get(`rooms/${id}`, null)).toBe(DENIED);
    expect(await update(id, room({ rev: 2 }), null)).toBe(DENIED);
  });

  it('can not be listed, searched or deleted', async () => {
    await create(id);
    expect(await get('rooms')).toBe(DENIED);
    expect(await call('POST', `v1/${ROOT}:runQuery`, USER, { structuredQuery: { from: [{ collectionId: 'rooms' }], limit: 1 } })).toBe(DENIED);
    expect(await call('DELETE', `v1/${ROOT}/rooms/${id}`, USER)).toBe(DENIED);
  });

  it('needs a long ID to be created', async () => {
    for (const short of ['friday', 'a'.repeat(21), `${'a'.repeat(22)}.`]) expect(await create(short)).toBe(DENIED);
  });

  it('with a short ID keeps working, also with old app versions', async () => {
    const { rev: _, ...old } = room();
    expect(await create('friday', old, OWNER)).toBe(OK);
    expect(await get('rooms/friday')).toBe(OK);
    expect(await update('friday', old)).toBe(OK); // old version
    expect(await update('friday', room())).toBe(OK); // this version
    expect(await update('friday', old)).toBe(OK); // old version again
    expect(await create(id, room())).toBe(OK); // and it can move to a new room
  });

  it('only accepts the next revision', async () => {
    await create(id);
    expect(await update(id, room({ rev: 1 }))).toBe(DENIED);
    expect(await update(id, room({ rev: 3 }))).toBe(DENIED);
    expect(await update(id, room({ rev: 2 }))).toBe(OK);
  });

  it.each<[string, object]>([
    ['nothing in it', {}],
    ['extra fields', room({ extra: 1 })],
    ['no device', { ...room(), updatedByDevice: undefined }],
    ['a long device name', room({ updatedByDevice: 'x'.repeat(101) })],
    ['a date as text', room({ updatedAt: 'now' })],
    ['a wrong revision', room({ rev: 'x' })],
    ['data as text', room({ appData: 'x' })],
    ['a missing table', room({ appData: { ...appData(), matches: undefined } })],
    ['a table as a map', room({ appData: { ...appData(), players: { a: 1 } } })],
    ['an unknown table', room({ appData: { ...appData(), files: [] } })],
    ['too many players', room({ appData: { ...appData(), players: Array.from({ length: 1001 }, () => 1) } })],
  ])('is refused with %s', async (_, data) => {
    expect(await create(id, data)).toBe(DENIED);
    await create(id);
    expect(await update(id, { ...data, ...('rev' in data && data.rev === 1 ? { rev: 2 } : {}) })).toBe(DENIED);
  });

  it('can hold thousands of scores', async () => {
    const scores = rounds(1, [1, 2], Array.from({ length: 2000 }, () => [1, 2]));
    expect(await create(id, room({ appData: appData({ scoreEntries: scores }) }))).toBe(OK);
  });
});

it('every other path is closed', async () => {
  expect(await write('other/x', { a: 1 }, false)).toBe(DENIED);
  expect(await get('other/x')).toBe(DENIED);
  await create(id);
  expect(await write(`rooms/${id}/notes/x`, { a: 1 }, false)).toBe(DENIED);
});
