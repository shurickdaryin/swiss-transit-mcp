import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { forgetFeeds, getDisruptions } from '../src/disruptions';
import type { FeedCache, FeedCopy } from '../src/feed-cache';
import { FileCache } from '../src/file-cache';
import { FirestoreFeedCache } from '../src/store';
import { parseCall, parsePlaces, parseService, rankByImportance } from '../src/ojp';

const env = { OTD_API_KEY: 'k' } as any;
const notice = (text: string, planned: boolean) => `<PtSituationElement><SituationNumber>${text}</SituationNumber><Planned>${planned}</Planned><PublishingActions><SummaryText xml:lang="en">${text}</SummaryText></PublishingActions></PtSituationElement>`;
const ask = (cache?: FeedCache) => getDisruptions(env, { planned: true, at: new Date(), lang: 'en', limit: 9 }, cache);
const texts = (r: Awaited<ReturnType<typeof ask>>) => r.disruptions.map((d) => d.text).sort();
let downloads: number;
/** Serves both feeds; `limited` makes the planned one answer 429. */
const serve = (limited = false) => vi.stubGlobal('fetch', async (url: string) => {
  if (url.endsWith('unplanned')) return new Response(notice('incident', false));
  downloads++;
  return limited ? new Response('{}', { status: 429, headers: { 'x-ratelimit-reset': String(Math.floor(Date.now() / 1000) + 600) } }) : new Response(notice('works', true));
});
class Memory implements FeedCache {
  copy?: FeedCopy;
  async get() { return this.copy; }
  async put(_: string, copy: FeedCopy) { this.copy = copy; }
}
beforeEach(() => { forgetFeeds(); downloads = 0; });
afterEach(() => vi.unstubAllGlobals());

it('downloads planned works once, also for simultaneous calls and after a restart', async () => {
  serve();
  const cache = new Memory();
  await Promise.all([ask(cache), ask(cache)]);
  forgetFeeds(); // a restart
  expect(texts(await ask(cache))).toEqual(['incident', 'works']);
  expect(downloads).toBe(1);
});

it('uses the old copy when the limit is reached, and says how old it is', async () => {
  serve(true);
  const cache = new Memory();
  cache.copy = { at: Date.now() - 5 * 3600_000, list: [{ id: '1', planned: true, text: { en: 'old works' } }] };
  const r = await ask(cache);
  expect(texts(r)).toEqual(['incident', 'old works']);
  expect(r.planned_works_as_of).toBeTruthy();
});

it('still gives current incidents without planned works, and waits for the reset', async () => {
  serve(true);
  const r = await ask();
  expect(texts(r)).toEqual(['incident']);
  expect(r.incomplete).toMatch(/Planned works are missing.*resets at/);
  await ask();
  expect(downloads).toBe(1);
});

it('does not fail when the lasting copy is broken', async () => {
  serve();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const broken = { get: async () => { throw new Error('x'); }, put: async () => { throw new Error('y'); } };
  expect(texts(await ask(broken))).toEqual(['incident', 'works']);
  vi.restoreAllMocks();
});

it('keeps the copy in a file for the plugin', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'feeds-'));
  try {
    const cache = new FileCache(join(dir, 'new'));
    expect(await cache.get('planned')).toBeUndefined();
    const copy = { at: 5, list: [{ id: '1', planned: true, text: { de: 'Zürich' } }] };
    await cache.put('planned', copy);
    expect(await cache.get('planned')).toEqual(copy);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

it('puts the well-known stop first when many towns share a name', () => {
  const place = (name: string, match: number, ...modes: string[]) => ({
    Place: { StopPlace: { StopPlaceRef: name, StopPlaceName: { Text: [name] } }, Mode: modes.map((PtMode) => ({ PtMode })) }, Probability: String(match) });
  const rank = (query: string, ...list: any[]) => rankByImportance(parsePlaces({ PlaceResult: list }), query).map((p) => p.name);
  expect(rank('Bellevue', place('Port, Bellevue', 0.769, 'bus'), place('Zürich, Bellevue', 0.762, 'tram', 'bus'), place('Genthod-Bellevue', 0.762, 'rail')))
    .toEqual(['Zürich, Bellevue', 'Genthod-Bellevue', 'Port, Bellevue']);
  // A sure match stays first, and so does a better name that only looks alike.
  expect(rank('Spiez', place('Spiez', 1, 'bus'), place('Spiez, Tram', 0.95, 'tram'))[0]).toBe('Spiez');
  expect(rank('Rathaus', place('Baar, Rathaus', 0.767, 'bus'), place('Bern, Rathausgasse', 0.76, 'tram'))[0]).toBe('Baar, Rathaus');
});

it('names night trains by train number and leaves buses alone', () => {
  const service = (PtMode: string, name: string) => parseService({ Mode: [{ PtMode }], PublishedServiceName: { Text: [name] }, TrainNumber: '18013' }).line;
  expect(service('rail', 'S')).toBe('S 18013');
  expect(service('rail', 'S6')).toBe('S6');
  expect(service('bus', 'B')).toBe('B');
});

it('says occupancy in plain words', () => {
  const level = (FareClass: string, OccupancyLevel: string) => ({ FareClass, OccupancyLevel });
  expect(parseCall({ ExpectedDepartureOccupancy: [level('firstClass', 'manySeatsAvailable'), level('secondClass', 'standingRoomOnly')] }).occupancy)
    .toBe('1st class: many seats free, 2nd class: standing room only');
  expect(parseCall({ ExpectedDepartureOccupancy: [level('firstClass', 'someNewLevel')] }).occupancy).toBe('1st class: some new level');
});

it('splits the copy over several Firestore documents and refuses a half-replaced one', async () => {
  const docs = new Map<string, any>();
  const snap = (id: string) => ({ data: () => docs.get(id) });
  const db: any = {
    collection: () => ({ doc: (id: string) => ({ id, get: async () => snap(id) }) }),
    getAll: async (...refs: any[]) => refs.map((r) => snap(r.id)),
    batch: () => { const sets: [string, any][] = []; return { set: (r: any, v: any) => sets.push([r.id, v]), commit: async () => sets.forEach(([k, v]) => docs.set(k, v)) }; },
  };
  const cache = new FirestoreFeedCache(db, 50);
  expect(await cache.get('planned')).toBeUndefined();
  const copy = { at: 7, list: [{ id: '1', planned: true, text: { de: Array.from({ length: 60 }, (_, i) => `Zürich ${i * 7919}`).join(' ') } }] };
  await cache.put('planned', copy);
  expect(docs.size).toBeGreaterThan(3);
  expect(await cache.get('planned')).toEqual(copy);
  docs.get('planned-1').at = 8;
  expect(await cache.get('planned')).toBeUndefined();
});
