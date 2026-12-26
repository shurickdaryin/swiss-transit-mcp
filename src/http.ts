export class ApiError extends Error {}

/** GET/POST against opentransportdata.swiss with errors that tell the user what to fix. */
export async function apiFetch(url: string, key: string | undefined, api: string, init: RequestInit = {}, timeoutMs = 25_000): Promise<Response> {
  if (!key) throw new ApiError(`No API key is configured for ${api}.`);
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${key}`);
  headers.set('User-Agent', 'swiss-transit-mcp/1.0');
  let res: Response;
  try {
    res = await fetch(url, { ...init, headers, signal: AbortSignal.timeout(timeoutMs) });
  } catch (error) {
    throw new ApiError(`${api} did not respond: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (res.ok) return res;
  const body = (await res.text()).slice(0, 300);
  if (res.status === 401 || res.status === 403) {
    throw new ApiError(
      `${api} rejected the API key (HTTP ${res.status}). The key must be subscribed to this API at https://api-manager.opentransportdata.swiss.`,
    );
  }
  if (res.status === 429) throw new ApiError(`${api} rate limit reached (HTTP 429). Most limits reset within a minute; planned works allow 10 downloads an hour and 48 a day.`);
  throw new ApiError(`${api} returned HTTP ${res.status}: ${body}`);
}
