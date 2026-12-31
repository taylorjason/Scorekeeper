import { beforeEach, describe, expect, it, vi } from 'vitest';
import Dexie from 'dexie';
import { IDBFactory } from 'fake-indexeddb';
import { appData, match, records, rounds } from './fixtures';
import { FakeFirestore } from './fake-firestore';
import { emptyRecords, type Records } from '../src/merge';
import { changedRecords, joinRecords, type RoomRecord, type RoomRecords } from '../src/room-records';
import type { AppData } from '../src/types';

/** Generous, because several test files run at once and saving waits a moment. */
const eventually = <T>(check: () => T | Promise<T>): Promise<T> => vi.waitFor(check, { timeout: 4000 });

let server: FakeFirestore;

type Stored = RoomRecord & { rev: number; deleted?: true };
const stored = (id = 'test-room') => server.list(`rooms2/${id}/records`) as unknown as [string, Stored][];
const revision = (id = 'test-room') => (server.docs.get(`rooms2/${id}`)?.['rev'] ?? 0) as number;
/** What the room holds. */
const room = (id = 'test-room'): Records => joinRecords(new Map(stored(id).filter(([, d]) => !d.deleted)) as RoomRecords);
const roomScores = () => room().scoreEntries.map(e => e.value);

/** Change the room to `data` the way another device does. */
function otherDeviceWrites(data: AppData, id = 'test-room'): void {
  const rev = revision(id) + 1;
  for (const [name, record] of changedRecords(rev === 1 ? emptyRecords() : room(id), records(data))) {
    server.put(`rooms2/${id}/records/${name}`, { ...(record ?? { kind: name.split('-')[0], deleted: true }), rev });
  }
  server.put(`rooms2/${id}`, { rev, updatedAt: Date.now() });
}

/** A room from before 2027, in one document. */
function oldRoom(data: AppData, extra: object = {}): void {
  server.put('rooms/test-room', { appData: data, updatedAt: 5, updatedByDevice: 'old-device', ...extra });
}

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
  it('loads the room and follows changes made elsewhere', async () => {
    otherDeviceWrites(appData());
    const a = await device();
    await a.launch();
    expect(await a.getPlayers()).toHaveLength(2);

    const next = appData();
    next.players.push({ ...next.players[0], id: 3, displayName: 'Cat' });
    otherDeviceWrites(next);
    await eventually(async () => expect(await a.getPlayers()).toHaveLength(3));
  });

  it('writes only the match that changed, and reads only that on the other device', async () => {
    otherDeviceWrites(appData({ matches: [match(1), match(2), match(3)] }));
    const a = await device();
    await a.launch();
    const b = await device();
    await b.launch();
    server.reads = 0;
    const [before, writes] = [new Map(stored()), server.writes];
    await a.addScoreEntry(newScore);
    await eventually(async () => expect(await b.scores()).toContain(42));
    expect(server.writes - writes).toBe(2); // the match and the room's revision
    expect(stored().filter(([name, d]) => d.rev !== before.get(name)!.rev).map(([name]) => name)).toEqual(['matches-1']);
    expect(server.reads).toBeLessThanOrEqual(2);
  });

  it('deletes a match everywhere, also on a device that was away', async () => {
    otherDeviceWrites(appData({ matches: [match(1), match(2)] }));
    const a = await device();
    await a.launch();
    const away = await device();
    await away.launch();
    away.stopRoomSync();
    await a.deleteMatch(1);
    await eventually(() => expect(room().matches.map(m => m.id)).toEqual([2]));
    const back = await device(away.browser);
    await back.launch();
    expect((await back.exportAll()).matches.map(m => m.id)).toEqual([2]);
    expect(await back.scores()).toEqual([]);
    expect(room().matches).toHaveLength(1);
  });

  it('brings a deleted match back when another device scored it meanwhile', async () => {
    otherDeviceWrites(appData());
    const a = await device();
    await a.launch();
    const b = await device();
    await b.launch();
    server.setOnline(false);
    await a.deleteMatch(1);
    await b.addScoreEntry(newScore);
    server.setOnline(true);
    const kept: string[][] = [];
    window.addEventListener(a.REMOTE_UPDATED, e => { kept.push((e as CustomEvent<{ restored: string[] }>).detail.restored); });
    await a.syncNow();
    await b.syncNow();
    await a.syncNow();
    expect(kept.flat()).toContain('Dice, Friday');
    expect((await a.scores()).sort()).toEqual([10, 3, 42, 5, 8]);
    expect(records(await a.exportAll())).toEqual(records(await b.exportAll()));
  });

  it('syncs an edited score', async () => {
    otherDeviceWrites(appData());
    const a = await device();
    await a.launch();
    await a.editScore(1, 77);
    await eventually(() => expect(roomScores()).toContain(77));
  });

  it('keeps scores saved while offline, also after a restart', async () => {
    otherDeviceWrites(appData());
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
    otherDeviceWrites(next);
    const after = await device(before.browser);
    await after.launch();
    expect(await after.scores()).toContain(42);
    expect(roomScores()).toContain(42);
    expect(room().gameNights[0].notes).toBe('edited elsewhere');
  });

  it('connects by itself once the network is back', async () => {
    otherDeviceWrites(appData());
    server.setOnline(false);
    const a = await device();
    await a.launch('unsynced');
    server.setOnline(true);
    window.dispatchEvent(new Event('online'));
    await eventually(() => expect(a.getSyncStatus().state).toBe('synced'));
    expect(await a.getPlayers()).toHaveLength(2);
  });

  it('keeps a score saved just before another device\'s update arrives', async () => {
    otherDeviceWrites(appData());
    const a = await device();
    await a.launch();
    await a.addScoreEntry(newScore);
    const next = appData();
    next.gameNights[0].notes = 'edited elsewhere';
    otherDeviceWrites(next);
    await eventually(() => expect(roomScores()).toContain(42));
    expect(room().gameNights[0].notes).toBe('edited elsewhere');
    expect(await a.scores()).toContain(42);
  });

  it('merges a change that lands between reading and writing the room', async () => {
    otherDeviceWrites(appData());
    const a = await device();
    await a.launch();
    server.duringTransaction = () => {
      const next = appData();
      next.gameNights[0].notes = 'at the same moment';
      otherDeviceWrites(next);
    };
    await a.addScoreEntry(newScore);
    await eventually(() => expect(roomScores()).toContain(42));
    expect(room().gameNights[0].notes).toBe('at the same moment');
  });

  it('syncs a room with more than 10,000 scores', async () => {
    const players = [1, 2, 3, 4];
    const ids = Array.from({ length: 60 }, (_, i) => i + 1);
    const data = appData({
      matches: ids.map(id => match(id)),
      scoreEntries: ids.flatMap(id => rounds(id, players, Array.from({ length: 50 }, () => [1, 2, 3, 4]), (id - 1) * 200 + 1)),
    });
    expect(JSON.stringify(data).length).toBeGreaterThan(1_048_576); // more than one document can hold
    const a = await device();
    await a.importAll(data);
    await a.joinRoom('a'.repeat(26), { mode: 'create', localData: records(data) });
    const b = await device();
    await b.joinRoom('a'.repeat(26), { mode: 'replace' });
    expect(await b.db.scoreEntries.count()).toBe(12_000);
    expect(records(await b.exportAll())).toEqual(records(await a.exportAll()));
    a.stopRoomSync();
    b.stopRoomSync();
  }, 20_000);

  it('keeps scores and says so when a match is too big', async () => {
    const big = appData({ scoreEntries: rounds(1, [1, 2], Array.from({ length: 2000 }, () => [1, 2])) });
    otherDeviceWrites(big);
    const a = await device();
    await a.launch();
    await a.importAll({ ...big, scoreEntries: rounds(1, [1, 2], Array.from({ length: 8000 }, () => [1, 2])) });
    await eventually(() => expect(a.getSyncStatus().state).toBe('unsynced'));
    expect(a.notSyncedReason()).toMatch(/too big/);
    a.stopRoomSync();
    const later = await device(a.browser);
    await later.launch('unsynced');
    expect(await later.db.scoreEntries.count()).toBe(16_000);
  }, 20_000);

  it('keeps unsynced rounds on the first launch after updating the app', async () => {
    const lastSync = Date.now() - 60_000;
    const a = await device(); // no base copy yet, like after an update
    await a.importAll(appData({ scoreEntries: [...appData().scoreEntries, { ...newScore, id: 5 }] }));
    const next = appData();
    next.scoreEntries.push({ ...newScore, id: 5, playerId: 2, roundNumber: 4, value: 24, createdAt: 5 });
    otherDeviceWrites(next);
    a.saveRoomConfig({ roomId: 'test-room', lastSync });
    await a.launch();
    expect((await a.scores()).sort()).toEqual([10, 24, 3, 42, 5, 8].sort());
    expect((await a.listBackups())[0].reason).toMatch(/after an update/);
  });

  it('two devices that were both offline keep both sets of scores', async () => {
    otherDeviceWrites(appData({ matches: [match(1), match(2)] }));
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
    otherDeviceWrites(appData());
    const a = await device();
    await a.launch();
    server.setOnline(false);
    await a.editScore(1, 77);
    server.setOnline(true);
    const next = appData();
    next.scoreEntries[0].value = 66;
    otherDeviceWrites(next);
    await eventually(() => expect(a.getSyncStatus().state).toBe('conflict'));
    expect(await a.scores()).toContain(77);
    expect(roomScores()).toContain(66);

    await a.resolveConflicts('local');
    expect(a.getSyncStatus().state).toBe('synced');
    expect(roomScores()).toContain(77);
    expect((await a.listBackups())[0].reason).toMatch(/combined/);
  });

  it('refuses a room with broken data and leaves this device alone', async () => {
    otherDeviceWrites(appData());
    const a = await device();
    await a.launch();
    server.put('rooms2/test-room/records/players-1', { kind: 'players', data: { id: 1 }, rev: 2 });
    server.put('rooms2/test-room', { rev: 2 });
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
    otherDeviceWrites(appData());
    const a = await device();
    await a.launch();
    const b = await device();
    await b.launch();
    await a.setRoundComment(1, { key: 'k', text: 'Ouch.', createdAt: 5 });
    await eventually(async () => expect((await b.getMatch(1))?.roundComment?.text).toBe('Ouch.'));
  });
});

describe('a room in the old format', () => {
  const orphan = { id: 99, matchId: 50, playerId: 1, roundNumber: 1, value: 7, createdAt: 1 }; // its match is gone
  const full = appData({ scoreEntries: [...appData().scoreEntries, orphan] });
  const old = () => server.docs.get('rooms/test-room') as { appData: AppData; moved?: boolean };

  it('is moved with everything in it, and the old copy only gets marked', async () => {
    oldRoom(full);
    const a = await device();
    await a.launch();
    expect(room()).toEqual(records(full));
    expect(records(await a.exportAll())).toEqual(records(full));
    expect(old()).toEqual({ appData: full, updatedAt: 5, updatedByDevice: 'old-device', moved: true });
  });

  it('is joined and moved although a comment and some fields are from older versions', async () => {
    const early = appData({ matches: [match(1, { roundComment: { key: 'k', text: 'Ouch.' } as never }), match(2)] });
    early.gameNights[0].date = '2026-1-2';
    oldRoom(early);
    for (const mode of ['replace', 'merge'] as const) {
      const a = await device();
      await a.db.matches.bulkPut(early.matches); // the same leftovers on the device
      const localData = records(await a.exportAll());
      expect((await a.peekRoom('test-room'))?.scoreEntries).toHaveLength(4);
      expect(await a.joinRoom('test-room', mode === 'merge' ? { mode, localData } : { mode })).toEqual({ conflicts: [] });
      await eventually(() => expect(a.getSyncStatus().state).toBe('synced'));
      expect(await a.scores()).toEqual([10, 5, 3, 8]);
      expect((await a.getMatch(1))?.roundComment?.text).toBe('Ouch.');
      expect(room().matches).toHaveLength(2);
      a.stopRoomSync();
    }
    expect(old().appData).toEqual(early);
  });

  it('is moved once when two devices open it together', async () => {
    oldRoom(full);
    const a = await device();
    const b = await device();
    await Promise.all([a.launch(), b.launch()]);
    expect(revision()).toBe(1);
    expect(room()).toEqual(records(full));
  });

  it('is not moved halfway when the network fails', async () => {
    oldRoom(full);
    server.duringTransaction = () => server.setOnline(false);
    const a = await device();
    await a.launch('unsynced');
    expect([...server.docs.keys()]).toEqual(['rooms/test-room']);
    server.setOnline(true);
    await a.syncNow();
    expect(room()).toEqual(records(full));
  });

  it('gets the scores a device had not sent before the move', async () => {
    const changed = appData();
    changed.gameNights[0].notes = 'edited elsewhere';
    oldRoom(changed, { rev: 4 });
    const a = await device();
    await a.importAll(appData());
    await a.addScoreEntry(newScore);
    await a.saveBase({ roomId: 'test-room', token: '1767|device|3', data: records(appData()) }); // left by the previous version
    await a.launch();
    expect(roomScores()).toContain(42);
    expect(room().gameNights[0].notes).toBe('edited elsewhere');
    expect(old().appData.scoreEntries).toHaveLength(4);
  });

  it('is only looked at before joining', async () => {
    oldRoom(full);
    const a = await device();
    const writes = server.writes;
    expect(await a.peekRoom('test-room')).toEqual(records(full));
    expect(server.writes).toBe(writes);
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
    otherDeviceWrites(appData());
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
    otherDeviceWrites(appData());
    const a = await deviceWithOwnData();
    const joining = a.askToJoinRoom('test-room');
    await choose('replace');
    expect(await joining).toBe(true);
    expect(await a.getPlayers()).toHaveLength(2);
    expect((await a.listBackups())[0].data.players[0].displayName).toBe('Zoe');
    a.stopRoomSync();
  });

  it('combines both', async () => {
    otherDeviceWrites(appData());
    const a = await deviceWithOwnData();
    const joining = a.askToJoinRoom('test-room');
    await choose('merge');
    expect(await joining).toBe(true);
    await eventually(() => expect(room().players.map(p => p.displayName)).toEqual(['Ann', 'Ben', 'Zoe']));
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
    expect([...server.docs.keys()].every(p => p.startsWith(`rooms2/${roomId}`))).toBe(true);
    expect(room(roomId).players.map(p => p.displayName)).toEqual(['Zoe']);
    expect(room(roomId).gameNights).toEqual([]);
    a.stopRoomSync();
  });

  it('moves a short room to a new one and leaves the old one alone', async () => {
    otherDeviceWrites(appData());
    const a = await device();
    await a.launch();
    const { askToMoveRoom } = await import('../src/room-join');
    const before = JSON.stringify(room());
    const moving = askToMoveRoom();
    await choose('move');
    expect(await moving).toBe(true);
    const { roomId } = a.getRoomConfig()!;
    expect(a.isLongRoomId(roomId)).toBe(true);
    expect(room(roomId)).toEqual(records(appData()));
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
