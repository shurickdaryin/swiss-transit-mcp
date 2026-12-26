import { requireBearerAuth } from '@modelcontextprotocol/sdk/server/auth/middleware/bearerAuth.js';
import { getOAuthProtectedResourceMetadataUrl, mcpAuthRouter } from '@modelcontextprotocol/sdk/server/auth/router.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import icon from './icon.json';
import { OwnerAuth, SCOPE } from './auth';
import type { Env } from './env';
import { FirestoreFeedCache, FirestoreStore, MemoryStore } from './store';
import { createServer } from './tools';

const required = (name: string) => {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is not set`);
  return value;
};
const env: Env = {
  OTD_API_KEY: required('OTD_API_KEY'),
  OTD_SIRI_SX_PLAN_KEY: process.env.OTD_SIRI_SX_PLAN_KEY?.trim(),
  OTD_SIRI_SX_REDUCED_PLAN_KEY: process.env.OTD_SIRI_SX_REDUCED_PLAN_KEY?.trim(),
  OTD_FORMATION_KEY: process.env.OTD_FORMATION_KEY?.trim(),
  OTD_FARE_KEY: process.env.OTD_FARE_KEY?.trim(),
};
const base = new URL(required('PUBLIC_URL'));
const resource = new URL('/mcp', base);
const store = process.env.STORE === 'memory' ? new MemoryStore() : new FirestoreStore();
const cache = store instanceof FirestoreStore ? new FirestoreFeedCache(store.db) : undefined;
const auth = new OwnerAuth(store, required('OWNER_PASSWORD'), resource, base.protocol === 'https:');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1); // Cloud Run's front end adds the caller's address

// Claude reads only an inline icon under 10 KB. Its connector list ignored even that in December 2026 (anthropics/claude-ai-mcp issue 152).
const icons = [{ src: `data:image/png;base64,${icon.png}`, mimeType: 'image/png', sizes: ['128x128'] }];
app.get(['/favicon.ico', '/icon.png'], (_req, res) => { res.type('png').set('Cache-Control', 'public, max-age=86400').send(Buffer.from(icon.png, 'base64')); });
app.get('/', (_req, res) => { res.type('text').send('Swiss transit MCP server. Endpoint: /mcp\n'); });
app.use(mcpAuthRouter({
  provider: auth, issuerUrl: base, resourceServerUrl: resource, scopesSupported: [SCOPE], resourceName: 'Swiss Public Transport',
  clientRegistrationOptions: { clientSecretExpirySeconds: 0 }, // otherwise Claude is locked out after 30 days
}));
app.post('/consent', rateLimit({ windowMs: 15 * 60_000, limit: 20, legacyHeaders: false }), express.urlencoded({ extended: false }), auth.consent);

const bearer = requireBearerAuth({ verifier: auth, requiredScopes: [SCOPE], resourceMetadataUrl: getOAuthProtectedResourceMetadataUrl(resource) });
app.post('/mcp', bearer, express.json({ limit: '1mb' }), async (req, res) => {
  // Stateless: every tool call is independent, so instances can come and go.
  const server = createServer(env, { icons, cache });
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  res.on('close', () => { void transport.close(); void server.close(); });
  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
});
app.all('/mcp', bearer, (_req, res) => { res.status(405).set('Allow', 'POST').end(); });

const port = Number(process.env.PORT ?? 8080);
const listener = app.listen(port, () => console.log(`Listening on ${port}`));
process.on('SIGTERM', () => listener.close(() => process.exit(0)));
