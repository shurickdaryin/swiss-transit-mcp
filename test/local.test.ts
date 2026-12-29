import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';

it('the plugin server starts without keys and says what is missing', async () => {
  const client = new Client({ name: 'test', version: '1' });
  await client.connect(new StdioClientTransport({ command: 'node', args: ['plugin/server.mjs'], env: { PATH: process.env.PATH!, OTD_API_KEY: '${user_config.api_key}' } }));
  expect((await client.listTools()).tools).toHaveLength(6);
  const result: any = await client.callTool({ name: 'find_stops', arguments: { query: 'Bern' } });
  expect(result.isError).toBe(true);
  expect(result.content[0].text).toMatch(/No API key is configured/);
  const wrong: any = await client.callTool({ name: 'find_stops', arguments: { query: 'Bern', limit: 99 } });
  expect(wrong.content[0].text).toMatch(/limit/); // validation messages survive the trimmed build
  for (const [name, args] of [['find_stops', { query: 'x'.repeat(201) }], ['find_stops', { query: 'Bern', types: ['stop', 'stop', 'stop', 'stop'] }], ['plan_trip', { from: ' '.repeat(5000), to: 'Bern' }], ['stop_board', { stop: 'Bern', time: 'T'.repeat(50) }]] as const) {
    const refused: any = await client.callTool({ name, arguments: args });
    expect(refused.isError, name).toBe(true);
    expect(refused.content[0].text).toMatch(/too big|at most|<=/i);
  }
  await client.close();
});

it('the committed plugin matches the source (else: npm run build:plugin)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'plugin-'));
  try {
    execFileSync('node', ['scripts/build-plugin.mjs', dir]);
    const list = (root: string) => ['server.mjs', 'THIRD_PARTY_NOTICES.txt', ...readdirSync(join(root, 'lib')).sort().map((f) => `lib/${f}`)];
    expect(list('plugin')).toEqual(list(dir));
    for (const f of list(dir)) {
      const text = readFileSync(join(dir, f), 'utf8');
      expect(readFileSync(join('plugin', f), 'utf8') === text, f).toBe(true);
      expect(Buffer.byteLength(text), f).toBeLessThan(256 * 1024);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
}, 30_000);
