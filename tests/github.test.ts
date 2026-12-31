import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appData, records, rounds } from './fixtures';
import type { SyncConfig } from '../src/types';

const github: SyncConfig = {
  provider: 'github', username: 'ann', repo: 'my scores', pat: 't', filePath: 'back ups/a#b.json', branch: 'main/2',
};
const gitea: SyncConfig = { ...github, provider: 'gitea', baseUrl: 'https://git.example.com/' };

/** A forge with one file, which behaves as documented for each provider. */
class Forge {
  file: { sha: string; text: string } | null = null;
  requests: { method: string; url: string; init: RequestInit }[] = [];
  private version = 0;

  put(text: string): string {
    this.file = { sha: `sha${++this.version}`, text };
    return this.file.sha;
  }

  fetch = async (url: string, init: RequestInit = {}): Promise<Response> => {
    const method = init.method ?? 'GET';
    this.requests.push({ method, url, init });
    const isGitea = url.startsWith('https://git.example.com/api/v1/repos/');
    if (method === 'GET') {
      if (init.cache !== 'no-store') throw new Error('could be cached');
      if (!this.file) return new Response('{}', { status: 404 });
      const { sha, text } = this.file;
      if (url.includes('/git/blobs/') || url.includes('/raw/')) return new Response(text);
      const large = !isGitea && text.length > 1_000_000;
      return Response.json({ sha, size: text.length, content: large ? '' : Buffer.from(text).toString('base64').replace(/(.{60})/g, '$1\n') });
    }
    const body = JSON.parse(String(init.body)) as { sha?: string; content: string };
    if (method === 'PUT' && isGitea && !body.sha) return new Response('{}', { status: 422 });
    if (method === 'POST' && (!isGitea || this.file)) return new Response('{}', { status: 422 });
    if (this.file && body.sha !== this.file.sha) return new Response('{}', { status: 409 });
    return Response.json({ content: { sha: this.put(Buffer.from(body.content, 'base64').toString()) } });
  };
}

let forge: Forge;
const load = async () => ({ ...await import('../src/github'), ...await import('../src/db') });
const yes = vi.fn(async () => true);
const no = vi.fn(async () => false);

beforeEach(() => {
  forge = new Forge();
  vi.stubGlobal('fetch', forge.fetch);
  yes.mockClear(); no.mockClear();
});

describe.each([['GitHub', github, 'PUT'], ['Gitea', gitea, 'POST']] as const)('%s backup', (_, config, firstMethod) => {
  it('creates the file, updates it and restores it', async () => {
    const app = await load();
    const data = appData({ players: [{ ...appData().players[0], displayName: 'Zoë 🎲' }, appData().players[1]] });
    await app.importAll(data);
    expect(await app.syncToGitHub(config, no)).toMatchObject({ ok: true });
    expect(await app.syncToGitHub(config, no)).toMatchObject({ ok: true });
    expect(no).not.toHaveBeenCalled(); // it is this device's own version
    expect(forge.requests.filter(r => r.method !== 'GET').map(r => r.method)).toEqual([firstMethod, 'PUT']);
    expect(forge.file!.text).not.toContain('\n');

    await app.clearAll();
    expect(await app.syncFromGitHub(config, no)).toMatchObject({ ok: true });
    expect(records(await app.exportAll())).toEqual(records(data));
  });

  it('restores a backup over 1 MB', async () => {
    const app = await load();
    const scores = rounds(1, [1, 2], Array.from({ length: 6000 }, () => [1, 2]));
    forge.put(JSON.stringify(appData({ scoreEntries: scores })));
    expect(forge.file!.text.length).toBeGreaterThan(1_000_000);
    expect(await app.syncFromGitHub(config, yes)).toMatchObject({ ok: true });
    expect((await app.exportAll()).scoreEntries).toHaveLength(12_000);
  });

  it('asks before replacing a backup made by another device', async () => {
    const app = await load();
    await app.importAll(appData());
    await app.syncToGitHub(config, no);
    const other = forge.put('from another device');
    expect((await app.syncToGitHub(config, no)).ok).toBe(false);
    expect(forge.file!.sha).toBe(other);
    expect((await app.syncToGitHub(config, yes)).ok).toBe(true);
    expect(forge.file!.sha).not.toBe(other);
  });

  it('writes no backup when another device wins the race', async () => {
    const app = await load();
    await app.importAll(appData());
    await app.syncToGitHub(config, no);
    const result = await app.syncToGitHub({ ...config }, async () => { forge.put('newer'); return true; });
    expect(result.ok).toBe(true); // same version as before, nothing to ask
    forge.put('seen by nobody');
    expect((await app.syncToGitHub(config, async () => { forge.put('newer'); return true; })).message).toContain('Conflict');
    expect(forge.file!.text).toBe('newer');
  });

  it('encodes the path but keeps its folders', async () => {
    const app = await load();
    await app.syncToGitHub(config, no);
    expect(forge.requests[0].url).toMatch(/\/repos\/ann\/my%20scores\/contents\/back%20ups\/a%23b\.json\?ref=main%2F2$/);
  });
});

describe('the token', () => {
  it('needs a protected connection to Gitea', async () => {
    const { validateSyncConfig } = await load();
    const check = (baseUrl: string) => validateSyncConfig({ ...gitea, baseUrl });
    expect(check('http://git.example.com')).toContain('https://');
    expect(check('http://localhost.example.com')).toContain('https://');
    expect(check('nonsense')).toContain('not a web address');
    for (const ok of ['https://git.example.com', 'http://localhost:3000', 'http://127.0.0.1:3000']) expect(check(ok)).toBeNull();
  });

  it('is never written into the page and stays with its server', async () => {
    vi.stubGlobal('requestAnimationFrame', () => 0);
    const { saveSyncConfig, getSyncConfig } = await load();
    const { Settings } = await import('../src/views/Settings');
    saveSyncConfig({ ...gitea, baseUrl: 'https://git.example.com', pat: 'very-secret' });
    const view = new Settings();
    await view.load();
    document.getElementById('view-container')!.innerHTML = view.render();
    view.afterRender();
    expect(document.body.innerHTML).not.toContain('very-secret');

    const push = () => document.getElementById('test-connection-btn')!.click();
    push(); // the saved token still works
    await vi.waitFor(() => expect(forge.requests).toHaveLength(1));
    expect((forge.requests[0].init.headers as Record<string, string>)['Authorization']).toBe('token very-secret');

    await vi.waitFor(() => expect((document.getElementById('test-connection-btn') as HTMLButtonElement).disabled).toBe(false));

    const url = document.getElementById('sync-baseurl') as HTMLInputElement;
    url.value = 'https://other.example.com';
    url.dispatchEvent(new Event('change'));
    push();
    expect(forge.requests).toHaveLength(1);
    expect(document.getElementById('toast-container')!.textContent).toContain('API key is required');
    expect(getSyncConfig()?.pat).toBe('very-secret');
    view.teardown();
  });
});
