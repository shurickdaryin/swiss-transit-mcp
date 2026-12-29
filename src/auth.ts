import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type { AuthorizationParams, OAuthServerProvider } from '@modelcontextprotocol/sdk/server/auth/provider.js';
import { InvalidClientMetadataError, InvalidGrantError, InvalidScopeError, InvalidTargetError, InvalidTokenError } from '@modelcontextprotocol/sdk/server/auth/errors.js';
import type { OAuthClientInformationFull, OAuthTokens } from '@modelcontextprotocol/sdk/shared/auth.js';
import type { Request, Response } from 'express';
import { isAllowedRedirect, isLoopback } from './redirect';
import type { Store } from './store';

export const SCOPE = 'transit:read';
const MINUTE = 60, HOUR = 3600, DAY = 86_400;
const CLIENT_TTL = 400 * DAY, REFRESH_TTL = 90 * DAY;

interface Pending { clientId: string; clientName: string; redirectUri: string; codeChallenge: string; state?: string; browser: string }
interface Grant { clientId: string; redirectUri: string; codeChallenge: string }
interface Token { clientId: string; expiresAt: number }

const secret = () => randomBytes(32).toString('base64url');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const same = (a: string, b: string) => timingSafeEqual(Buffer.from(sha(a)), Buffer.from(sha(b)));
const escape = (v: string) => v.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Single-user OAuth server: whoever knows the passphrase is the owner. Secrets are stored only as hashes. */
export class OwnerAuth implements OAuthServerProvider {
  constructor(private store: Store, private passphrase: string, private resource: URL, private secureCookies: boolean) {
    if (passphrase.length < 16) throw new Error('OWNER_PASSWORD must be at least 16 characters.');
  }

  clientsStore = {
    getClient: (id: string) => this.store.get<OAuthClientInformationFull>(`client_${sha(id)}`),
    registerClient: async (client: Omit<OAuthClientInformationFull, 'client_id' | 'client_id_issued_at'>) => {
      if (!client.redirect_uris.every(isAllowedRedirect)) throw new InvalidClientMetadataError('Only Claude and ChatGPT can connect to this server.');
      const full = client as OAuthClientInformationFull; // the SDK handler has already added client_id
      await this.store.put(`client_${sha(full.client_id)}`, full, CLIENT_TTL);
      return full;
    },
  };

  private checkResource(resource?: URL) {
    if (resource && resource.href !== this.resource.href) throw new InvalidTargetError(`This server only issues tokens for ${this.resource.href}`);
  }

  async authorize(client: OAuthClientInformationFull, params: AuthorizationParams, res: Response) {
    // Registrations last over a year, so an older one may hold an address that is no longer allowed. Answer here: do not redirect to it.
    if (!isAllowedRedirect(params.redirectUri)) { res.status(400).type('text').send('This app may not connect to this server. Remove the connector and add it again.'); return; }
    this.checkResource(params.resource);
    if (params.scopes?.some((s) => s && s !== SCOPE)) throw new InvalidScopeError(`The only scope is ${SCOPE}`);
    const handle = secret(), browser = secret();
    const pending: Pending = {
      clientId: client.client_id, clientName: client.client_name ?? 'An app', redirectUri: params.redirectUri,
      codeChallenge: params.codeChallenge, state: params.state, browser: sha(browser),
    };
    await this.store.put(`pending_${sha(handle)}`, pending, 10 * MINUTE);
    // Ties the form to this browser, so nobody can hand the owner a prepared consent form. A prepared link still opens one, hence the warning on the page.
    res.cookie(this.cookie, browser, { httpOnly: true, secure: this.secureCookies, sameSite: 'lax', path: '/', maxAge: 10 * MINUTE * 1000 });
    this.page(res, pending, handle);
  }

  private get cookie() { return this.secureCookies ? '__Host-consent' : 'consent'; }

  private page(res: Response, p: Pending, handle: string, failed = false) {
    const { origin, pathname, hostname } = new URL(p.redirectUri);
    const account = hostname === 'chatgpt.com' ? 'a ChatGPT account' : 'a Claude account';
    const local = isLoopback(p.redirectUri);
    res.status(failed ? 401 : 200).set({
      'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
    }).type('html').send(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Connect Swiss transit</title>
<style>body{font:16px/1.5 system-ui;max-width:26rem;margin:12vh auto;padding:0 1rem;color-scheme:light dark}
input{width:100%;box-sizing:border-box;padding:.6rem;font:inherit}button{padding:.6rem 1.2rem;font:inherit}.err{color:#d33}</style>
<h1>Connect Swiss transit</h1>
<p><strong>${escape(p.clientName)}</strong> (unverified name) wants to look up Swiss public transport data. Access is sent to <strong style="overflow-wrap:anywhere">${escape(origin + pathname)}</strong>.</p>
<p><strong>This gives access to ${local ? 'an app on your computer' : account}.</strong> Continue only if you just started this yourself${local ? '' : ', in your own account'}. If someone sent you a link to this page, choose Deny.</p>
${failed ? '<p class="err" role="alert">That passphrase is not right. Try again.</p>' : ''}
<form method="post" action="/consent"><input type="hidden" name="handle" value="${escape(handle)}">
<p><label>Passphrase<input type="password" name="password" autocomplete="current-password" autofocus></label></p>
<p><button name="decision" value="approve">Allow</button> <button name="decision" value="deny">Deny</button></p></form></html>`);
  }

  /** POST /consent */
  consent = async (req: Request, res: Response) => {
    const handle = String(req.body?.handle ?? '');
    const key = `pending_${sha(handle)}`;
    const pending = await this.store.get<Pending>(key);
    const browser = (req.headers.cookie ?? '').split(/;\s*/).find((c) => c.startsWith(`${this.cookie}=`))?.slice(this.cookie.length + 1);
    if (!pending || !browser || sha(browser) !== pending.browser) {
      res.status(400).type('text').send('This sign-in page has expired. Start again from the app you are connecting.');
      return;
    }
    const back = new URL(pending.redirectUri);
    if (pending.state) back.searchParams.set('state', pending.state);
    if (req.body.decision !== 'approve') {
      await this.store.take(key);
      back.searchParams.set('error', 'access_denied');
      res.redirect(302, back.href);
      return;
    }
    if (!same(String(req.body.password ?? ''), this.passphrase)) return this.page(res, pending, handle, true);
    if (!(await this.store.take(key))) { res.status(400).type('text').send('This sign-in was already used.'); return; }
    const code = secret();
    const grant: Grant = { clientId: pending.clientId, redirectUri: pending.redirectUri, codeChallenge: pending.codeChallenge };
    await this.store.put(`code_${sha(code)}`, grant, 5 * MINUTE);
    back.searchParams.set('code', code);
    res.clearCookie(this.cookie, { path: '/', secure: this.secureCookies }).redirect(302, back.href);
  };

  async challengeForAuthorizationCode(client: OAuthClientInformationFull, code: string) {
    const grant = await this.store.get<Grant>(`code_${sha(code)}`);
    if (!grant || grant.clientId !== client.client_id) throw new InvalidGrantError('Invalid or expired code');
    return grant.codeChallenge;
  }

  async exchangeAuthorizationCode(client: OAuthClientInformationFull, code: string, _verifier?: string, redirectUri?: string, resource?: URL) {
    this.checkResource(resource);
    const grant = await this.store.take<Grant>(`code_${sha(code)}`);
    if (!grant || grant.clientId !== client.client_id) throw new InvalidGrantError('Invalid or expired code');
    if (redirectUri !== undefined && redirectUri !== grant.redirectUri) throw new InvalidGrantError('redirect_uri does not match');
    return this.issue(client.client_id);
  }

  async exchangeRefreshToken(client: OAuthClientInformationFull, refreshToken: string, scopes?: string[], resource?: URL) {
    this.checkResource(resource);
    if (scopes?.some((s) => s && s !== SCOPE)) throw new InvalidScopeError(`The only scope is ${SCOPE}`);
    const key = `refresh_${sha(refreshToken)}`;
    const old = await this.store.get<Token & { rotated?: boolean }>(key);
    if (!old || old.clientId !== client.client_id) throw new InvalidGrantError('Invalid or expired refresh token');
    const tokens = await this.issue(client.client_id);
    // Keep the old token briefly: a lost response or parallel refresh must not sign Claude out.
    if (!old.rotated) await this.store.put(key, { ...old, rotated: true }, 5 * MINUTE);
    return tokens;
  }

  private async issue(clientId: string): Promise<OAuthTokens> {
    const access = secret(), refresh = secret();
    const now = Math.floor(Date.now() / 1000);
    await Promise.all([
      this.store.put(`access_${sha(access)}`, { clientId, expiresAt: now + HOUR } satisfies Token, HOUR),
      this.store.put(`refresh_${sha(refresh)}`, { clientId, expiresAt: now + REFRESH_TTL } satisfies Token, REFRESH_TTL),
    ]);
    return { access_token: access, token_type: 'bearer', expires_in: HOUR, refresh_token: refresh, scope: SCOPE };
  }

  async verifyAccessToken(token: string) {
    const t = await this.store.get<Token>(`access_${sha(token)}`);
    if (!t) throw new InvalidTokenError('Invalid or expired token');
    return { token, clientId: t.clientId, scopes: [SCOPE], expiresAt: t.expiresAt, resource: this.resource };
  }
}
