import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puzzles from '../data/puzzles.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const assets = {};
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp' };
async function collect(directory, prefix = '') {
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    const relative = `${prefix}/${entry.name}`;
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) { await collect(absolute, relative); continue; }
    const extension = path.extname(entry.name);
    if (!types[extension]) throw new Error(`Unsupported client file: ${relative}`);
    const binary = ['.png', '.webp'].includes(extension);
    const buffer = await fs.readFile(absolute);
    assets[relative === '/index.html' ? '/' : relative] = { type: types[extension], body: buffer.toString(binary ? 'base64' : 'utf8'), encoding: binary ? 'base64' : 'utf8' };
  }
}
await collect(path.join(root, 'client'));
const schedule = (await fs.readFile(path.join(root, 'worker/calendar.mjs'), 'utf8')).replace(/^export /gm, '');
const handler = (await fs.readFile(path.join(root, 'worker/index.mjs'), 'utf8')).replace(/^import .*;\n/gm, '').replace(/^export /gm, '');
const worker = `${schedule}\n${handler}\nexport default createWorker(${JSON.stringify(puzzles)}, ${JSON.stringify(assets)});\n`;
const out = path.join(root, 'dist');
await fs.rm(out, { recursive: true, force: true });
await fs.mkdir(path.join(out, 'server'), { recursive: true });
await fs.mkdir(path.join(out, '.openai'), { recursive: true });
await fs.writeFile(path.join(out, 'server/index.js'), worker);
await fs.copyFile(path.join(root, '.openai/hosting.json'), path.join(out, '.openai/hosting.json'));
console.log(`Built Worker with ${Object.keys(assets).length} public assets. Puzzle data stays on the server.`);
