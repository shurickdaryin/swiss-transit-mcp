// End-to-end check: registers a client, signs in with the passphrase, calls the MCP endpoint.
// Usage: node --env-file=.dev.vars scripts/smoke.mjs https://<service-url>
import { createHash, randomBytes } from 'node:crypto';
const base = process.argv[2] ?? 'http://localhost:8791';
const password = process.env.OWNER_PASSWORD;
const redirect = 'http://localhost:3999/callback';
const check = (ok, name, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) process.exitCode = 1; };

const anon = await fetch(`${base}/mcp`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
check(anon.status === 401 && anon.headers.get('www-authenticate')?.includes('resource_metadata'), 'unauthenticated call is refused');
const prm = await (await fetch(`${base}/.well-known/oauth-protected-resource/mcp`)).json();
check(prm.resource === `${base}/mcp`, 'resource metadata', prm.resource);

const register = (uri) => fetch(`${base}/register`, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ client_name: 'smoke test', redirect_uris: [uri], token_endpoint_auth_method: 'none' }),
}).then((r) => r.json());
const verifier = randomBytes(32).toString('base64url');
const authUrl = (id, uri) => `${base}/authorize?${new URLSearchParams({
  response_type: 'code', client_id: id, redirect_uri: uri, state: 's', scope: 'transit:read', resource: `${base}/mcp`,
  code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256',
})}`;
const evil = await register('https://evil.example/cb');
check(!evil.client_id && evil.error === 'invalid_client_metadata', 'non-Claude redirect is refused');

const client = await register(redirect);
const url = authUrl(client.client_id, redirect);
const cookies = (r) => r.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
const submit = (cookie, html, pw) => fetch(`${base}/consent`, {
  method: 'POST', redirect: 'manual',
  headers: { cookie, 'content-type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ handle: /name="handle" value="([^"]+)"/.exec(html)[1], password: pw, decision: 'approve' }),
});
let res = await fetch(url);
let html = await res.text();
check(res.status === 200, 'consent page');
const cookie = cookies(res);
check((await submit('', html, password)).status === 400, 'form without the browser cookie is refused');
res = await submit(cookie, html, 'wrong');
html = await res.text();
check(res.status === 401, 'wrong passphrase is refused');
res = await submit(cookie, html, password);
const code = new URL(res.headers.get('location') ?? 'x:/').searchParams.get('code');
check(res.status === 302 && code, 'right passphrase returns a code');
const tokenCall = async (params) => (await fetch(`${base}/token`, {
  method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ client_id: client.client_id, resource: `${base}/mcp`, ...params }),
})).json();
const codeGrant = { grant_type: 'authorization_code', code, redirect_uri: redirect, code_verifier: verifier };
check((await tokenCall({ ...codeGrant, code_verifier: 'x'.repeat(43) })).error === 'invalid_grant', 'wrong PKCE verifier is refused');
const first = await tokenCall(codeGrant);
check(first.access_token, 'token issued', first.error_description ?? '');
check((await tokenCall(codeGrant)).error === 'invalid_grant', 'code works only once');
const token = await tokenCall({ grant_type: 'refresh_token', refresh_token: first.refresh_token });
check(token.access_token && token.access_token !== first.access_token, 'refresh', token.error_description ?? '');

let id = 0;
const rpc = async (method, params) => (await fetch(`${base}/mcp`, {
  method: 'POST',
  headers: { authorization: `Bearer ${token.access_token}`, 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
  body: JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params }),
})).json();
const init = await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'smoke', version: '1' } });
check(init.result?.serverInfo?.name === 'swiss-transit', 'initialize');
const tools = (await rpc('tools/list', {})).result?.tools ?? [];
check(tools.length === 6, 'tools/list', tools.map((t) => t.name).join(', '));

const call = async (name, args) => {
  const t0 = Date.now();
  const { result, error } = await rpc('tools/call', { name, arguments: args });
  const ms = Date.now() - t0;
  const text = result?.content?.[0]?.text ?? JSON.stringify(error);
  check(result && !result.isError, `${name} ${JSON.stringify(args)}`, `${ms} ms, ${text.length} chars\n       ${text.slice(0, Number(process.env.CHARS ?? 500))}`);
  try { return JSON.parse(text); } catch { return undefined; }
};
await call('find_stops', { query: 'Zürich HB' });
await call('find_stops', { lat: 46.94883, lon: 7.43913, limit: 3 });
await call('plan_trip', { from: 'Zürich HB', to: 'Zermatt', results: 1 });
await call('plan_trip', { from: 'Bundesplatz 3, Bern', to: 'Luzern', via: 'Olten', results: 1, modes: ['rail'], arrive_by: true, time: '18:00' });
const board = await call('stop_board', { stop: 'Zürich HB', modes: ['rail'], limit: 12, time: '08:00' });
const rows = Array.isArray(board?.board) ? board.board : [];
if (rows[0]) await call('track_journey', { journey_ref: rows[0].journey_ref, operating_day: rows[0].operating_day });
const train = rows.find((b) => /^(IC|IR|EC)/.test(b.line ?? ''));
if (train) await call('train_formation', { train_number: train.train_number, stop: 'Zürich HB' });
await call('disruptions', { limit: 2 });
// Only 10 downloads an hour are allowed, so this one runs on request: --planned
if (process.argv.includes('--planned')) await call('disruptions', { limit: 2, include_planned: true });
