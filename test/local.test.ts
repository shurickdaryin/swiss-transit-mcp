import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('the plugin server starts without keys and says what is missing', async () => {
  const client = new Client({ name: 'test', version: '1' });
  await client.connect(new StdioClientTransport({ command: 'node', args: ['plugin/server.mjs'], env: { PATH: process.env.PATH!, OTD_API_KEY: '${user_config.api_key}' } }));
  expect((await client.listTools()).tools).toHaveLength(6);
  const result: any = await client.callTool({ name: 'find_stops', arguments: { query: 'Bern' } });
  expect(result.isError).toBe(true);
  expect(result.content[0].text).toMatch(/No API key is configured/);
  await client.close();
});

it('the committed plugin server matches the source (else: npm run build:plugin)', async () => {
  const committed = readFileSync('plugin/server.mjs', 'utf8');
  const { outputFiles } = await build({ entryPoints: ['src/local.ts'], bundle: true, write: false, platform: 'node', format: 'esm', target: 'node22', legalComments: 'none' });
  expect(committed.endsWith(outputFiles[0].text)).toBe(true);
});
