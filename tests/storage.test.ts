import { describe, expect, it } from 'vitest';
import { appData } from './fixtures';

async function load(preview: boolean) {
  const { vi } = await import('vitest');
  vi.resetModules();
  (globalThis as Record<string, unknown>)['__PREVIEW__'] = preview;
  try {
    return { ...(await import('../src/storage')), ...(await import('../src/db')), ...(await import('../src/firebase-sync')) };
  } finally {
    (globalThis as Record<string, unknown>)['__PREVIEW__'] = false;
  }
}

describe('preview builds', () => {
  it('keep their data and settings apart from the live app', async () => {
    const live = await load(false);
    await live.importAll(appData());
    live.storage.setItem('scorekeeper_theme', 'light');
    live.saveRoomConfig({ roomId: 'live-room' });

    const preview = await load(true);
    expect(await preview.getPlayers()).toEqual([]);
    expect(preview.storage.getItem('scorekeeper_theme')).toBeNull();
    expect(preview.getRoomConfig()).toBeNull();

    await preview.importAll(appData({ players: [], matches: [], scoreEntries: [] }));
    preview.storage.setItem('scorekeeper_theme', 'dark');
    expect(await live.getPlayers()).toHaveLength(2);
    expect(live.storage.getItem('scorekeeper_theme')).toBe('light');
  });

  it('never connect to a room', async () => {
    localStorage.setItem('scorekeeper_firebase_room', '{"roomId":"live-room"}');
    const preview = await load(true);
    preview.saveRoomConfig({ roomId: 'live-room', lastSync: 1 });
    preview.startRoomSync();
    expect(preview.isFirebaseSyncActive()).toBe(false);
  });

  it('leave the names used by the live app unchanged', async () => {
    const live = await load(false);
    live.storage.setItem('scorekeeper_theme', 'light');
    expect(localStorage.getItem('scorekeeper_theme')).toBe('light');
    expect(live.db.name).toBe('ScorekeeperDB');
  });
});
