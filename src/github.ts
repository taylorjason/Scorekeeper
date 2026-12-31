import type { SyncConfig } from './types';
import { validateAppData } from './validate';
import { saveBackup } from './sync-store';
import { exportAll, importAll } from './db';
import { storage } from './storage';

const STORAGE_KEY = 'scorekeeper_sync_config';

// ─── Config persistence ───────────────────────────────────────────────────────

export function getSyncConfig(): SyncConfig | null {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const cfg = JSON.parse(raw) as SyncConfig;
    // Backfill provider for configs saved before multi-provider support
    if (!cfg.provider) cfg.provider = 'github';
    return cfg;
  } catch {
    return null;
  }
}

export function saveSyncConfig(config: SyncConfig): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(config));
}

export function clearSyncConfig(): void {
  storage.removeItem(STORAGE_KEY);
}

// ─── Provider adapter ─────────────────────────────────────────────────────────

interface FileResponse {
  content?: string | null; // base64; empty for files over 1 MB on GitHub
  size?: number;
  sha: string;
}

const enc = encodeURIComponent;
const encPath = (path: string): string => path.split('/').filter(Boolean).map(enc).join('/');

/** Normalise the Gitea base URL: strip trailing slash, ensure no /api/v1 yet. */
function giteaBase(config: SyncConfig): string {
  return (config.baseUrl ?? '').replace(/\/+$/, '');
}

function buildRepoUrl(config: SyncConfig): string {
  const api = config.provider === 'gitea' ? `${giteaBase(config)}/api/v1` : 'https://api.github.com';
  return `${api}/repos/${enc(config.username)}/${enc(config.repo)}`;
}

function buildContentsUrl(config: SyncConfig): string {
  return `${buildRepoUrl(config)}/contents/${encPath(config.filePath)}`;
}

function buildHeaders(config: SyncConfig): Record<string, string> {
  const headers: Record<string, string> = {
    'Authorization': `token ${config.pat}`,
    'Content-Type': 'application/json',
  };
  // GitHub requires this Accept header; Gitea ignores it harmlessly
  if (config.provider === 'github') {
    headers['Accept'] = 'application/vnd.github.v3+json';
  }
  return headers;
}

// ─── Files ────────────────────────────────────────────────────────────────────

/** Always asks the server: a cached answer could hide a newer backup. */
function get(config: SyncConfig, url: string, headers: Record<string, string> = {}): Promise<Response> {
  return fetch(url, { headers: { ...buildHeaders(config), ...headers }, cache: 'no-store' });
}

function toBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

function fromBase64(base64: string): string {
  return new TextDecoder().decode(Uint8Array.from(atob(base64.replace(/\s/g, '')), c => c.charCodeAt(0)));
}

class HttpError extends Error {
  constructor(readonly status: number) { super(`HTTP ${status}`); }
}

/** The backup file as the server lists it: its version, and its content if it is small. */
function getFile(config: SyncConfig): Promise<Response> {
  return get(config, `${buildContentsUrl(config)}?ref=${enc(config.branch)}`,
    config.provider === 'github' ? { 'Accept': 'application/vnd.github.object+json' } : {});
}

/** The text of a file. Large ones are not part of the answer and need a second request. */
async function readContent(config: SyncConfig, file: FileResponse): Promise<string> {
  if (file.content) return fromBase64(file.content);
  const resp = config.provider === 'gitea'
    ? await get(config, `${buildRepoUrl(config)}/raw/${encPath(config.filePath)}?ref=${enc(config.branch)}`)
    : await get(config, `${buildRepoUrl(config)}/git/blobs/${enc(file.sha)}`, { 'Accept': 'application/vnd.github.raw+json' });
  if (!resp.ok) throw new HttpError(resp.status);
  return resp.text();
}

// The backup version this device last wrote or restored, so a newer one from
// another device is never overwritten without asking.
const SEEN_KEY = 'scorekeeper_backup_seen';
const targetOf = (c: SyncConfig): string => [c.provider, c.baseUrl ?? '', c.username, c.repo, c.branch, c.filePath].join('\n');

function seenVersion(config: SyncConfig): string | null {
  try {
    const seen = JSON.parse(storage.getItem(SEEN_KEY) ?? 'null') as { target?: string; sha?: string } | null;
    return seen?.target === targetOf(config) ? seen.sha ?? null : null;
  } catch { return null; }
}

function rememberVersion(config: SyncConfig, sha: string | undefined): void {
  if (sha) storage.setItem(SEEN_KEY, JSON.stringify({ target: targetOf(config), sha }));
  else storage.removeItem(SEEN_KEY);
}

function providerLabel(config: SyncConfig): string {
  return config.provider === 'gitea' ? 'Gitea' : 'GitHub';
}

function getErrorMessage(status: number, provider: SyncConfig['provider']): string {
  const label = provider === 'gitea' ? 'Gitea' : 'GitHub';
  switch (status) {
    case 401: return `Unauthorized – check your ${provider === 'gitea' ? 'API key' : 'Personal Access Token'}`;
    case 403: return `Forbidden – token may lack repo write permissions`;
    case 404: return `Not Found – check username, repo name, and file path`;
    case 409: return `Conflict – file was modified remotely; try again`;
    case 422: return `Unprocessable – invalid request data`;
    case 429: return `Rate Limited – too many requests, try again in a minute`;
    default:  return `${label} API error (HTTP ${status})`;
  }
}

// ─── Validate config completeness ────────────────────────────────────────────

export function validateSyncConfig(config: SyncConfig): string | null {
  if (!config.username) return 'Username is required';
  if (!config.repo)     return 'Repository name is required';
  if (!config.pat)      return config.provider === 'gitea' ? 'API key is required' : 'Personal Access Token is required';
  if (config.provider === 'gitea') {
    if (!config.baseUrl) return 'Base URL is required for Gitea';
    let url: URL;
    try { url = new URL(config.baseUrl); } catch { return 'The Gitea base URL is not a web address'; }
    const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && isLocal)) {
      return 'The Gitea base URL must start with https://, so your API key is not sent unprotected';
    }
  }
  return null;
}

// ─── Public API ───────────────────────────────────────────────────────────────

export async function testConnection(config: SyncConfig): Promise<{ ok: boolean; message: string }> {
  try {
    const resp = await get(config, buildRepoUrl(config));
    if (resp.ok) {
      const data = await resp.json() as { full_name?: string; name?: string };
      const name = data.full_name ?? `${config.username}/${data.name ?? config.repo}`;
      return { ok: true, message: `Connected to ${name} on ${providerLabel(config)}` };
    }
    return { ok: false, message: getErrorMessage(resp.status, config.provider) };
  } catch (err) {
    return { ok: false, message: `Network error: ${err instanceof Error ? err.message : String(err)}` };
  }
}

/** Save a backup. `onNewer` is asked before replacing a version this device hasn't seen. */
export async function syncToGitHub(
  config: SyncConfig,
  onNewer: () => Promise<boolean>,
): Promise<{ ok: boolean; message: string }> {
  try {
    const url = buildContentsUrl(config);

    // Replacing a file needs its current version, on both GitHub and Gitea
    let sha: string | undefined;
    const existing = await getFile(config);
    if (existing.ok) {
      sha = (await existing.json() as FileResponse).sha;
      if (sha !== seenVersion(config) && !await onNewer()) return { ok: false, message: 'Nothing was pushed' };
    } else if (existing.status !== 404) {
      throw new HttpError(existing.status);
    }

    const resp = await fetch(url, {
      method: config.provider === 'gitea' && !sha ? 'POST' : 'PUT', // some Gitea versions reject PUT for a new file
      headers: buildHeaders(config),
      body: JSON.stringify({
        message: `Scorekeeper sync ${new Date().toISOString()}`,
        content: toBase64(JSON.stringify(await exportAll())),
        branch: config.branch,
        ...(sha ? { sha } : {}),
      }),
    });
    if (!resp.ok) throw new HttpError(resp.status);

    const saved = await resp.json().catch(() => null) as { content?: { sha?: string } } | null;
    rememberVersion(config, saved?.content?.sha);
    saveSyncConfig({ ...config, lastSync: Date.now() });
    return { ok: true, message: `Synced to ${providerLabel(config)} successfully` };
  } catch (err) {
    return { ok: false, message: errorMessage(config, err) };
  }
}

function errorMessage(config: SyncConfig, err: unknown): string {
  if (err instanceof HttpError) return getErrorMessage(err.status, config.provider);
  return `Sync error: ${err instanceof Error ? err.message : String(err)}`;
}

export async function syncFromGitHub(
  config: SyncConfig,
  onConflict: () => Promise<boolean>,
): Promise<{ ok: boolean; message: string }> {
  try {
    const resp = await getFile(config);
    if (!resp.ok) throw new HttpError(resp.status);
    const file = await resp.json() as FileResponse;
    const remoteData = validateAppData(JSON.parse(await readContent(config, file))); // check before asking to overwrite

    const localData = await exportAll();
    const hasLocalData =
      localData.players.length > 0 ||
      localData.gameNights.length > 0 ||
      localData.matches.length > 0;

    if (hasLocalData) {
      const proceed = await onConflict();
      if (!proceed) return { ok: false, message: 'Sync cancelled' };
    }

    await saveBackup(`Before restoring from ${providerLabel(config)}`, localData);
    await importAll(remoteData);
    rememberVersion(config, file.sha);
    saveSyncConfig({ ...config, lastSync: Date.now() });
    return { ok: true, message: `Synced from ${providerLabel(config)} successfully` };
  } catch (err) {
    return { ok: false, message: errorMessage(config, err) };
  }
}
