import { afterEach, expect, it, vi } from 'vitest';
import { addFares, fareRequest, parseFares } from '../src/fare';

const product = (cls: string, price: string, name = 'Streckenbillett', id = '125') => `<ns2:TripFareResult><ns2:FromLegIdRef>1</ns2:FromLegIdRef><ns2:ToLegIdRef>1</ns2:ToLegIdRef>
  <ns2:FareProduct><ns2:FareProductId>${id}</ns2:FareProductId><ns2:FareProductName>${name}</ns2:FareProductName><ns2:Price>${price}</ns2:Price><ns2:Currency>CHF</ns2:Currency><ns2:FareClass>${cls}</ns2:FareClass></ns2:FareProduct></ns2:TripFareResult>`;
const wrap = (body: string) => `<?xml version="1.0"?><ns2:OJP xmlns:ns2="http://www.vdv.de/ojp"><ns2:OJPResponse><ns3:ServiceDelivery xmlns:ns3="http://www.siri.org.uk/siri">${body}</ns3:ServiceDelivery></ns2:OJPResponse></ns2:OJP>`;
const reply = (results: string) => wrap(`<ns2:OJPFareDelivery><ns3:Status>true</ns3:Status>${results}</ns2:OJPFareDelivery>`);
const result = (id: string, products: string) => `<ns2:FareResult><ns2:Id>${id}</ns2:Id>${products}</ns2:FareResult>`;
const trip = (id: string, extra = '') => `<Trip><Id>${id}</Id><Leg><Id>1</Id>${extra}</Leg></Trip>`;
const leg = (mode: string) => ({ mode, from: { stop: 'A' }, to: { stop: 'B' } });
const env = { OTD_API_KEY: 'a', OTD_FARE_KEY: 'f' } as any;
/** Answers the request for normal prices and the one for the cheapest offers differently. */
const offers = (normal: string, cheapest: string, status = 200) => vi.stubGlobal('fetch', async (_url: string, init: any) =>
  init.body.includes('NOVA-NoDiscount') ? new Response(normal) : new Response(cheapest, { status }));
const saver = (cls: string, price: string) => product(cls, price, 'Sparbillett', '84004');
const respond = (body: string, status = 200) => { const f = vi.fn(async (_url: string, _init: any) => new Response(body, { status })); vi.stubGlobal('fetch', f); return f; };
afterEach(() => vi.unstubAllGlobals());

it('reads both classes, including the trailing space the service sends', () => {
  const fares = parseFares(reply(result('T1', product('firstClass', '96.00') + product('secondClass ', '56.00'))));
  expect(fares.get('T1')).toEqual({ second_class: 56, first_class: 96, ticket: 'Streckenbillett' });
});

it('asks for normal tickets, and for the Half Fare card only when wanted', () => {
  const full = fareRequest([trip('T1'), trip('T2')], 'full');
  expect(full.match(/<OJPFareRequest>/g)).toHaveLength(2);
  expect(full).toContain('NOVA-NoDiscount');
  expect(full).not.toContain('HTA');
  expect(fareRequest([trip('T1')], 'half_fare')).toContain('<EntitlementProductRef>HTA<');
  expect(fareRequest([trip('T1')], 'child')).toContain('<Age>10</Age>');
});

it('matches prices to trips by ID, and says when a trip has none', async () => {
  const fetch = respond(reply(result('T2', product('secondClass ', '44.00'))));
  const { trips, fare_info } = await addFares(env, [{ legs: [leg('rail')] }, { legs: [leg('rail')] }], [trip('T1'), trip('T2')], 'full');
  expect(trips.map((t: any) => t.fare)).toEqual(['no price available', { second_class: 44, ticket: 'Streckenbillett' }]);
  expect(fare_info.note).toMatch(/abroad/);
  expect(new Headers(fetch.mock.calls[0]![1].headers).get('Authorization')).toBe('Bearer f');
});

it('hides 1st class on buses and flags parts that are not included', async () => {
  respond(reply(result('T1', product('secondClass ', '3.20') + product('firstClass', '9.20')) + result('T2', product('secondClass ', '5.00'))));
  const { trips } = await addFares(env, [{ legs: [leg('bus')] }, { legs: [leg('rail'), leg('bus')] }], [trip('T1'), trip('T2', '<siri:BusSubmode>demandAndResponseBus</siri:BusSubmode>')], 'full');
  expect(trips[0]!.fare).toEqual({ second_class: 3.2, ticket: 'Streckenbillett' });
  expect((trips[1]!.fare as any).note).toMatch(/on-demand bus/);
});

it('treats the "no valid NOVA response" error as no price', async () => {
  respond(wrap(`${' '.repeat(600)}<ns3:ErrorCondition><ns3:OtherError><ns3:ErrorText>There was no valid NOVA response.</ns3:ErrorText></ns3:OtherError></ns3:ErrorCondition>`), 400);
  const { trips, fare_info } = await addFares(env, [{ legs: [leg('rail')] }], [trip('T1')], 'full');
  expect(trips[0]!.fare).toBe('no price available');
  expect(fare_info).not.toHaveProperty('problem');
});

it('keeps the trips when the price service refuses the key', async () => {
  respond('{}', 403);
  const { trips, fare_info } = await addFares(env, [{ legs: [leg('rail')] }], [trip('T1')], 'full');
  expect(trips).toEqual([{ legs: [leg('rail')] }]);
  expect(fare_info.problem).toMatch(/OJPFare.*subscribed/);
});

it('keeps the trips when the price answer breaks off half way', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.stubGlobal('fetch', async () => new Response(new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode('<OJP>')); c.error(new TypeError('terminated')); } })));
  const { trips, fare_info } = await addFares(env, [{ legs: [leg('rail')] }], [trip('T1')], 'full');
  expect(trips).toEqual([{ legs: [leg('rail')] }]);
  expect(fare_info.problem).toMatch(/usable answer/);
  vi.restoreAllMocks();
});

it('shows supersaver prices next to the normal ones, only for classes and trains that have them', async () => {
  const normal = product('firstClass', '96.00') + product('secondClass ', '56.00');
  offers(reply(result('T1', normal) + result('T2', normal)),
    reply(result('T1', product('firstClass', '96.00') + saver('secondClass ', '39.20')) + result('T2', normal)));
  const { trips, fare_info } = await addFares(env, [{ legs: [leg('rail')] }, { legs: [leg('rail')] }], [trip('T1'), trip('T2')], 'full');
  expect(trips.map((t: any) => t.fare)).toEqual([
    { second_class: 56, first_class: 96, ticket: 'Streckenbillett', supersaver: { second_class: 39.2 } },
    { second_class: 56, first_class: 96, ticket: 'Streckenbillett' },
  ]);
  expect(fare_info.note).toMatch(/only on exactly these trains/);
});

it('never passes off a day pass as a supersaver', async () => {
  offers(reply(result('T1', product('secondClass ', '49.00'))), reply(result('T1', product('secondClass ', '19.00', 'Kinder-Tageskarte', '7'))));
  const { trips, fare_info } = await addFares(env, [{ legs: [leg('rail')] }], [trip('T1')], 'child');
  expect(fare_info.note).toMatch(/children's day pass/);
  expect(trips[0]).toMatchObject({ fare: { second_class: 49 } });
  expect((trips[0] as any).fare).not.toHaveProperty('supersaver');
});

it('keeps normal prices when only the supersaver request fails, and says so', async () => {
  offers(reply(result('T1', product('secondClass ', '56.00'))), '{}', 429);
  const { trips, fare_info } = await addFares(env, [{ legs: [leg('rail')] }], [trip('T1')], 'full');
  expect((trips[0] as any).fare.second_class).toBe(56);
  expect(fare_info.note).toMatch(/could not be checked/);
});
