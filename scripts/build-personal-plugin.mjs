// Makes a plugin zip for Claude's "Upload plugin" dialog that connects to your own server, with the icon and no keys.
// Usage: npm run build:personal -- https://<service-url>
// The zip contains your server's address. It goes to dist/, which git ignores; keep it to yourself.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

let url;
try { url = new URL('/mcp', process.argv[2]); } catch { /* reported below */ }
if (url?.protocol !== 'https:') {
  console.error('Give the address of your server, as printed by the deploy script: npm run build:personal -- https://<service-url>');
  process.exit(1);
}
const { version, author } = JSON.parse(readFileSync('plugin/.claude-plugin/plugin.json', 'utf8'));
const out = resolve('dist/swiss-public-transport-personal.zip');
const dir = mkdtempSync(join(tmpdir(), 'personal-plugin-'));
const write = (file, data) => writeFileSync(join(dir, file), `${JSON.stringify(data, null, 2)}\n`);
try {
  mkdirSync(join(dir, '.claude-plugin'));
  cpSync('plugin/.claude-plugin/icon.png', join(dir, '.claude-plugin/icon.png'));
  write('.claude-plugin/plugin.json', {
    name: 'swiss-public-transport', version, author: { name: author.name },
    description: "Swiss public transport with live data: trips, ticket prices, departures, disruptions, coach positions and GA travelcard validity. Connects to a personal server that asks for its owner's passphrase.",
  });
  write('.mcp.json', { mcpServers: { 'swiss-transit': { type: 'http', url: url.href } } });
  mkdirSync('dist', { recursive: true });
  rmSync(out, { force: true }); // zip would add to an old file
  execFileSync('zip', ['-qrX', out, '.claude-plugin', '.mcp.json'], { cwd: dir });
} finally { rmSync(dir, { recursive: true, force: true }); }
console.log(`Wrote ${out}\nIt connects to ${url.href}`);
