// Runs a command with a local Firestore emulator that uses firestore.rules.
//   node scripts/firestore-emulator.mjs <command> [arguments]
// Nothing here contacts the real Firebase project.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const VERSION = '1.19.8';
const SHA256 = '9d43599ed6151199e8d604dc87fac51218e49e5f3a48519b1ae560bbe5e3382d';
const PORT = process.env.FIRESTORE_EMULATOR_PORT ?? '8089';
const dir = new URL('../node_modules/.cache/firestore-emulator/', import.meta.url);
const jar = new URL(`${VERSION}.jar`, dir);

const verify = bytes => {
  if (createHash('sha256').update(bytes).digest('hex') !== SHA256) throw new Error('The emulator download is not the expected file');
  return bytes;
};
if (existsSync(jar)) {
  verify(readFileSync(jar));
} else {
  const resp = await fetch(`https://storage.googleapis.com/firebase-preview-drop/emulator/cloud-firestore-emulator-v${VERSION}.jar`);
  if (!resp.ok) throw new Error(`Could not download the emulator: HTTP ${resp.status}`);
  mkdirSync(dir, { recursive: true });
  writeFileSync(jar, verify(Buffer.from(await resp.arrayBuffer())));
}

const emulator = spawn('java', ['-jar', jar.pathname, '--host', '127.0.0.1', '--port', PORT, '--rules', new URL('../firestore.rules', import.meta.url).pathname], { stdio: ['ignore', 'pipe', 'pipe'] });
let log = '';
let stopped = false;
for (const stream of [emulator.stdout, emulator.stderr]) stream.on('data', d => { log += d; });
emulator.on('error', err => { log += err.message; stopped = true; });
emulator.on('exit', () => { stopped = true; });

let ready = false;
for (let i = 0; i < 60 && !ready && !stopped; i++) {
  await new Promise(r => setTimeout(r, 500));
  ready = await fetch(`http://127.0.0.1:${PORT}/`).then(r => r.ok, () => false);
}
if (!ready) {
  console.error(`The emulator did not start.\n${log}`);
  emulator.kill();
  process.exit(1);
}

const [command, ...args] = process.argv.slice(2);
const run = spawn(command, args, { stdio: 'inherit', env: { ...process.env, FIRESTORE_EMULATOR_PORT: PORT } });
run.on('exit', code => {
  emulator.kill();
  process.exit(code ?? 1);
});
