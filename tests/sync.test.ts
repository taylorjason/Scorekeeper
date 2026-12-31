import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appData } from './fixtures';
import { FakeFirestore } from './fake-firestore';
import type { AppData } from '../src/types';

const ROOM = 'rooms/test-room';
let server: FakeFirestore;

/** Write to the room the way another device running an older version does. */
function otherDeviceWrites(data: AppData): void {
  server.put(ROOM, { appData: data, updatedAt: Date.now(), updatedByDevice: 'other-device' });
}

const roomData = () => (server.docs.get(ROOM) as { appData: AppData }).appData;
const settle = () => new Promise(r => setTimeout(r, 30));
const newScore = { matchId: 1, playerId: 1, roundNumber: 3, value: 42, createdAt: 99 };

beforeEach(() => {
  server = new FakeFirestore();
  server.install();
});

describe('room sync', () => {
  it('loads the room and follows changes made on another device', async () => {
    otherDeviceWrites(appData());
    const { initFirebaseSync } = await import('../src/firebase-sync');
    const { getPlayers } = await import('../src/db');
    expect((await initFirebaseSync({ roomId: 'test-room' }, () => {})).ok).toBe(true);
    expect(await getPlayers()).toHaveLength(2);

    const next = appData();
    next.players.push({ ...next.players[0], id: 3, displayName: 'Cat' });
    otherDeviceWrites(next);
    await vi.waitFor(async () => expect(await getPlayers()).toHaveLength(3));
  });

  it('sends a local change to the room', async () => {
    otherDeviceWrites(appData());
    const { initFirebaseSync, pushNow } = await import('../src/firebase-sync');
    const { addScoreEntry } = await import('../src/db');
    await initFirebaseSync({ roomId: 'test-room' }, () => {});
    await settle();
    await addScoreEntry(newScore);
    await pushNow();
    expect(roomData().scoreEntries.slice(-1)[0].value).toBe(42);
  });

  it.fails('keeps scores saved while offline', async () => {
    otherDeviceWrites(appData());
    const { initFirebaseSync, teardownFirebaseSync } = await import('../src/firebase-sync');
    const { addScoreEntry, getScoreEntriesForMatch } = await import('../src/db');
    await initFirebaseSync({ roomId: 'test-room' }, () => {});
    await settle();
    teardownFirebaseSync();
    await addScoreEntry(newScore);
    await initFirebaseSync({ roomId: 'test-room' }, () => {});
    await settle();
    expect((await getScoreEntriesForMatch(1)).map(e => e.value)).toContain(42);
  });

  it.fails('keeps a score saved just before another device\'s update arrives', async () => {
    otherDeviceWrites(appData());
    const { initFirebaseSync } = await import('../src/firebase-sync');
    const { addScoreEntry, getScoreEntriesForMatch } = await import('../src/db');
    await initFirebaseSync({ roomId: 'test-room' }, () => {});
    await settle();
    await addScoreEntry(newScore);
    const next = appData();
    next.gameNights[0].notes = 'edited elsewhere';
    otherDeviceWrites(next);
    await settle();
    expect((await getScoreEntriesForMatch(1)).map(e => e.value)).toContain(42);
  });
});
