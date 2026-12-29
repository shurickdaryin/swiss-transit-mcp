import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { getDisruptions } from './disruptions';
import type { Env } from './env';
import type { FeedCache } from './feed-cache';
import { FARE_TYPES, addFares } from './fare';
import { getFormation } from './formation';
import { gaSource } from './ga';
import { ApiError } from './http';
import { type Resolved, esc, findPlaces, ojp, parseStopEvents, parseTripInfo, parseTrips, prune, resolvePlace } from './ojp';
import { localDate, parseTime, toLocal } from './time';

const TIME = 'HH:mm for today, or YYYY-MM-DDTHH:mm. Swiss local time. Default: now.';
const PLACE = 'Stop name ("Zürich HB", "Bern, Zytglogge"), stop ID (ch:1:sloid:…), address, or "lat,lon".';
const language = z.enum(['de', 'fr', 'it', 'en']).default('en').describe('Preferred language for notices; falls back to what the operator published.');
const modes = z.array(z.enum(['rail', 'bus', 'tram', 'water'])).max(4).optional().describe('Only use these modes.');
// Limits, so that one call cannot stop the server or use up the API quota.
const place = z.string().max(200), time = z.string().max(40).optional().describe(TIME);
const annotations = { readOnlyHint: true, openWorldHint: true };

async function answer(run: () => Promise<object>) {
  try {
    return { content: [{ type: 'text' as const, text: JSON.stringify(await run()) }] };
  } catch (error) {
    if (!(error instanceof ApiError)) console.error(error);
    return { isError: true, content: [{ type: 'text' as const, text: error instanceof Error ? error.message : String(error) }] };
  }
}

export function createServer(env: Env, { icons, cache }: { icons?: { src: string; mimeType: string; sizes: string[] }[]; cache?: FeedCache } = {}): McpServer {
  const key = env.OTD_API_KEY;
  const server = new McpServer({ name: 'swiss-transit', title: 'Swiss Public Transport', version: '1.3.1', icons }, {
    instructions:
      'Live Swiss public transport data from opentransportdata.swiss, covering all operators (rail, bus, tram, boat). ' +
      'All times are Swiss local time. delay_min is live data; when it is absent there is no realtime information, which does not mean on time. ' +
      'If an "interpreted" place is marked uncertain, or has alternatives, check it is what the user meant before relying on the result.',
  });

  server.registerTool('find_stops', {
    title: 'Find stops',
    description: 'Find public transport stops by name or near coordinates (nearest first, straight-line distance). Other tools accept names directly, so this is only needed to disambiguate, get IDs, or see what is nearby.',
    annotations,
    inputSchema: {
      query: z.string().max(200).optional().describe('Name or part of it'),
      lat: z.number().min(-90).max(90).optional(), lon: z.number().min(-180).max(180).optional(),
      radius_m: z.number().int().min(50).max(5000).default(800).describe('Search radius for coordinates'),
      types: z.array(z.enum(['stop', 'address', 'poi'])).max(3).default(['stop']).describe('Sights (poi) are found by name; near coordinates the data has hardly any.'),
      limit: z.number().int().min(1).max(20).default(6), language,
    },
  }, (a) => answer(async () => ({
    places: await findPlaces(key, { query: a.query, lat: a.lat, lon: a.lon, radius: a.radius_m, types: a.types, limit: a.limit, separate: true }, a.language),
  })));

  server.registerTool('plan_trip', {
    title: 'Plan a trip',
    description: 'Door-to-door or stop-to-stop connections with live delays, platforms, platform changes, expected occupancy where published, and disruptions on the route. Can also give ticket prices, and tell whether each leg is free with the GA travelcard.',
    annotations,
    inputSchema: {
      from: place.describe(PLACE), to: place.describe(PLACE),
      via: place.optional().describe('One stop to travel through'),
      time,
      arrive_by: z.boolean().default(false).describe('Treat time as latest arrival'),
      results: z.number().int().min(1).max(8).default(4),
      modes, max_transfers: z.number().int().min(0).max(10).optional(),
      fewest_transfers: z.boolean().default(false).describe('Prefer fewer changes over speed'),
      with_bike: z.boolean().default(false).describe('Only services that carry bicycles without restrictions'),
      wheelchair_info: z.boolean().default(false).describe('Show boarding accessibility per stop, and lift faults'),
      ga_check: z.boolean().default(false).describe('Show for each leg whether the Swiss GA travelcard (Generalabonnement) covers it. Set this when the user has a GA or asks about it.'),
      fares: z.enum(FARE_TYPES).optional().describe('Show the normal ticket price of each trip, and the supersaver price where one is left: full (adult), half_fare (adult with a Half Fare travelcard, Halbtax) or child (6 to 15). Set this when the user asks what a trip costs. For a return trip, plan both directions with their own times and add up the two prices. With a GA use ga_check instead. If it is unknown whether they have a Half Fare card, use full and say so.'),
      intermediate_stops: z.boolean().default(false), language,
    },
  }, (a) => answer(async () => {
    const [from, to, via] = await Promise.all([
      resolvePlace(key, a.from, a.language), resolvePlace(key, a.to, a.language),
      a.via ? resolvePlace(key, a.via, a.language, true) : undefined,
    ]);
    const at = parseTime(a.time);
    const depArr = `<DepArrTime>${at}</DepArrTime>`;
    const params = [
      a.modes?.length ? `<ModeAndModeOfOperationFilter><Exclude>false</Exclude>${a.modes.map((m) => `<PtMode>${m}</PtMode>`).join('')}</ModeAndModeOfOperationFilter>` : '',
      a.with_bike ? '<BikeTransport>true</BikeTransport>' : '',
      `<NumberOfResults>${a.results}</NumberOfResults>`,
      '<UseRealtimeData>explanatory</UseRealtimeData>',
      a.max_transfers !== undefined ? `<TransferLimit>${a.max_transfers}</TransferLimit>` : '',
      a.fewest_transfers ? '<OptimisationMethod>minChanges</OptimisationMethod>' : '',
      // Without the stops on the way, the fare service has no price for most trips.
      `<IncludeIntermediateStops>${a.intermediate_stops || !!a.fares}</IncludeIntermediateStops>`,
    ].join('');
    const delivery = await ojp(key, 'Trip',
      `<Origin><PlaceRef>${from.xml}</PlaceRef>${a.arrive_by ? '' : depArr}</Origin>` +
      `<Destination><PlaceRef>${to.xml}</PlaceRef>${a.arrive_by ? depArr : ''}</Destination>` +
      (via ? `<Via><ViaPoint>${via.xml}</ViaPoint></Via>` : '') + `<Params>${params}</Params>`, a.language);
    const { trips: found, disruptions, xml } = parseTrips(delivery, { stops: a.intermediate_stops, access: a.wheelchair_info, ga: a.ga_check },
      { at: toLocal(at)!, arriveBy: a.arrive_by, results: a.results });
    const { trips, fare_info } = a.fares && found.length ? await addFares(env, found, xml, a.fares) : { trips: found, fare_info: undefined };
    return prune({
      interpreted: prune({ from: view(from), to: view(to), via: via && view(via) }),
      trips: trips.length ? trips : 'No connection found for these criteria.', disruptions,
      fare_info,
      ga_source: a.ga_check && trips.length ? prune(gaSource(trips.flatMap((t: { departure?: string }) => t.departure ?? []))) : undefined,
    });
  }));

  server.registerTool('stop_board', {
    title: 'Departures and arrivals',
    description: 'Live departure or arrival board for a stop: line, direction, platform, delay, cancellations.',
    annotations,
    inputSchema: {
      stop: place.describe(PLACE), type: z.enum(['departure', 'arrival']).default('departure'),
      time, limit: z.number().int().min(1).max(40).default(12), modes,
      onward_stops: z.boolean().default(false).describe('List the stops each service calls at next'),
      wheelchair_info: z.boolean().default(false).describe('Show boarding accessibility, and lift faults'), language,
    },
  }, (a) => answer(async () => {
    const stop = await resolvePlace(key, a.stop, a.language, true);
    const delivery = await ojp(key, 'StopEvent',
      `<Location><PlaceRef>${stop.xml}</PlaceRef><DepArrTime>${parseTime(a.time)}</DepArrTime></Location><Params>` +
      (a.modes?.length ? `<ModeFilter><Exclude>false</Exclude>${a.modes.map((m) => `<PtMode>${m}</PtMode>`).join('')}</ModeFilter>` : '') +
      `<NumberOfResults>${a.limit}</NumberOfResults><StopEventType>${a.type}</StopEventType>` +
      `<IncludePreviousCalls>false</IncludePreviousCalls><IncludeOnwardCalls>${a.onward_stops}</IncludeOnwardCalls>` +
      '<UseRealtimeData>explanatory</UseRealtimeData></Params>', a.language);
    const { events, disruptions } = parseStopEvents(delivery, { onward: a.onward_stops, access: a.wheelchair_info, arrivals: a.type === 'arrival' });
    return prune({ stop: view(stop), board: events.length ? events : `No ${a.type}s found.`, disruptions });
  }));

  server.registerTool('track_journey', {
    title: 'Track a train, bus or tram',
    description: 'Follow one specific service: every stop with live times and platforms. Take journey_ref and operating_day from plan_trip or stop_board.',
    annotations,
    inputSchema: {
      journey_ref: z.string().max(200), operating_day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe('Default: today'), language,
    },
  }, (a) => answer(async () => parseTripInfo(await ojp(key, 'TripInfo',
    `<JourneyRef>${esc(a.journey_ref)}</JourneyRef><OperatingDayRef>${a.operating_day ?? localDate()}</OperatingDayRef>` +
    '<Params><UseRealtimeData>explanatory</UseRealtimeData><IncludeCalls>true</IncludeCalls><IncludeService>true</IncludeService></Params>', a.language))));

  server.registerTool('disruptions', {
    title: 'Disruptions',
    description: 'Current disruptions across the Swiss network (line closures, delays, replacement buses, lift faults). Filter by place, line or operator.',
    annotations,
    inputSchema: {
      query: z.string().max(200).optional().describe('Words that must all appear in the notice, e.g. "Olten" or "S3 Basel". Place names work best in the local language.'),
      include_planned: z.boolean().default(false).describe('Also include planned engineering works (refreshed hourly)'),
      time, limit: z.number().int().min(1).max(40).default(10), language,
    },
  }, (a) => answer(() => getDisruptions(env, {
    query: a.query, planned: a.include_planned, at: new Date(parseTime(a.time)), lang: a.language, limit: a.limit,
  }, cache)));

  server.registerTool('train_formation', {
    title: 'Train formation',
    description: 'Coaches in platform-sector order (not necessarily direction of travel): 1st/2nd class, restaurant, family zone, bike hooks, wheelchair and low-floor coaches. Today only. Take train_number from plan_trip or stop_board.',
    annotations,
    inputSchema: {
      train_number: z.string().regex(/^\d{1,6}$/).describe('e.g. 975, not the line name IC6'),
      operator: z.string().max(40).default('SBBP').describe('operator_ref from plan_trip or stop_board, e.g. "ojp:78"; or a code: SBBP = SBB, BLSP = BLS, SZU, THURBO, RhB, SOB, ZB, TPF, TRN, MBC, OeBB, VDBB = Deutsche Bahn in Switzerland'),
      stop: place.optional().describe('Boarding station; gives sectors there'),
    },
  }, (a) => answer(() => getFormation(env, { operator: a.operator, train: a.train_number, date: localDate(), stop: a.stop })));

  return server;
}

const view = (r: Resolved) => (r.alternatives?.length || r.uncertain ? prune({ name: r.label, uncertain: r.uncertain, alternatives: r.alternatives }) : r.label);
