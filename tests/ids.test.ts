import { afterEach, describe, expect, it, vi } from 'vitest';
import { newId } from '../src/ids';
import { db } from '../src/db';
import { player } from './fixtures';

afterEach(() => { vi.useRealTimers(); });

describe('newId', () => {
  it('counts up and never repeats, also within a millisecond', () => {
    const ids = Array.from({ length: 5000 }, newId);
    expect(ids).toEqual([...new Set(ids)].sort((a, b) => a - b));
    expect(ids.every(Number.isSafeInteger)).toBe(true);
  });

  it('works with a clock that is years off', () => {
    vi.useFakeTimers();
    for (const year of [1970, 2059, 2200]) {
      vi.setSystemTime(Date.UTC(year, 5));
      const id = newId();
      expect(Number.isSafeInteger(id) && id > 0).toBe(true);
    }
  });

  it('is used for new records, while existing IDs stay', async () => {
    const { id: _, ...fresh } = player(1, 'New');
    await db.players.bulkPut([player(7, 'Old')]);
    const id = await db.players.add(fresh);
    expect(id).toBeGreaterThan(1e12);
    expect((await db.players.toArray()).map(p => p.displayName)).toEqual(['Old', 'New']);
  });
});
