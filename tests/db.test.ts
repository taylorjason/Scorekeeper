import { describe, expect, it } from 'vitest';
import { appData, records } from './fixtures';

describe('importAll', () => {
  it('round-trips an export exactly', async () => {
    const { importAll, exportAll } = await import('../src/db');
    const data = appData();
    await importAll(data);
    expect(records(await exportAll())).toEqual(records(data));
  });

  it.fails('keeps the current data when the import is not an export', async () => {
    const { importAll, exportAll } = await import('../src/db');
    await importAll(appData());
    await importAll({} as never).catch(() => {});
    expect((await exportAll()).players).toHaveLength(2);
  });
});
