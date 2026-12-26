const LOOPBACK = ['localhost', '127.0.0.1', '[::1]'];

export const isLoopback = (uri: string) => LOOPBACK.includes(new URL(uri).hostname);

/** Only Claude and ChatGPT may be connected, or an app on this computer such as Claude Code. */
export function isAllowedRedirect(uri: string): boolean {
  const url = new URL(uri);
  if (url.protocol === 'http:') return isLoopback(uri);
  if (url.protocol !== 'https:' || url.port) return false;
  if (url.hostname === 'claude.ai' || url.hostname === 'claude.com') return true;
  // https://developers.openai.com/apps-sdk/build/auth
  return url.hostname === 'chatgpt.com' &&
    (url.pathname === '/connector_platform_oauth_redirect' || /^\/connector\/oauth\/[\w-]+$/.test(url.pathname));
}
