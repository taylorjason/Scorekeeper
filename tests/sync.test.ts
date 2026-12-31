import { beforeEach, describe, expect, it, vi } from 'vitest';
import Dexie from 'dexie';
import { IDBFactory } from 'fake-indexeddb';
import { appData, match, records, rounds } from './fixtures';
import { FakeFirestore } from './fake-firestore';
import type { AppData } from '../src/types';

/** Generous, because several test files run at once and saving waits a moment. */
const eventually = <T>(check: () => T | Promise<T>): Promise<T> => vi.waitFor(check, { timeout: 4000 });

const ROOM = 'rooms/test-room';
let server: FakeFirestore;

/** Write to the room the way another device running an older version does. */
function oldDeviceWrites(data: AppData): void {
  server.put(ROOM, { appData: data, updatedAt: Date.now() + server.writes, updatedByDevice: 'old-device' });
}

type RoomFile = { appData: AppData; rev?: number };
const room = () => server.docs.get(ROOM) as RoomFile;
const roomScores = () => room().appData.scoreEntries.map(e => e.value);
const newScore = { matchId: 1, playerId: 1, roundNumber: 3, value: 42, createdAt: Date.now() };

/** A device with its own database and its own copy of the app. */
async function device(browser = new IDBFactory()) {
  vi.resetModules();
  Dexie.dependencies.indexedDB = browser;
  const sync = await import('../src/firebase-sync');
  const db = await import('../src/db');
  const store = await import('../src/sync-store');
  const { editScore } = await import('../src/match-actions');
  return {
    ...sync, ...db, ...store, editScore, browser,
    scores: async (matchId = 1) => (await db.getScoreEntriesForMatch(matchId)).map(e => e.value),
    /** Launch the app with this room already set up. */
    launch: async (state: string = 'synced') => {
      if (!sync.getRoomConfig()) sync.saveRoomConfig({ roomId: 'test-room', lastSync: 1 });
      sync.startRoomSync();
      await eventually(() => expect(sync.getSyncStatus().state).toBe(state));
    },
  };
}

beforeEach(() => {
  server = new FakeFirestore();
  server.install();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

describe('room sync', () => {
  it('loads the room and follows changes made by an old version of the app', async () => {
    oldDeviceWrites(appData());
    const a = await device();
    await a.launch();
    expect(await a.getPlayers()).toHaveLength(2);

    const next = appData();
    next.players.push({ ...next.players[0], id: 3, displayName: 'Cat' });
    oldDeviceWrites(next);
    await eventually(async () => expect(await a.getPlayers()).toHaveLength(3));
  });

  it('sends a local change, in a form old versions can still read', async () => {
    oldDeviceWrites(appData());
    const a = await device();
    await a.launch();
    await a.addScoreEntry(newScore);
    await eventually(() => expect(roomScores()).toContain(42));
    expect(Object.keys(room())).toEqual(expect.arrayContaining(['appData', 'updatedAt', 'updatedByDevice']));
    expect(Object.keys(room().appData).sort()).toEqual(
      ['exportedAt', 'gameNights', 'games', 'matches', 'players', 'scoreEntries', 'version']);
  });

  it('syncs an edited score', async () => {
    oldDeviceWrites(appData());
    const a = await device();
    await a.launch();
    await a.editScore(1, 77);
    await eventually(() => expect(roomScores()).toContain(77));
  });

  it('keeps scores saved while offline, also after a restart', async () => {
    oldDeviceWrites(appData());
    const before = await device();
    await before.launch();
    before.stopRoomSync();

    server.setOnline(false);
    const offline = await device(before.browser);
    await offline.launch('unsynced');
    expect(offline.notSyncedReason()).toMatch(/offline/);
    await offline.addScoreEntry(newScore);
    offline.stopRoomSync();

    server.setOnline(true);
    const next = appData();
    next.gameNights[0].notes = 'edited elsewhere';
    oldDeviceWrites(next);
    const after = await device(before.browser);
    await after.launch();
    expect(await after.scores()).toContain(42);
    expect(roomScores()).toContain(42);
    expect(room().appData.gameNights[0].notes).toBe('edited elsewhere');
  });

  it('connects by itself once the network is back', async () => {
    oldDeviceWrites(appData());
    server.setOnline(false);
    const a = await device();
    await a.launch('unsynced');
    server.setOnline(true);
    window.dispatchEvent(new Event('online'));
    await eventually(() => expect(a.getSyncStatus().state).toBe('synced'));
    expect(await a.getPlayers()).toHaveLength(2);
  });

  it('keeps a score saved just before another device\'s update arrives', async () => {
    oldDeviceWrites(appData());
    const a = await device();
    await a.launch();
    await a.addScoreEntry(newScore);
    const next = appData();
    next.gameNights[0].notes = 'edited elsewhere';
    oldDeviceWrites(next);
    await eventually(() => expect(roomScores()).toContain(42));
    expect(room().appData.gameNights[0].notes).toBe('edited elsewhere');
    expect(await a.scores()).toContain(42);
  });

  it('merges a change that lands between reading and writing the room', async () => {
    oldDeviceWrites(appData());
    const a = await device();
    await a.launch();
    server.duringTransaction = () => {
      const next = appData();
      next.gameNights[0].notes = 'at the same moment';
      oldDeviceWrites(next);
    };
    await a.addScoreEntry(newScore);
    await eventually(() => expect(roomScores()).toContain(42));
    expect(room().appData.gameNights[0].notes).toBe('at the same moment');
  });

  it('keeps scores and says so when the room is full', async () => {
    const big = appData({ scoreEntries: rounds(1, [1, 2], Array.from({ length: 4700 }, () => [1, 2])) });
    oldDeviceWrites(big);
    const a = await device();
    await a.launch();
    await a.importAll({ ...big, scoreEntries: rounds(1, [1, 2], Array.from({ length: 6500 }, () => [1, 2])) });
    await eventually(() => expect(a.getSyncStatus().state).toBe('unsynced'));
    expect(a.notSyncedReason()).toMatch(/room is full/);
    a.stopRoomSync();
    const later = await device(a.browser);
    await later.launch('unsynced');
    expect(await later.db.scoreEntries.count()).toBe(13_000);
  }, 20_000);

  it('keeps unsynced rounds on the first launch after updating the app', async () => {
    const lastSync = Date.now() - 60_000;
    const a = await device(); // no base copy yet, like after an update
    await a.importAll(appData({ scoreEntries: [...appData().scoreEntries, { ...newScore, id: 5 }] }));
    const next = appData();
    next.scoreEntries.push({ ...newScore, id: 5, playerId: 2, roundNumber: 4, value: 24, createdAt: 5 });
    oldDeviceWrites(next);
    a.saveRoomConfig({ roomId: 'test-room', lastSync });
    await a.launch();
    expect((await a.scores()).sort()).toEqual([10, 24, 3, 42, 5, 8].sort());
    expect((await a.listBackups())[0].reason).toMatch(/after an update/);
  });

  it('two devices that were both offline keep both sets of scores', async () => {
    oldDeviceWrites(appData({ matches: [match(1), match(2)] }));
    const a = await device();
    await a.launch();
    const b = await device();
    await b.launch();
    server.setOnline(false);
    await a.addScoreEntry(newScore);
    await b.addScoreEntry({ ...newScore, matchId: 2, value: 43 });
    server.setOnline(true);
    await Promise.all([a.syncNow(), b.syncNow()]);
    await eventually(async () => {
      expect(await a.scores(2)).toEqual([43]);
      expect(await b.scores(1)).toContain(42);
    });
    expect(records(await a.exportAll())).toEqual(records(await b.exportAll()));
  });

  it('asks when both devices changed the same score and changes nothing until then', async () => {
    oldDeviceWrites(appData());
    const a = await device();
    await a.launch();
    server.setOnline(false);
    await a.editScore(1, 77);
    server.setOnline(true);
    const next = appData();
    next.scoreEntries[0].value = 66;
    oldDeviceWrites(next);
    await eventually(() => expect(a.getSyncStatus().state).toBe('conflict'));
    expect(await a.scores()).toContain(77);
    expect(roomScores()).toContain(66);

    await a.resolveConflicts('local');
    expect(a.getSyncStatus().state).toBe('synced');
    expect(roomScores()).toContain(77);
    expect((await a.listBackups())[0].reason).toMatch(/combined/);
  });

  it('refuses a room with broken data and leaves this device alone', async () => {
    oldDeviceWrites(appData());
    const a = await device();
    await a.launch();
    server.put(ROOM, { appData: { players: [] }, updatedAt: 1, updatedByDevice: 'x' });
    await eventually(() => expect(a.getSyncStatus().state).toBe('unsynced'));
    expect(await a.getPlayers()).toHaveLength(2);
  });

  it('does not create a room that has disappeared', async () => {
    const a = await device();
    await a.importAll(appData());
    await a.launch('missing');
    expect(server.writes).toBe(0);
  });

  it('carries a round comment to another device', async () => {
    oldDeviceWrites(appData());
    const a = await device();
    await a.launch();
    const b = await device();
    await b.launch();
    await a.setRoundComment(1, { key: 'k', text: 'Ouch.', createdAt: 5 });
    await eventually(async () => expect((await b.getMatch(1))?.roundComment?.text).toBe('Ouch.'));
  });
});

describe('joining a room', () => {
  const choose = async (id: string, seen: string[] = []) => {
    const btn = await eventually(() => {
      const found = document.querySelector<HTMLElement>(`[data-choice="${id}"]`);
      expect(found).not.toBeNull();
      return found!;
    });
    seen.push(document.querySelector('.modal')!.textContent!);
    btn.click();
  };

  async function deviceWithOwnData() {
    const a = await device();
    const { askToJoinRoom } = await import('../src/room-join');
    await a.importAll(appData({ players: [{ ...appData().players[0], displayName: 'Zoe', createdAt: 7 }], games: [], gameNights: [], matches: [], scoreEntries: [] }));
    return { ...a, askToJoinRoom };
  }

  it('changes nothing when cancelled, and keeps the previous room', async () => {
    oldDeviceWrites(appData());
    const a = await deviceWithOwnData();
    a.saveRoomConfig({ roomId: 'old-room', lastSync: 1 });
    for (const id of ['test-room', 'new-room']) {
      const writes = server.writes;
      const joining = a.askToJoinRoom(id);
      await choose('cancel');
      expect(await joining).toBe(false);
      expect(server.writes).toBe(writes);
      expect((await a.getPlayers()).map(p => p.displayName)).toEqual(['Zoe']);
      expect(a.getRoomConfig()?.roomId).toBe('old-room');
    }
  });

  it('replaces the local data after a backup', async () => {
    oldDeviceWrites(appData());
    const a = await deviceWithOwnData();
    const joining = a.askToJoinRoom('test-room');
    await choose('replace');
    expect(await joining).toBe(true);
    expect(await a.getPlayers()).toHaveLength(2);
    expect((await a.listBackups())[0].data.players[0].displayName).toBe('Zoe');
    a.stopRoomSync();
  });

  it('combines both', async () => {
    oldDeviceWrites(appData());
    const a = await deviceWithOwnData();
    const joining = a.askToJoinRoom('test-room');
    await choose('merge');
    expect(await joining).toBe(true);
    await eventually(() => expect(room().appData.players.map(p => p.displayName)).toEqual(['Ann', 'Ben', 'Zoe']));
    expect(await a.getPlayers()).toHaveLength(3);
    a.stopRoomSync();
  });

  it('creates a missing room only after asking, without demo data', async () => {
    const a = await device();
    const { askToJoinRoom } = await import('../src/room-join');
    const { seedDemoData } = await import('../src/demo');
    await seedDemoData(false);
    await a.createPlayer({ displayName: 'Zoe', color: '#3b82f6', active: true, createdAt: 7 });
    const seen: string[] = [];
    const joining = askToJoinRoom('test-room');
    await choose('create', seen);
    expect(await joining).toBe(true);
    expect(seen[0]).toContain('1 player');
    const { roomId } = a.getRoomConfig()!; // 'test-room' is too short for a new room
    expect(roomId).toMatch(/^[a-z2-9]{26}$/);
    expect([...server.docs.keys()]).toEqual([`rooms/${roomId}`]);
    const created = server.docs.get(`rooms/${roomId}`) as RoomFile;
    expect(created.appData.players.map(p => p.displayName)).toEqual(['Zoe']);
    expect(created.appData.gameNights).toEqual([]);
    a.stopRoomSync();
  });

  it('moves a short room to a new one and leaves the old one alone', async () => {
    oldDeviceWrites(appData());
    const a = await device();
    await a.launch();
    const { askToMoveRoom } = await import('../src/room-join');
    const before = JSON.stringify(room());
    const moving = askToMoveRoom();
    await choose('move');
    expect(await moving).toBe(true);
    const { roomId } = a.getRoomConfig()!;
    expect(a.isLongRoomId(roomId)).toBe(true);
    const moved = server.docs.get(`rooms/${roomId}`) as RoomFile;
    expect(records(moved.appData)).toEqual(records(appData()));
    expect(JSON.stringify(room())).toBe(before);
    a.stopRoomSync();
  });

  it('refuses an ID that is not a document name', async () => {
    const a = await device();
    const { askToJoinRoom } = await import('../src/room-join');
    for (const id of ['', '..', 'a/b', '__x__']) expect(await askToJoinRoom(id)).toBe(false);
    expect(a.getRoomConfig()).toBeNull();
  });
});
