import type { FirebaseRoomConfig, AppData } from './types';
import { exportAll, rewriteAll } from './db';
import {
  canonical, changes, guessBase, mergeData, sameRecords,
  type Conflict, type MergeResult, type Records, type Side,
} from './merge';
import { IS_PREVIEW, scopedName, storage } from './storage';
import { loadBase, saveBackup, saveBase } from './sync-store';
import { InvalidDataError, validateAppData } from './validate';

const ROOM_CONFIG_KEY = 'scorekeeper_firebase_room';
const DEVICE_ID_KEY = 'scorekeeper_device_id';

// Hardcoded — Firebase API keys are public identifiers, not secrets.
// Security is enforced by Firestore Rules (auth required).
const DEFAULT_FIREBASE_CONFIG = {
  apiKey: 'AIzaSyBbZi_h_jLEi3ioJ1IBpGq2x4Uk7XN1mKA',
  projectId: 'scorekeeper-c9b39',
  appId: '1:762963882089:web:68bafeb234d5d05f5d32f8',
};

// ─── Device ID ───────────────────────────────────────────────────────────────

function generateUUID(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // Fallback for older mobile WebKit
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (crypto.getRandomValues(new Uint8Array(1))[0] & 0xf) | (c === 'x' ? 0 : 0x8);
    return r.toString(16);
  });
}

function getDeviceId(): string {
  let id = storage.getItem(DEVICE_ID_KEY);
  if (!id) {
    id = generateUUID();
    storage.setItem(DEVICE_ID_KEY, id);
  }
  return id;
}

// ─── Config persistence ───────────────────────────────────────────────────────

export function getRoomConfig(): FirebaseRoomConfig | null {
  if (IS_PREVIEW) return null;
  try {
    const raw = storage.getItem(ROOM_CONFIG_KEY);
    return raw ? (JSON.parse(raw) as FirebaseRoomConfig) : null;
  } catch {
    return null;
  }
}

export function saveRoomConfig(config: FirebaseRoomConfig): void {
  storage.setItem(ROOM_CONFIG_KEY, JSON.stringify(config));
}

export function clearRoomConfig(): void {
  storage.removeItem(ROOM_CONFIG_KEY);
}

// ─── Room ID generation ───────────────────────────────────────────────────────

const ID_LETTERS = 'abcdefghijkmnpqrstuvwxyz23456789'; // 32, without look-alikes

/** 26 letters of 5 random bits each. The ID is the only key to a room, so it must not be guessable. */
export function generateRoomId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(26)), b => ID_LETTERS[b % 32]).join('');
}

/** Long enough for a new room. firestore.rules has the same limit. */
export function isLongRoomId(roomId: string): boolean {
  return /^[A-Za-z0-9_-]{22,128}$/.test(roomId);
}

/** Usable as a document name. Rooms from before IDs had to be long are fine. */
export function isRoomId(roomId: string): boolean {
  return roomId.length <= 200 && !/[/\s]/.test(roomId) && !/^(\.\.?|__.*__|)$/.test(roomId);
}

// ─── Shareable URL ────────────────────────────────────────────────────────────

export function buildShareableUrl(config: FirebaseRoomConfig): string {
  const base = window.location.origin + window.location.pathname.replace(/\/+$/, '');
  return `${base}#room=${encodeURIComponent(config.roomId)}`;
}

export function parseRoomFromHash(): Omit<FirebaseRoomConfig, 'lastSync'> | null {
  try {
    const hash = window.location.hash;
    if (!hash.startsWith('#room=')) return null;
    const value = hash.slice('#room='.length);

    // Backward compat: old links encoded the full config as base64 JSON
    try {
      const payload = JSON.parse(decodeURIComponent(escape(atob(value)))) as FirebaseRoomConfig;
      if (payload.roomId) return { roomId: payload.roomId };
    } catch { /* not base64 JSON — fall through to plain room ID */ }

    const roomId = decodeURIComponent(value);
    return roomId ? { roomId } : null;
  } catch {
    return null;
  }
}

// ─── Events and status ────────────────────────────────────────────────────────

/** Fired on window after changes from the room were written to this device. */
export const REMOTE_UPDATED = 'scorekeeper:remoteupdated';
/** Fired on window when getSyncStatus() changes. */
export const SYNC_STATUS = 'scorekeeper:syncstatus';

export type SyncStatus =
  | { state: 'off' }
  | { state: 'connecting' }
  | { state: 'synced' }
  | { state: 'pending' } // local changes are on their way
  | { state: 'conflict'; conflicts: Conflict[] }
  | { state: 'missing' } // the room no longer exists
  | { state: 'unsynced'; reason: string };

let _status: SyncStatus = { state: 'off' };

export function getSyncStatus(): SyncStatus {
  return _status;
}

/** Why this device is not in sync, or null when it is or no room is set. */
export function notSyncedReason(): string | null {
  switch (_status.state) {
    case 'unsynced': return _status.reason;
    case 'conflict': return 'The same scores were changed on two devices. Choose which to keep.';
    case 'missing': return 'The room no longer exists.';
    default: return null;
  }
}

function setStatus(status: SyncStatus): void {
  if (canonical(status) === canonical(_status)) return;
  _status = status;
  window.dispatchEvent(new CustomEvent(SYNC_STATUS));
}

// ─── Room document ────────────────────────────────────────────────────────────
//
// One document holds everything. Older versions of the app overwrite it as a
// whole and leave out `rev`, so a revision is recognized by all three fields.

interface RoomDoc {
  data: Records;
  token: string;
  rev: number | null;
}

interface RawRoom { appData: unknown; updatedAt?: unknown; updatedByDevice?: unknown; rev?: unknown }

function tokenOf(raw: RawRoom): string {
  return [raw.updatedAt, raw.updatedByDevice, raw.rev].map(v => String(v ?? '')).join('|');
}

function parseRoom(raw: RawRoom): RoomDoc {
  const { players, games, gameNights, matches, scoreEntries } = validateAppData(raw.appData);
  return {
    data: { players, games, gameNights, matches, scoreEntries },
    token: tokenOf(raw),
    rev: typeof raw.rev === 'number' ? raw.rev : null,
  };
}

function toAppData(data: Records): AppData {
  return { ...data, exportedAt: Date.now(), version: '1.0.0' };
}

// ─── Connection ───────────────────────────────────────────────────────────────

type Firestore = typeof import('firebase/firestore');
interface Client { fs: Firestore; db: import('firebase/firestore').Firestore }
let _client: Promise<Client> | null = null;

function getClient(config: FirebaseRoomConfig): Promise<Client> {
  _client ??= (async () => {
    const [{ initializeApp, getApps, getApp }, fs, auth] = await Promise.all([
      import('firebase/app'), import('firebase/firestore'), import('firebase/auth'),
    ]);
    const projectId = config.projectId ?? DEFAULT_FIREBASE_CONFIG.projectId;
    const exists = getApps().length > 0;
    const app = exists ? getApp() : initializeApp({
      apiKey: config.apiKey ?? DEFAULT_FIREBASE_CONFIG.apiKey,
      projectId,
      appId: config.appId ?? DEFAULT_FIREBASE_CONFIG.appId,
      authDomain: `${projectId}.firebaseapp.com`,
    });
    if (import.meta.env.VITE_FIRESTORE_EMULATOR) { // only in test builds
      const local = fs.initializeFirestore(app, {});
      fs.connectFirestoreEmulator(local, 'localhost', Number(import.meta.env.VITE_FIRESTORE_EMULATOR), { mockUserToken: { sub: 'tester' } });
      return { fs, db: local };
    }
    const db = exists ? fs.getFirestore(app) : fs.initializeFirestore(app, { experimentalAutoDetectLongPolling: true });
    // Not getAuth() for a new app: it also loads sign-in pop-ups, which aren't used
    await auth.signInAnonymously(exists ? auth.getAuth(app) : auth.initializeAuth(app, {
      persistence: [auth.indexedDBLocalPersistence, auth.browserLocalPersistence],
    }));
    return { fs, db };
  })();
  _client.catch(() => { _client = null; }); // so the next attempt starts over
  return _client;
}

async function readRoom({ fs, db }: Client, roomId: string): Promise<RoomDoc | null> {
  // Not getDoc(): offline it can answer from memory, which looks like being in sync
  const snapshot = await fs.getDocFromServer(fs.doc(db, 'rooms', roomId));
  return snapshot.exists() ? parseRoom(snapshot.data() as RawRoom) : null;
}

type WriteResult = { ok: true; token: string } | { ok: false; current: RoomDoc | null };

/** Write the room only if it is still at `expected` (null: does not exist yet). */
async function writeRoom({ fs, db }: Client, roomId: string, data: Records, expected: string | null): Promise<WriteResult> {
  // Firestore rejects `undefined`; a JSON round trip strips it. Also makes sure
  // this device never sends something other devices would refuse.
  const appData = validateAppData(JSON.parse(JSON.stringify(toAppData(data))));
  const ref = fs.doc(db, 'rooms', roomId);
  return fs.runTransaction(db, async tx => {
    const snapshot = await tx.get(ref);
    const raw = snapshot.exists() ? snapshot.data() as RawRoom : null;
    if ((raw && tokenOf(raw)) !== expected) return { ok: false, current: raw && parseRoom(raw) };
    const next = {
      appData,
      updatedAt: Date.now(),
      updatedByDevice: getDeviceId(),
      rev: (typeof raw?.rev === 'number' ? raw.rev : 0) + 1,
    };
    tx.set(ref, next);
    return { ok: true, token: tokenOf(next) };
  });
}

function describeError(err: unknown): string {
  if (err instanceof InvalidDataError) return `The data could not be synced. ${err.message}`;
  const code = String((err as { code?: unknown })?.code ?? '').replace(/^.*\//, '');
  const message = err instanceof Error ? err.message : String(err);
  if (!navigator.onLine || code === 'unavailable' || code === 'network-request-failed') return 'This device is offline.';
  if (code === 'permission-denied') return 'The room refused access.';
  if (/maximum (allowed )?size|too large/i.test(message)) return 'The room is full. New scores are only on this device.';
  if (code === 'resource-exhausted') return 'The sync service is over its limit for now.';
  return message;
}

// ─── Sync ─────────────────────────────────────────────────────────────────────
//
// Local changes are found by comparing with the last copy both sides agreed on
// (the base), so nothing is missed if the app was closed or another tab wrote.

const PUSH_DELAY_MS = 500;
const RETRY_MIN_MS = 5_000;
const RETRY_MAX_MS = 5 * 60_000;

let _config: FirebaseRoomConfig | null = null;
let _unsubscribe: (() => void) | null = null;
let _running: Promise<void> | null = null;
let _again = false;
let _timer: ReturnType<typeof setTimeout> | undefined;
let _retryDelay = RETRY_MIN_MS;
let _lastToken = '';
let _choice: { conflicts: string; prefer: Side } | null = null;

const conflictSet = (conflicts: Conflict[]): string => conflicts.map(c => c.key).sort().join('\n');

export function isFirebaseSyncActive(): boolean {
  return _config !== null;
}

/** Start syncing with the room saved on this device, if there is one. */
export function startRoomSync(): void {
  stopRoomSync();
  _config = getRoomConfig();
  if (!_config) return;
  setStatus({ state: 'connecting' });
  window.addEventListener('scorekeeper:datachanged', onLocalChange);
  window.addEventListener('online', syncSoon);
  window.addEventListener('pagehide', syncSoon);
  document.addEventListener('visibilitychange', syncSoon); // both ways: catch up, or send before sleeping
  void sync();
}

export function stopRoomSync(): void {
  window.removeEventListener('scorekeeper:datachanged', onLocalChange);
  window.removeEventListener('online', syncSoon);
  window.removeEventListener('pagehide', syncSoon);
  document.removeEventListener('visibilitychange', syncSoon);
  clearTimeout(_timer);
  _unsubscribe?.();
  _unsubscribe = null;
  _config = null;
  _choice = null;
  _lastToken = '';
  _retryDelay = RETRY_MIN_MS;
  setStatus({ state: 'off' });
}

function schedule(ms: number): void {
  clearTimeout(_timer);
  _timer = setTimeout(() => void sync(), ms);
}

function onLocalChange(): void {
  if (_status.state === 'synced') setStatus({ state: 'pending' });
  schedule(PUSH_DELAY_MS);
}

function syncSoon(): void {
  void sync();
}

/** Bring this device and the room together. Calls made while it runs cause one more pass. */
function sync(): Promise<void> {
  if (_running) {
    _again = true;
    return _running;
  }
  clearTimeout(_timer);
  _running = (async () => {
    do {
      _again = false;
      const config = _config;
      if (!config) return;
      try {
        await syncOnce(config);
        _retryDelay = RETRY_MIN_MS;
      } catch (err) {
        if (config !== _config) return;
        console.warn('[sync]', err);
        setStatus({ state: 'unsynced', reason: describeError(err) });
        schedule(_retryDelay);
        _retryDelay = Math.min(_retryDelay * 2, RETRY_MAX_MS);
      }
    } while (_again);
  })().finally(() => { _running = null; });
  return _running;
}

/** One tab at a time, where the browser can arrange that. A tab that was put to
 *  sleep may never let go, and the revision check still protects the room, so
 *  don't wait forever. */
async function withLock<T>(fn: () => Promise<T>): Promise<T> {
  if (!navigator.locks) return fn();
  const giveUp = new AbortController();
  const timer = setTimeout(() => giveUp.abort(), 10_000);
  let started = false;
  try {
    return await navigator.locks.request(scopedName('scorekeeper-sync'), { signal: giveUp.signal }, () => {
      started = true;
      clearTimeout(timer);
      return fn();
    });
  } catch (err) {
    if (started) throw err;
    return fn();
  } finally {
    clearTimeout(timer);
  }
}

async function syncOnce(config: FirebaseRoomConfig): Promise<void> {
  const client = await getClient(config);
  if (config !== _config) return;
  if (!_unsubscribe) {
    const { fs, db } = client;
    _unsubscribe = fs.onSnapshot(fs.doc(db, 'rooms', config.roomId), snapshot => {
      if (snapshot.metadata.hasPendingWrites) return;
      if (!snapshot.exists() || tokenOf(snapshot.data() as RawRoom) !== _lastToken) void sync();
    }, err => {
      // The listener is dead after an error. The retry starts a new one.
      _unsubscribe = null;
      setStatus({ state: 'unsynced', reason: describeError(err) });
      schedule(_retryDelay);
    });
  }
  await withLock(() => exchange(client, config));
}

async function exchange(client: Client, config: FirebaseRoomConfig): Promise<void> {
  const { roomId } = config;
  let room = await readRoom(client, roomId);
  for (let attempt = 0; attempt < 5; attempt++) {
    if (config !== _config) return;
    if (!room) { setStatus({ state: 'missing' }); return; }

    const merged = await pull(config, room);
    if (!merged) return; // waiting for a choice
    _lastToken = room.token;
    if (sameRecords(merged, room.data)) return finish(config);

    setStatus({ state: 'pending' });
    const result = await writeRoom(client, roomId, merged, room.token);
    if (result.ok) {
      await saveBase({ roomId, token: result.token, data: merged });
      _lastToken = result.token;
      return finish(config);
    }
    room = result.current;
  }
  throw new Error('The room keeps changing. Trying again soon.');
}

function finish(config: FirebaseRoomConfig): void {
  if (config !== _config) return;
  config.lastSync = Date.now();
  saveRoomConfig(config);
  setStatus({ state: 'synced' });
}

/** Merge the room into this device. Returns the result, or null when a person has to choose. */
async function pull(config: FirebaseRoomConfig, room: RoomDoc): Promise<Records | null> {
  const saved = await loadBase(config.roomId);
  let merge!: MergeResult;
  let before!: Records;
  let changed = false;
  let undecided = false;

  const reason = _choice ? 'Before two versions were combined' : !saved ? 'Before the first sync after an update' : null;
  if (reason) await saveBackup(reason, await exportAll());

  await rewriteAll(local => {
    before = local;
    const base = saved?.data ?? guessBase(local, room.data, config.lastSync ?? 0);
    merge = mergeData(base, local, room.data);
    if (merge.conflicts.length > 0) {
      if (_choice?.conflicts !== conflictSet(merge.conflicts)) { undecided = true; return null; }
      merge = mergeData(base, local, room.data, _choice.prefer);
    }
    changed = !sameRecords(local, merge.data);
    return merge.data;
  });

  if (undecided) {
    setStatus({ state: 'conflict', conflicts: merge.conflicts });
    return null;
  }

  _choice = null;
  // Old versions of the app can drop scores from the room without meaning to
  if (room.rev === null && removesScores(before, merge.data)) {
    await saveBackup('Before scores were removed by a device with an old app version', toAppData(before));
  }

  await saveBase({ roomId: config.roomId, token: room.token, data: room.data });
  if (changed) {
    window.dispatchEvent(new CustomEvent<RemoteUpdate>(REMOTE_UPDATED, { detail: { movedMatches: merge.movedMatches } }));
  }
  return merge.data;
}

export interface RemoteUpdate { movedMatches: Map<number, number> }

function removesScores(before: Records, after: Records): boolean {
  return changes(before, after).scoreEntries.remove.length > 0;
}

/** Answer the conflict that getSyncStatus() reports. */
export async function resolveConflicts(prefer: Side): Promise<void> {
  if (_status.state !== 'conflict') return;
  _choice = { conflicts: conflictSet(_status.conflicts), prefer };
  await sync();
}

/** Sync right away and say how it went. */
export async function syncNow(): Promise<{ ok: boolean; message: string }> {
  if (!_config) return { ok: false, message: 'Not connected to a room' };
  await sync();
  return _status.state === 'synced'
    ? { ok: true, message: 'In sync with the room' }
    : { ok: false, message: `Not synced. ${notSyncedReason() ?? 'Still trying.'}` };
}

// ─── Joining and leaving ──────────────────────────────────────────────────────

/** Look at a room without changing anything here or there. */
export async function peekRoom(roomId: string): Promise<Records | null> {
  return (await readRoom(await getClient({ roomId }), roomId))?.data ?? null;
}

/** `replace`: take the room's data. `merge`: combine both. `create`: start a new
 *  room with `localData`. Nothing changes unless this resolves without conflicts. */
export async function joinRoom(
  roomId: string,
  how: { mode: 'replace' } | { mode: 'merge'; localData: Records; prefer?: Side } | { mode: 'create'; localData: Records },
): Promise<{ conflicts: Conflict[] }> {
  const client = await getClient({ roomId });
  if (how.mode === 'create' && !isLongRoomId(roomId)) throw new Error('New rooms need a long ID.');
  const room = await readRoom(client, roomId);
  let data: Records;
  let token: string;
  let agreed: Records;

  if (how.mode === 'create') {
    if (room) throw new Error('That room exists by now. Try again to join it.');
    const result = await writeRoom(client, roomId, how.localData, null);
    if (!result.ok) throw new Error('That room exists by now. Try again to join it.');
    data = agreed = how.localData;
    token = result.token;
  } else {
    if (!room) throw new Error('That room no longer exists.');
    agreed = room.data;
    token = room.token;
    data = room.data;
    if (how.mode === 'merge') {
      const merge = mergeData(null, how.localData, room.data, how.prefer);
      if (merge.conflicts.length > 0) return { conflicts: merge.conflicts };
      data = merge.data;
    }
  }

  // Leave the old room first: if this is interrupted, the device is
  // disconnected rather than mixing one room's data into the other.
  leaveRoom();
  let before!: Records;
  await rewriteAll(local => { before = local; return data; });
  if (!sameRecords(before, data)) await saveBackup(`Before joining room ${roomId}`, toAppData(before));
  await saveBase({ roomId, token, data: agreed });
  saveRoomConfig({ roomId, lastSync: Date.now() });
  startRoomSync();
  return { conflicts: [] };
}

/** Stop syncing. The data stays on this device. */
export function leaveRoom(): void {
  stopRoomSync();
  clearRoomConfig();
}
