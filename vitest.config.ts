import { defineConfig } from 'vitest/config';

// Separate from vite.config.ts, which counts up the build number on every load.
// The build-time constants are globals here (tests/setup.ts), so a test can change them.
export default defineConfig({
  test: {
    environment: 'happy-dom',
    include: ['tests/**/*.test.ts'],
    setupFiles: ['tests/setup.ts'],
    restoreMocks: true,
    // Dexie looks up IndexedDB when it loads, so each simulated device needs its own copy.
    server: { deps: { inline: ['dexie'] } },
  },
});
