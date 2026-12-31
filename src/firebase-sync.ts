import type { FirebaseRoomConfig, AppData } from './types';
import { exportAll, rewriteAll } from './db';
import {
  canonical, emptyRecords, guessBase, mergeData, sameRecords,
  type Conflict, type MergeResult, type Records, type Side,
} from './merge';
import { changedRecords, joinRecords, splitRecords, type RoomRecord } from './room-records';
import { IS_PREVIEW, scopedName, storage } from './storage';
import { loadBase, saveBackup, saveBase, type SyncBase } from './sync-store';
import { InvalidDataError, validateAppData } from './validate';

const ROOM_CONFIG_KEY = 'scorekeeper_firebase_room';

// Hardcoded — Firebase API keys are public identifiers, not secrets.
// Security is enforced by Firestore Rules (auth required).
const DEFAULT_FIREBASE_CONFIG = {
  apiKey: 'AIzaSyBbZi_h_jLEi3ioJ1IBpGq2x4Uk7XN1mKA',
  projectId: 'scorekeeper-c9b39',
  appId: '1:762963882089:web:68bafeb234d5d05f5d32f8',
};

// ─── Room on this device ──────────────────────────────────────────────────────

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

// ─── Room contents ────────────────────────────────────────────────────────────
//
//   rooms2/{roomId}                 { rev, updatedAt }
//   rooms2/{roomId}/records/{name}  { rev, kind, data, scores } or { rev, kind, deleted }
//
// Every save is one transaction: it writes the records that changed and raises
// `rev` by one, there and in those records. So a device can fetch exactly what
// changed since the revision it knows, and notices when another one was faster.
//
// Until 2027 a room was a single document, rooms/{roomId}. It is copied over the
// first time a device opens it, and marked `moved` so that nobody changes it since.

interface Room { rev: number; data: Records }
interface RoomDoc { rev: number }
type StoredRecord = RoomRecord & { rev: number; deleted?: true };
interface OldRoom { appData: unknown; moved?: true }

/** Revisions this device knows from the old format don't count. */
const knownRev = (base: SyncBase | null): number => (base && /^\d+$/.test(base.token) ? Number(base.token) : 0);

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

/** Read a room, or null if there is none. With what this device already has of
 *  it, only the newer records are fetched. */
async function readRoom(client: Client, roomId: string, base: SyncBase | null = null): Promise<Room | null> {
  const { fs, db } = client;
  // The FromServer versions: offline the others can answer from memory, which looks like being in sync
  const snapshot = await fs.getDocFromServer(fs.doc(db, 'rooms2', roomId));
  if (!snapshot.exists()) return null;
  const { rev } = snapshot.data() as RoomDoc;
  const since = knownRev(base) <= rev ? knownRev(base) : 0;
  const records = splitRecords(since ? base!.data : emptyRecords());
  let latest = rev;
  const changed = await fs.getDocsFromServer(fs.query(fs.collection(db, 'rooms2', roomId, 'records'), fs.where('rev', '>', since)));
  changed.forEach(d => {
    const { rev: recordRev, kind, data, scores, deleted } = d.data() as StoredRecord;
    latest = Math.max(latest, recordRev); // saved since the first read
    if (deleted) records.delete(d.id);
    else records.set(d.id, { kind, data, scores });
  });
  return { rev: latest, data: joinRecords(records) };
}

async function readOldRoom({ fs, db }: Client, roomId: string): Promise<Records | null> {
  const snapshot = await fs.getDocFromServer(fs.doc(db, 'rooms', roomId));
  return snapshot.exists() ? oldRecords(snapshot.data() as OldRoom) : null;
}

function toAppData(data: Records): AppData {
  return { ...data, exportedAt: Date.now(), version: '1.0.0' };
}

function oldRecords(raw: OldRoom): Records {
  const { players, games, gameNights, matches, scoreEntries } = validateAppData(raw.appData);
  return { players, games, gameNights, matches, scoreEntries };
}

/** Read a room, and move it to the current format first if that is still to do. */
async function openRoom(client: Client, roomId: string, base: SyncBase | null = null): Promise<Room | null> {
  const room = await readRoom(client, roomId, base);
  if (room) return room;
  const { fs, db } = client;
  await fs.runTransaction(db, async tx => {
    const oldRef = fs.doc(db, 'rooms', roomId);
    const [current, old] = [await tx.get(fs.doc(db, 'rooms2', roomId)), await tx.get(oldRef)];
    if (current.exists() || !old.exists()) return;
    putRecords(client, tx, roomId, changedRecords(emptyRecords(), oldRecords(old.data() as OldRoom)), 1);
    tx.update(oldRef, { moved: true });
  });
  return readRoom(client, roomId);
}

function putRecords(
  { fs, db }: Client, tx: import('firebase/firestore').Transaction, roomId: string,
  records: Map<string, RoomRecord | null>, rev: number,
): void {
  tx.set(fs.doc(db, 'rooms2', roomId), { rev, updatedAt: Date.now() });
  for (const [name, record] of records) {
    const stored = record ?? { kind: name.split('-')[0], deleted: true };
    // Firestore rejects `undefined`; a JSON round trip strips it
    tx.set(fs.doc(db, 'rooms2', roomId, 'records', name), { ...JSON.parse(JSON.stringify(stored)) as object, rev });
  }
}

/** Save what changed since `from`, or do nothing and return null if the room is
 *  no longer at that revision. Revision 0 creates it. */
async function writeRoom(client: Client, roomId: string, from: Room, to: Records): Promise<number | null> {
  const { fs, db } = client;
  joinRecords(splitRecords(to)); // never send something other devices would refuse
  return fs.runTransaction(db, async tx => {
    const snapshot = await tx.get(fs.doc(db, 'rooms2', roomId));
    if ((snapshot.exists() ? (snapshot.data() as RoomDoc).rev : 0) !== from.rev) return null;
    putRecords(client, tx, roomId, changedRecords(from.data, to), from.rev + 1);
    return from.rev + 1;
  });
}

function describeError(err: unknown): string {
  if (err instanceof InvalidDataError) return `The data could not be synced. ${err.message}`;
  const code = String((err as { code?: unknown })?.code ?? '').replace(/^.*\//, '');
  const message = err instanceof Error ? err.message : String(err);
  if (!navigator.onLine || code === 'unavailable' || code === 'network-request-failed') return 'This device is offline.';
  if (code === 'permission-denied') return 'The room refused access. If this affects every device, the database rules need an update.';
  if (/maximum (allowed )?size|too large/i.test(message)) return 'A match is too big to sync. Its new scores are only on this device.';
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
let _lastRev = -1;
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
  _lastRev = -1;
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
    _unsubscribe = fs.onSnapshot(fs.doc(db, 'rooms2', config.roomId), snapshot => {
      if (snapshot.metadata.hasPendingWrites) return;
      if (!snapshot.exists() || (snapshot.data() as RoomDoc).rev !== _lastRev) void sync();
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
  for (let attempt = 0; attempt < 5; attempt++) {
    const base = await loadBase(roomId);
    const room = await openRoom(client, roomId, base);
    if (config !== _config) return;
    if (!room) { setStatus({ state: 'missing' }); return; }

    const merged = await pull(config, room, base);
    if (!merged) return; // waiting for a choice
    _lastRev = room.rev;
    if (sameRecords(merged, room.data)) return finish(config);

    setStatus({ state: 'pending' });
    const rev = await writeRoom(client, roomId, room, merged);
    if (rev !== null) {
      await saveBase({ roomId, token: String(rev), data: merged });
      _lastRev = rev;
      return finish(config);
    }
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
async function pull(config: FirebaseRoomConfig, room: Room, saved: SyncBase | null): Promise<Records | null> {
  let merge!: MergeResult;
  let changed = false;
  let undecided = false;

  const reason = _choice ? 'Before two versions were combined' : !knownRev(saved) ? 'Before the first sync after an update' : null;
  if (reason) await saveBackup(reason, await exportAll());

  await rewriteAll(local => {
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
  await saveBase({ roomId: config.roomId, token: String(room.rev), data: room.data });
  if (changed || merge.restored.length > 0) {
    window.dispatchEvent(new CustomEvent<RemoteUpdate>(REMOTE_UPDATED, { detail: { movedMatches: merge.movedMatches, restored: merge.restored } }));
  }
  return merge.data;
}

export interface RemoteUpdate {
  movedMatches: Map<number, number>;
  /** Matches that were deleted on one device but kept, because another one changed them. */
  restored: string[];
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
  const client = await getClient({ roomId });
  return (await readRoom(client, roomId))?.data ?? readOldRoom(client, roomId);
}

/** `replace`: take the room's data. `merge`: combine both. `create`: start a new
 *  room with `localData`. Nothing changes unless this resolves without conflicts. */
export async function joinRoom(
  roomId: string,
  how: { mode: 'replace' } | { mode: 'merge'; localData: Records; prefer?: Side } | { mode: 'create'; localData: Records },
): Promise<{ conflicts: Conflict[] }> {
  const client = await getClient({ roomId });
  if (how.mode === 'create' && !isLongRoomId(roomId)) throw new Error('New rooms need a long ID.');
  const room = await openRoom(client, roomId);
  let data: Records;
  let agreed: Room;

  if (how.mode === 'create') {
    if (room) throw new Error('That room exists by now. Try again to join it.');
    const rev = await writeRoom(client, roomId, { rev: 0, data: emptyRecords() }, how.localData);
    if (rev === null) throw new Error('That room exists by now. Try again to join it.');
    data = how.localData;
    agreed = { rev, data };
  } else {
    if (!room) throw new Error('That room no longer exists.');
    agreed = room;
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
  await saveBase({ roomId, token: String(agreed.rev), data: agreed.data });
  saveRoomConfig({ roomId, lastSync: Date.now() });
  startRoomSync();
  return { conflicts: [] };
}

/** Stop syncing. The data stays on this device. */
export function leaveRoom(): void {
  stopRoomSync();
  clearRoomConfig();
}
