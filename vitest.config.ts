import { defineConfig } from 'vitest/config';

// Separate from vite.config.ts, which counts up the build number on every load.
// The build-time constants are globals here (tests/setup.ts), so a test can change them.
export default defineConfig({
  test: {
    environment: 'happy-dom',
    include: ['tests/*.test.ts'], // tests/rules needs the emulator: npm run test:rules
    setupFiles: ['tests/setup.ts'],
    restoreMocks: true,
  },
});
