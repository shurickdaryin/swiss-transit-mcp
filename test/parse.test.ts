import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { isAllowedRedirect } from '../src/redirect';
import { parseSiri, selectDisruptions } from '../src/disruptions';
import { formationOperator, parseFormation, parseShortString } from '../src/formation';
import { apiRadius, choosePlace, interleave, limitTrips, nearest, parseService, parseDelivery, parseSituations, parseStopEvents, parseTrips } from '../src/ojp';
import { durationMinutes, parseTime, toLocal } from '../src/time';

// Fixtures are the sample responses published in the opentransportdata.swiss cookbook.
const fixture = (name: string) => readFileSync(`test/fixtures/${name}`, 'utf8');

describe('time', () => {
  it('reads Swiss local time in winter and summer', () => {
    expect(parseTime('2026-12-26T14:05')).toBe('2026-12-26T13:05:00Z');
    expect(parseTime('2026-07-01 14:05')).toBe('2026-07-01T12:05:00Z');
  });
  it('is right on both sides of a DST change', () => {
    expect(parseTime('2026-03-29T01:30')).toBe('2026-03-29T00:30:00Z');
    expect(parseTime('2026-03-29T03:30')).toBe('2026-03-29T01:30:00Z');
    expect(parseTime('2026-10-25T04:00')).toBe('2026-10-25T03:00:00Z');
  });
  it('uses the Swiss date for a bare time, even when UTC is still on the previous day', () => {
    expect(parseTime('00:30', new Date('2026-07-01T22:15:00Z'))).toBe('2026-07-01T22:30:00Z');
  });
  it('accepts offsets and rejects nonsense', () => {
    expect(parseTime('2026-07-01T14:05:00+02:00')).toBe('2026-07-01T12:05:00Z');
    expect(() => parseTime('tomorrow')).toThrow(/Invalid/);
    expect(() => parseTime('2026-02-30T10:00')).toThrow(/Invalid/);
  });
  it('formats', () => {
    expect(toLocal('2025-02-03T08:01:30Z')).toBe('2025-02-03T09:01');
    expect(durationMinutes('PT1H34M')).toBe(94);
  });
});

describe('OJP', () => {
  it('parses a trip', () => {
    const { trips, disruptions } = parseTrips(parseDelivery(fixture('trip.xml'), 'Trip'), { stops: true, access: true });
    expect(trips).toHaveLength(1);
    const [walk, bus, change, train] = trips[0].legs;
    expect(trips[0]).toMatchObject({ departure: '2025-02-03T08:59', transfers: 1, minutes: 77 });
    expect(walk).toMatchObject({ mode: 'foot', to: 'Bern, Bärenpark', minutes: 2, metres: 121 });
    expect(bus).toMatchObject({ line: '12', mode: 'bus', direction: 'Bern, Bahnhof', from: { departure: '2025-02-03T09:01', departure_delay_min: 0 }, to: { platform: 'C' } });
    expect(bus.stops_between).toHaveLength(2);
    expect(change).toMatchObject({ mode: 'transfer', minutes: 6 });
    expect(train).toMatchObject({ from: { platform: '10' }, to: { stop: 'Thun', wheelchair: 'step-free without assistance' } });
    expect(disruptions[0].text).toContain('Liftstörung');
  });
  it('parses a departure board', () => {
    const { events } = parseStopEvents(parseDelivery(fixture('stop-event.xml'), 'StopEvent'), { onward: true, access: false });
    expect(events[0]).toMatchObject({ line: '8', mode: 'tram', direction: 'Zürich, Klusplatz', operating_day: '2025-02-17' });
    expect(events[0]).not.toHaveProperty('cancelled');
    expect(events[0]).not.toHaveProperty('departure_delay_min'); // no realtime must not look like "on time"
  });
  it('reports API errors and tolerates empty results', () => {
    const wrap = (e: string) => `<OJP><OJPResponse><ServiceDelivery><OJPTripDelivery><ErrorCondition>${e}</ErrorCondition></OJPTripDelivery></ServiceDelivery></OJPResponse></OJP>`;
    expect(parseTrips(parseDelivery(wrap('<Code>TRIP_NOTRIPFOUND</Code>'), 'Trip')).trips).toEqual([]);
    expect(() => parseDelivery(wrap('<Code>TRIP_ORIGINUNKNOWN</Code>'), 'Trip')).toThrow(/ORIGINUNKNOWN/);
  });
});

describe('disruptions', async () => {
  const list = await parseSiri([fixture('siri.xml')]);
  const q = { at: new Date('2025-02-04T10:00:00Z'), lang: 'en', limit: 5 };
  it('finds by word, ignoring accents, and falls back to the published language', () => {
    const r = selectDisruptions(list, { ...q, query: 'bern liftstorung' });
    expect(r.total_matching).toBe(1);
    expect(r.disruptions[0].text).toContain('Bahnhof Bern');
  });
  it('gives the same result however the feed is split into chunks', async () => {
    const xml = fixture('siri.xml').repeat(3);
    for (const size of [1, 7, 64, 1000]) {
      const chunks = xml.match(new RegExp(`[^]{1,${size}}`, 'g'))!;
      expect(await parseSiri(chunks)).toEqual([...list, ...list, ...list]);
    }
  });
  it('matches whole words and only valid periods', () => {
    expect(selectDisruptions(list, { ...q, query: 'Ber' }).total_matching).toBe(0);
    expect(selectDisruptions(list, { ...q, at: new Date('2025-03-01T00:00:00Z') }).total_matching).toBe(0);
  });
});

describe('formation', () => {
  it('decodes the short string', () => {
    expect(parseShortString('@A,F@B[(LK,2:9#NF;VH),(-WR:7)]#KW@C,1:5,X')).toEqual([
      { sector: 'B', type: 'locomotive' },
      { sector: 'B', type: '2nd class', number: '9', features: ['low floor', 'bike hooks'] },
      { sector: 'B', type: 'restaurant', number: '7', closed: true, features: ['pram area'] },
      { sector: 'C', type: '1st class', number: '5' },
    ]);
  });
  it('decodes a real SBB train', () => {
    const c = parseShortString('@A,[(1:1#VH;BZ;NF,%W2:4#BHP;NF@B,2:5#BHP;NF,FA):8#KW;NF@C,(1:11#VH;NF,2):18#VH;KW;NF]');
    expect(c.map((x) => `${x.sector}${x.number}`)).toEqual(['A1', 'A4', 'B5', 'B8', 'C11', 'C18']);
    expect(c[1]).toMatchObject({ type: 'restaurant+2nd class', features: ['wheelchair spaces', 'low floor', 'restaurant unstaffed'] });
    expect(c[3]).toMatchObject({ type: 'family coach', features: ['pram area', 'low floor'] });
  });
  it('copes with stops that have no coach data', () => {
    const at = (name: string, raw?: string) => ({ scheduledStop: { stopPoint: { name } }, formationShort: { formationShortString: raw } });
    const { stops } = parseFormation({ formationsAtScheduledStops: [at('Chur'), at('Bern', '@A,2:1'), at('Thun', '@B,2:1')] }) as any;
    expect(stops[0].coaches).toBe('not published for this stop');
    expect(stops[1].coaches).toHaveLength(1);
    expect(stops[2].coaches).toMatch(/^same/);
  });
  it('filters by stop', () => {
    const at = (name: string) => ({ scheduledStop: { stopPoint: { name }, track: '7' }, formationShort: { formationShortString: '@A,2:1' } });
    const data = { formationsAtScheduledStops: [at('Bern'), at('Thun')] };
    expect(parseFormation(data, 'thun').stops).toHaveLength(1);
    expect(parseFormation(data, 'Chur')).toHaveProperty('error');
  });
});

it('only lets Claude and ChatGPT connect', () => {
  expect(isAllowedRedirect('https://chatgpt.com/connector_platform_oauth_redirect')).toBe(true);
  expect(isAllowedRedirect('https://chatgpt.com/connector/oauth/AbC_12-3')).toBe(true);
  expect(isAllowedRedirect('https://chatgpt.com/connector/oauth/a/../../../g/other')).toBe(false);
  expect(isAllowedRedirect('https://chatgpt.com/g/some-gpt')).toBe(false);
  expect(isAllowedRedirect('https://chatgpt.com.evil.example/connector/oauth/x')).toBe(false);
  expect(isAllowedRedirect('https://claude.ai/api/mcp/auth_callback')).toBe(true);
  expect(isAllowedRedirect('https://claude.com/api/mcp/auth_callback')).toBe(true);
  expect(isAllowedRedirect('https://claude.ai/other')).toBe(false);
  expect(isAllowedRedirect('https://claude.ai/api/mcp/auth_callback?next=x')).toBe(false);
  expect(isAllowedRedirect('http://localhost:3118/callback')).toBe(true);
  expect(isAllowedRedirect('https://claude.ai.evil.example/cb')).toBe(false);
  expect(isAllowedRedirect('http://claude.ai/cb')).toBe(false);
});

describe('place matching', () => {
  const p = (name: string, match: number, type = 'stop') => ({ name, match, type });
  it('refuses guesses instead of planning a trip from the wrong place', () => {
    expect(() => choosePlace([p('Grindelwald, Nirggen', 0.216)], 'Xyzzyqq Nirgendwo')).toThrow(/No stop or place matches/);
    expect(() => choosePlace([p('Münchenstein, Hofmatt', 0.591)], 'München Hbf')).toThrow(/Münchenstein/);
    expect(() => choosePlace([], 'x')).toThrow(/No stop/);
  });
  it('accepts good matches and flags doubtful ones', () => {
    expect(choosePlace([p('Zürich HB', 1)], 'Zürich HB').uncertain).toBe(false);
    expect(choosePlace([p('Bundesplatz 3 (Bern)', 0.8, 'address')], 'Bundesplatz 3, Bern').uncertain).toBe(false);
    expect(choosePlace([p('Neuchâtel', 0.8)], 'Neuchatel').uncertain).toBe(false);
    expect(choosePlace([p('Münchenstein', 0.775)], 'München').uncertain).toBe(true);
  });
  it('sorts nearby stops by distance and keeps the railway station', () => {
    const at = (name: string, lat: number, modes: string[]) => ({ name, type: 'stop', lat, lon: 7.4, modes, match: 0.95 });
    const list = [at('c', 46.903, ['bus']), at('Station', 46.905, ['rail']), at('a', 46.901, ['bus']), at('b', 46.902, ['bus'])];
    expect(nearest(list, 46.9, 7.4, 3).map((x) => x.name)).toEqual(['a', 'b', 'Station']);
    expect(nearest(list, 46.9, 7.4, 1).map((x) => x.name)).toEqual(['Station']);
    expect(nearest(list, 46.9, 7.4, 4)[0]).toMatchObject({ distance_m: 111 });
    expect(nearest(list, 46.9, 7.4, 4)[0]).not.toHaveProperty('match');
    expect(nearest(list, 46.9, 7.4, 4, 300).map((x) => x.name)).toEqual(['a', 'b']);
    expect(apiRadius(46.9, 800)).toBeGreaterThan(1180);
  });
});

it('shows lift faults only when accessibility was asked for', () => {
  const context = { Situations: { PtSituation: ['liftFailure', 'constructionWork'].map((AlertCause) => ({
    AlertCause, SituationNumber: '1',
    PublishingActions: { PublishingAction: [{ PassengerInformationAction: [{ TextualContent: [{ SummaryContent: { SummaryText: [AlertCause] } }] }] }] },
  })) } };
  expect(parseSituations(context).map((s) => s.text)).toEqual(['constructionWork']);
  expect(parseSituations(context, true)).toHaveLength(2);
});

it('takes the operator for coach data from operator_ref', () => {
  expect(['ojp:78', 'ojp:11', 'szu', 'BLSP', 'ojp:33'].map(formationOperator)).toEqual(['SZU', 'SBBP', 'SZU', 'BLSP', 'BLSP']);
  expect(() => formationOperator('ojp:849')).toThrow(/no coach data/);
});

it('respects the wanted time and number of results', () => {
  const t = (departure: string, arrival: string, delay?: number) => ({
    departure: `2026-12-26T${departure}`, arrival: `2026-12-26T${arrival}`,
    legs: [{ mode: 'foot', from: 'x' }, { from: { departure, departure_delay_min: delay } }],
  });
  const list = [t('09:33', '13:16'), t('10:05', '13:16'), t('11:05', '14:16')];
  const at = (time: string) => `2026-12-26T${time}`;
  expect(limitTrips(list, { at: at('10:00'), arriveBy: false, results: 1 })).toEqual([list[1]]);
  expect(limitTrips(list, { at: at('13:30'), arriveBy: true, results: 1 })).toEqual([list[1]]);
  expect(limitTrips(list, { at: at('20:00'), arriveBy: false, results: 2 })).toHaveLength(2);
  const delayed = t('09:57', '11:00', 10);
  expect(limitTrips([delayed, ...list], { at: at('10:00'), arriveBy: false, results: 1 })).toEqual([delayed]);
});

it('names trains usefully', () => {
  const s = (name: string, extra = {}) => parseService({ PublishedServiceName: { Text: name }, TrainNumber: '17', Mode: [{ PtMode: 'telecabin' }], ...extra });
  expect(s('EC').line).toBe('EC 17');
  expect(s('IC5').line).toBe('IC5');
  expect(s('S').line).toBe('S');
  expect(s('R48', { ProductCategory: { ShortName: { Text: 'CC' } } }).mode).toBe('rail');
  expect(s('2516').mode).toBe('telecabin');
});

it('merges repeated notices and says which leg they are about', () => {
  const notice = (n: string, t: string) => ({ SituationNumber: n, PublishingActions: { PublishingAction: [{ PassengerInformationAction: [{ TextualContent: [{ SummaryContent: { SummaryText: [t] } }] }] }] } });
  const leg = (line: string, ref: string) => ({ TimedLeg: {
    LegBoard: { StopPointName: { Text: 'A' } }, LegAlight: { StopPointName: { Text: 'B' } },
    Service: { PublishedServiceName: { Text: line }, SituationFullRefs: { SituationFullRef: [{ SituationNumber: ref }] } },
  } });
  const trip = (StartTime: string, line: string, ref: string) => ({ Trip: { StartTime, EndTime: '2026-12-26T12:00:00Z', Leg: [leg(line, ref)] } });
  const delivery = {
    TripResult: [trip('2026-12-26T08:00:00Z', 'IC1', '9'), trip('2026-12-26T09:00:00Z', 'IC2', '1'), trip('2026-12-26T09:30:00Z', 'IC3', '2')],
    TripResponseContext: { Situations: { PtSituation: [notice('1', 'Luggage'), notice('2', 'Luggage'), notice('9', 'Early')] } },
  };
  const opts = { stops: false, access: false };
  expect(parseTrips(delivery, opts, { at: '2026-12-26T10:00', arriveBy: false, results: 5 }).disruptions).toEqual([{ text: 'Luggage', legs: ['IC2 A – B', 'IC3 A – B'] }]);
  expect(parseTrips(delivery, opts).disruptions).toHaveLength(2);
});

it('mixes result types fairly', () => {
  expect(interleave([['a', 'b', 'c'], ['x']])).toEqual(['a', 'x', 'b', 'c']);
  expect(interleave([])).toEqual([]);
});
