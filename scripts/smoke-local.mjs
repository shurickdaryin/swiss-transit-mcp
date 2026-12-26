// Calls every tool of the plugin server with real keys. Usage: node --env-file=.dev.vars scripts/smoke-local.mjs [server.mjs]
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => k === 'PATH' || k.startsWith('OTD_')));
const client = new Client({ name: 'smoke', version: '1' });
await client.connect(new StdioClientTransport({ command: process.env.NODE_BIN ?? 'node', args: [process.argv[2] ?? 'plugin/server.mjs'], env }));
const call = async (name, args) => {
  const { isError, content } = await client.callTool({ name, arguments: args });
  console.log(`${isError ? 'FAIL' : 'ok  '} ${name} ${content[0].text.slice(0, 200)}`);
  if (isError) process.exitCode = 1;
  try { return JSON.parse(content[0].text); } catch { return {}; }
};
await call('find_stops', { query: 'Bern', limit: 1 });
await call('plan_trip', { from: 'Bern', to: 'Zermatt', results: 1, ga_check: true });
await call('plan_trip', { from: 'Bern', to: 'Zürich HB', results: 1, fares: 'half_fare' });
const { board = [] } = await call('stop_board', { stop: 'Zürich HB', modes: ['rail'], limit: 12 });
if (board[0]) await call('track_journey', { journey_ref: board[0].journey_ref, operating_day: board[0].operating_day });
const train = board.find((b) => /^(IC|IR|EC)/.test(b.line ?? ''));
if (train) await call('train_formation', { train_number: train.train_number, operator: train.operator_ref, stop: 'Zürich HB' });
await call('disruptions', { limit: 1 });
// Only 10 downloads an hour are allowed, so this one runs on request: --planned
if (process.argv.includes('--planned')) await call('disruptions', { limit: 1, include_planned: true });
await client.close();
