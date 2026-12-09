// UI checks in a real browser. Starts a static server, runs every *.e2e.mjs with node:test.
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const port = 8000 + Math.floor(Math.random() * 900);
const server = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 700));
const only = process.argv[2];
const files = readdirSync(path.join(root, 'tests/e2e')).filter((f) => f.endsWith('.e2e.mjs') && (!only || f.includes(only))).map((f) => path.join('tests/e2e', f));
const run = spawn(process.execPath, ['--test', '--test-concurrency=1', '--test-timeout=120000', ...files], { cwd: root, stdio: 'inherit', env: { ...process.env, ORIEL_URL: `http://localhost:${port}/` } });
run.on('exit', (code) => { server.kill(); process.exit(code); });
