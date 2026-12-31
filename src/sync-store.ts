// What room sync remembers on this device, plus local backups. Kept in its own
// database so the main one never needs a version upgrade for it: an older
// version of the app can still open the main database.
import Dexie, { type Table } from 'dexie';
import { scopedName } from './storage';
import { emptyRecords, type Records } from './merge';
import type { AppData } from './types';

/** The last copy of the data that this device and the room agreed on. */
export interface SyncBase {
  roomId: string;
  token: string; // identifies the room's revision, see firebase-sync.ts
  data: Records;
}

export interface Backup {
  id?: number;
  createdAt: number;
  reason: string;
  data: AppData;
}

class SyncDB extends Dexie {
  state!: Table<SyncBase & { key: 'base' }, string>;
  backups!: Table<Backup, number>;

  constructor() {
    super(scopedName('ScorekeeperSync'));
    this.version(1).stores({ state: 'key', backups: '++id' });
  }
}

const syncDb = new SyncDB();
const MAX_BACKUPS = 10;

export async function loadBase(roomId: string): Promise<SyncBase | null> {
  const base = await syncDb.state.get('base');
  return base?.roomId === roomId ? base : null;
}

export async function saveBase(base: SyncBase): Promise<void> {
  await syncDb.state.put({ key: 'base', ...base });
}

export async function clearBase(): Promise<void> {
  await syncDb.state.delete('base');
}

/** Keep a copy of `data` before something replaces it. Does nothing for empty data. */
export async function saveBackup(reason: string, data: AppData): Promise<void> {
  if (Object.keys(emptyRecords()).every(t => data[t as keyof Records].length === 0)) return;
  await syncDb.transaction('rw', syncDb.backups, async () => {
    await syncDb.backups.add({ createdAt: Date.now(), reason, data });
    const ids = await syncDb.backups.orderBy('id').primaryKeys();
    await syncDb.backups.bulkDelete(ids.slice(0, -MAX_BACKUPS));
  });
}

export async function listBackups(): Promise<Backup[]> {
  return syncDb.backups.orderBy('id').reverse().toArray();
}

export async function getBackup(id: number): Promise<Backup | undefined> {
  return syncDb.backups.get(id);
}
