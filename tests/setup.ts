import 'fake-indexeddb/auto';
import { afterEach, beforeEach, vi } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import Dexie from 'dexie';

Object.assign(globalThis, {
  __PREVIEW__: false,
  __APP_VERSION__: 'test',
  __BUILD_NUMBER__: 0,
  __BUILD_TIME__: '2026-01-01T00:00:00Z',
});

// No test may reach a real service.
beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async (input: unknown) => {
    throw new Error(`Unexpected network request in a test: ${String(input)}`);
  }));
  Dexie.dependencies.indexedDB = new IDBFactory(); // used by every database opened from here on
  localStorage.clear();
  sessionStorage.clear();
  document.body.innerHTML = '<div id="view-container"></div><div id="toast-container"></div>';
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.resetModules();
});
