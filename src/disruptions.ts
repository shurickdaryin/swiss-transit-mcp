import type { Env } from './env';
import { apiFetch } from './http';
import { toLocal } from './time';

export interface Disruption {
  id: string; planned: boolean; operator?: string; affected?: string; start?: string; end?: string; cause?: string; priority?: number; text: Record<string, string>;
}

const LANGS = ['de', 'fr', 'it', 'en'];
const unescape = (s: string) => s.replace(/&(lt|gt|quot|apos|amp|#\d+|#x[\da-f]+);/gi, (_, e: string) =>
  e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1)))
    : ({ lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' } as Record<string, string>)[e.toLowerCase()]);

const OPEN = /<(?:\w+:)?PtSituationElement\b/;
const CLOSE = 'PtSituationElement>';

/** Reads one notice with plain scans; a single notice can be 13 MB, nearly all of it lists of affected stops. */
function parseNotice(block: string): Disruption | undefined {
  // Everything but the texts sits before the publishing part.
  const cut = block.indexOf('PublishingActions>');
  const header = cut >= 0 ? block.slice(0, cut) : block;
  const one = (tag: string, src = header) => new RegExp(`<(?:\\w+:)?${tag}\\b[^>]*>([^<]*)<`).exec(src)?.[1];
  // The same message is repeated in S, M and L sizes and per perspective. Keep the longest of each kind.
  const best: Record<string, Record<string, string>> = {};
  const element = /<(?:\w+:)?(Summary|Reason|Description|Consequence|Recommendation|Duration)Text\b[^>]*?lang="(\w\w)[^"]*"[^>]*>([^<]*)</y;
  // indexOf skips the megabytes between texts far faster than a regex would.
  for (let at = block.indexOf('Text xml:lang='); at >= 0; at = block.indexOf('Text xml:lang=', at + 1)) {
    element.lastIndex = block.lastIndexOf('<', at);
    const hit = element.exec(block);
    if (!hit) continue;
    const [, kind, lang, raw] = hit;
    const value = unescape(raw).replace(/\s+/g, ' ').trim();
    const slot = (best[lang.toLowerCase()] ??= {});
    if (value.length > (slot[kind]?.length ?? 0)) slot[kind] = value;
  }
  const text: Record<string, string> = {};
  for (const [lang, s] of Object.entries(best)) {
    const joined = ['Summary', 'Reason', 'Description', 'Consequence', 'Recommendation', 'Duration'].map((k) => s[k]).filter(Boolean).join(' ');
    if (joined) text[lang] = joined;
  }
  if (!Object.keys(text).length) return undefined;
  const names = new Set<string>();
  for (const [, name] of block.slice(0, 500_000).matchAll(/<(?:\w+:)?(?:PlaceName|StopPointName|PublishedLineName)\b[^>]*>([^<]+)</g)) {
    names.add(unescape(name));
    if (names.size >= 300) break;
  }
  const validity = /<(?:\w+:)?ValidityPeriod>([\s\S]*?)<\/(?:\w+:)?ValidityPeriod>/.exec(header)?.[1] ?? '';
  const notice: Disruption = {
    id: one('SituationNumber') ?? '', planned: one('Planned') === 'true', operator: unescape(/<(?:\w+:)?Source>[\s\S]*?<(?:\w+:)?Name>([^<]*)</.exec(header)?.[1] ?? ''),
    start: one('StartTime', validity), end: one('EndTime', validity),
    cause: one('AlertCause'), priority: Number(one('Priority')) || undefined, text, affected: [...names].join(' | '),
  };
  // A round trip copies the strings; as slices they would keep the whole block in memory.
  return JSON.parse(JSON.stringify(notice));
}

/** Takes the feed in chunks: the full one is about 145 MB, far more than fits in memory at once. */
export async function parseSiri(chunks: AsyncIterable<string> | Iterable<string>): Promise<Disruption[]> {
  const out: Disruption[] = [];
  let parts: string[] = []; // joined only once a notice is complete, so nothing is copied twice
  let tail = '';
  for await (const chunk of chunks) {
    let rest = chunk;
    // The closing tag may be split across chunks, so look at the last few characters again.
    while ((tail + rest).includes(CLOSE)) {
      const whole = parts.join('') + rest;
      const from = Math.max(0, whole.length - rest.length - tail.length);
      const close = /<\/(?:\w+:)?PtSituationElement>/g;
      close.lastIndex = Math.max(0, from - 20);
      const hit = close.exec(whole);
      if (!hit) break; // that was an opening tag
      const start = whole.search(OPEN);
      const notice = start >= 0 && start < hit.index ? parseNotice(whole.slice(start, hit.index)) : undefined;
      if (notice) out.push(notice);
      rest = whole.slice(hit.index + hit[0].length);
      parts = [];
      tail = '';
    }
    parts.push(rest);
    tail = (tail + rest).slice(-CLOSE.length);
  }
  return out;
}

const cache = new Map<string, { until: number; list: Promise<Disruption[]> }>();

const FEEDS = {
  // Despite its name, siri-sx holds only planned works; current incidents are only in the other feed.
  planned: { path: 'siri-sx', key: 'OTD_SIRI_SX_REDUCED_PLAN_KEY', ttl: 3600 }, // limit 10/hour, 48/day
  unplanned: { path: 'siri-sx-unplanned', key: 'OTD_SIRI_SX_PLAN_KEY', ttl: 60 }, // limit 2/minute
} as const;

function load(env: Env, name: keyof typeof FEEDS): Promise<Disruption[]> {
  const hit = cache.get(name);
  if (hit && hit.until > Date.now()) return hit.list;
  const feed = FEEDS[name];
  const list = apiFetch(`https://api.opentransportdata.swiss/la/${feed.path}`, env[feed.key] || env.OTD_API_KEY, `Disruptions (${name})`, {}, 50_000)
    .then((res) => parseSiri(res.body!.pipeThrough(new TextDecoderStream() as any) as unknown as AsyncIterable<string>));
  cache.set(name, { until: Date.now() + feed.ttl * 1000, list });
  list.catch(() => cache.delete(name)); // never cache a failure
  return list;
}

const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export function selectDisruptions(list: Disruption[], q: { query?: string; at: Date; lang: string; limit: number }) {
  const words = fold(q.query ?? '').split(/[\s,]+/).filter(Boolean);
  const hits = list.filter((d) => {
    if (d.start && Date.parse(d.start) > q.at.getTime()) return false;
    if (d.end && Date.parse(d.end) < q.at.getTime()) return false;
    const all = fold([...Object.values(d.text), d.operator, d.affected].join(' '));
    // Whole-word match, so "Bern" does not match "Bernina" and "IC 1" does not match "IC 11".
    return words.every((w) => new RegExp(`(?<![\\p{L}\\d])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\d])`, 'u').test(all));
  }).sort((a, b) => (a.priority ?? 9) - (b.priority ?? 9) || (b.start ?? '').localeCompare(a.start ?? ''));
  const pick = (t: Record<string, string>) => [q.lang, 'en', ...LANGS].map((l) => t[l]).find(Boolean) ?? Object.values(t)[0];
  return {
    total_matching: hits.length,
    disruptions: hits.slice(0, q.limit).map((d) => ({
      text: pick(d.text), planned: d.planned, since: toLocal(d.start), until: toLocal(d.end), cause: d.cause,
      operator: d.operator === 'oct-sip2' ? undefined : d.operator, // name of a source system, not of a company
    })),
  };
}

export async function getDisruptions(env: Env, q: { query?: string; planned: boolean; at: Date; lang: string; limit: number }) {
  const lists = await Promise.all([load(env, 'unplanned'), ...(q.planned ? [load(env, 'planned')] : [])]);
  return selectDisruptions(lists.flat(), q);
}
