// An in-memory stand-in for the few Firestore calls the app makes.
import { vi } from 'vitest';

type Doc = Record<string, unknown>;
type Snap = { exists: () => boolean; data: () => Doc | undefined; metadata: { hasPendingWrites: boolean } };

const clone = <T>(v: T): T => (v === undefined ? v : JSON.parse(JSON.stringify(v)) as T);
const MAX_DOC_BYTES = 1_048_576;

export class FakeFirestore {
  docs = new Map<string, Doc>();
  online = true;
  writes = 0;
  /** Records returned by queries. */
  reads = 0;
  /** Runs once, between a transaction's read and its write. */
  duringTransaction: (() => void) | null = null;
  private listeners = new Map<string, Set<(s: Snap) => void>>();

  snap(path: string): Snap {
    const data = clone(this.docs.get(path));
    return { exists: () => data !== undefined, data: () => data, metadata: { hasPendingWrites: false } };
  }

  /** Write as any other device would. */
  put(path: string, data: Doc, notify = true): void {
    if (JSON.stringify(data).length > MAX_DOC_BYTES) {
      throw Object.assign(new Error('Document exceeds the maximum allowed size of 1,048,576 bytes.'), { code: 'invalid-argument' });
    }
    this.docs.set(path, clone(data));
    this.writes++;
    if (notify) this.notify(path);
  }

  notify(path: string): void {
    if (!this.online) return;
    for (const cb of this.listeners.get(path) ?? []) queueMicrotask(() => cb(this.snap(path)));
  }

  setOnline(online: boolean): void {
    this.online = online;
    if (online) for (const path of this.listeners.keys()) this.notify(path);
  }

  private requireOnline(): void {
    if (!this.online) throw Object.assign(new Error('Failed to get document because the client is offline.'), { code: 'unavailable' });
  }

  /** Documents directly in a collection. */
  list(collection: string): [string, Doc][] {
    const prefix = `${collection}/`;
    return [...this.docs].filter(([p]) => p.startsWith(prefix) && !p.slice(prefix.length).includes('/'))
      .map(([p, d]) => [p.slice(prefix.length), clone(d)]);
  }

  /** Replace the Firebase modules for everything imported after this call. */
  install(): void {
    type Ref = { path: string };
    vi.doMock('firebase/app', () => ({ initializeApp: () => ({}), getApps: () => [], getApp: () => ({}) }));
    const signInAnonymously = async () => { this.requireOnline(); return {}; };
    vi.doMock('firebase/auth', () => ({
      getAuth: () => ({}), initializeAuth: () => ({}), signInAnonymously,
      indexedDBLocalPersistence: {}, browserLocalPersistence: {},
    }));
    vi.doMock('firebase/firestore', () => ({
      getFirestore: () => ({}),
      initializeFirestore: () => ({}),
      doc: (_db: unknown, ...parts: string[]): Ref => ({ path: parts.join('/') }),
      getDocFromServer: async (ref: Ref) => { this.requireOnline(); return this.snap(ref.path); },
      collection: (_db: unknown, ...parts: string[]): Ref => ({ path: parts.join('/') }),
      where: (field: string, _op: '>', value: number) => ({ field, value }),
      query: (ref: Ref, { field, value }: { field: string; value: number }) => ({ ...ref, field, value }),
      getDocsFromServer: async ({ path, field, value }: Ref & { field: string; value: number }) => {
        this.requireOnline();
        const found = this.list(path).filter(([, d]) => (d[field] as number) > value).map(([id, d]) => ({ id, data: () => d }));
        this.reads += found.length;
        return found;
      },
      onSnapshot: (ref: Ref, cb: (s: Snap) => void) => {
        const set = this.listeners.get(ref.path) ?? new Set();
        this.listeners.set(ref.path, set.add(cb));
        if (this.online) queueMicrotask(() => cb(this.snap(ref.path)));
        return () => { set.delete(cb); };
      },
      runTransaction: async (_db: unknown, fn: (tx: unknown) => Promise<unknown>) => {
        for (let attempt = 0; attempt < 5; attempt++) {
          this.requireOnline();
          const versions = new Map<string, Doc | undefined>();
          const pending: [string, Doc][] = [];
          const result = await fn({
            get: async (ref: Ref) => { versions.set(ref.path, this.docs.get(ref.path)); return this.snap(ref.path); },
            set: (ref: Ref, data: Doc) => { pending.push([ref.path, data]); },
            update: (ref: Ref, data: Doc) => { pending.push([ref.path, { ...this.docs.get(ref.path), ...data }]); },
          });
          const hook = this.duringTransaction;
          this.duringTransaction = null;
          hook?.();
          this.requireOnline();
          if ([...versions].some(([p, v]) => this.docs.get(p) !== v)) continue;
          for (const [p, d] of pending) this.put(p, d, false);
          for (const [p] of pending) this.notify(p);
          return result;
        }
        throw Object.assign(new Error('Too much contention'), { code: 'aborted' });
      },
    }));
  }
}
