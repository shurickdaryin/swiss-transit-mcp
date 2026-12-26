import { toLocal } from './time';

export class ApiError extends Error {
  /** Set when a rate limit is reached: asking again before this time is pointless. */
  retryAt?: number;
}

/** GET/POST against opentransportdata.swiss with errors that tell the user what to fix. */
export async function apiFetch(url: string, key: string | undefined, api: string, init: RequestInit = {}, timeoutMs = 25_000): Promise<Response> {
  if (!key) throw new ApiError(`No API key is configured for ${api}.`);
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${key}`);
  headers.set('User-Agent', 'swiss-transit-mcp/1.0');
  let res: Response;
  const send = () => fetch(url, { ...init, headers, signal: AbortSignal.timeout(timeoutMs) });
  try {
    // The API sometimes closes a kept-open connection just as it is reused. Every call only reads, so trying again is safe.
    res = await send().catch((error) => { if (error?.name === 'TimeoutError') throw error; return send(); });
  } catch (error) {
    throw new ApiError(`${api} did not respond: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (res.ok) return res;
  const full = await res.text();
  // OJP errors are long XML with the reason near the end.
  const body = (/ErrorText>([^<]+)</.exec(full)?.[1] ?? full).slice(0, 300);
  if (res.status === 401 || res.status === 403) {
    throw new ApiError(
      `${api} rejected the API key (HTTP ${res.status}). The key must be subscribed to this API at https://api-manager.opentransportdata.swiss.`,
    );
  }
  if (res.status === 429) {
    const reset = Number(res.headers.get('x-ratelimit-reset')) * 1000;
    const known = reset > Date.now() && reset < Date.now() + 25 * 3600_000;
    const error = new ApiError(`${api} rate limit reached (HTTP 429). ${known ? `It resets at ${toLocal(new Date(reset).toISOString())}.` : 'Most limits reset within a minute.'}`);
    if (known) error.retryAt = reset;
    throw error;
  }
  throw new ApiError(`${api} returned HTTP ${res.status}: ${body}`);
}
