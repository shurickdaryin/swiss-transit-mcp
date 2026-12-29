import { XMLParser } from 'fast-xml-parser';
import { gaForLeg, gaForTrip } from './ga';
import { ApiError, apiFetch } from './http';
import names from './operator-names.json';
import { durationMinutes, toLocal } from './time';

const ENDPOINT = 'https://api.opentransportdata.swiss/ojp20';

type Node = any; // Parsed XML: shape is checked by optional access everywhere.

const LISTS = new Set([
  'PlaceResult', 'TripResult', 'StopEventResult', 'Leg', 'LegIntermediate', 'PreviousCall', 'OnwardCall',
  'Attribute', 'Mode', 'PtSituation', 'PublishingAction', 'PassengerInformationAction', 'TextualContent',
  'ErrorCondition', 'SituationFullRef', 'ExpectedDepartureOccupancy',
  'SummaryText', 'ReasonText', 'DescriptionText', 'ConsequenceText', 'RecommendationText', 'DurationText',
]);

export const parseXml = (xml: string): Node => parser.parse(xml);

const parser = new XMLParser({
  removeNSPrefix: true, ignoreAttributes: true, parseTagValue: false, isArray: (name) => LISTS.has(name),
});

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Drops undefined, false, empty strings and empty arrays so answers stay short. */
export function prune<T extends object>(obj: T): T {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined && v !== '' && v !== false && !(Array.isArray(v) && !v.length)),
  ) as T;
}

export function text(node: Node): string | undefined {
  const t = node?.Text ?? node;
  const value = Array.isArray(t) ? t[0] : t;
  return typeof value === 'string' ? value : undefined;
}

export const ojpEnvelope = (requests: string, lang: string) => `<?xml version="1.0" encoding="UTF-8"?>
<OJP xmlns="http://www.vdv.de/ojp" xmlns:siri="http://www.siri.org.uk/siri" version="2.0"><OJPRequest><siri:ServiceRequest>
<siri:ServiceRequestContext><siri:Language>${lang}</siri:Language></siri:ServiceRequestContext>
<siri:RequestTimestamp>${new Date().toISOString()}</siri:RequestTimestamp><siri:RequestorRef>swiss-transit-mcp</siri:RequestorRef>
${requests}
</siri:ServiceRequest></OJPRequest></OJP>`;

export async function ojp(key: string, kind: 'LocationInformation' | 'Trip' | 'StopEvent' | 'TripInfo', body: string, lang: string) {
  const xml = ojpEnvelope(`<OJP${kind}Request><siri:RequestTimestamp>${new Date().toISOString()}</siri:RequestTimestamp>${body}</OJP${kind}Request>`, lang);
  const res = await apiFetch(ENDPOINT, key, 'OJP 2.0', {
    method: 'POST', body: xml, headers: { 'Content-Type': 'application/xml' },
  });
  return parseDelivery(await res.text(), kind);
}

export function parseDelivery(xml: string, kind: string): Node {
  const service = parser.parse(xml)?.OJP?.OJPResponse?.ServiceDelivery;
  const delivery = service?.[`OJP${kind}Delivery`];
  if (!delivery) throw new ApiError(`OJP returned no ${kind} result: ${JSON.stringify(service?.ErrorCondition ?? 'empty response').slice(0, 300)}`);
  if (kind === 'Trip') {
    // The fare service wants each trip back exactly as it was sent.
    const results = (delivery.TripResult ?? []).filter((r: Node) => r.Trip);
    const raw = xml.match(/<Trip>[\s\S]*?<\/Trip>/g) ?? [];
    if (raw.length === results.length) results.forEach((r: Node, i: number) => { r.xml = raw[i]; });
  }
  const error = delivery.ErrorCondition?.[0];
  const hasResult = delivery.PlaceResult || delivery.TripResult || delivery.StopEventResult || delivery.TripInfoResult;
  if (error && !hasResult) {
    const detail = JSON.stringify(error);
    if (/NORESULTS|NOTRIP|NOEVENTS|NO_RESULTS/i.test(detail)) return delivery;
    throw new ApiError(`OJP could not answer: ${detail.slice(0, 300)}`);
  }
  return delivery;
}

// ---------- Places ----------

export interface Place {
  id?: string; name: string; type: string; lat?: number; lon?: number; modes?: string[]; lines?: number; match?: number; distance_m?: number;
}

const STOP_ID = /^(ch:1:sloid:[\w:]+|\d{7})$/;
const COORDS = /^\s*(-?\d{1,2}\.\d+)\s*[,; ]\s*(-?\d{1,3}\.\d+)\s*$/;

export function parsePlaces(delivery: Node): Place[] {
  return (delivery.PlaceResult ?? []).map((r: Node) => {
    const p = r.Place ?? {};
    const id = p.StopPlace?.StopPlaceRef ?? p.StopPoint?.StopPointRef;
    const type = p.StopPlace || p.StopPoint ? 'stop' : p.Address ? 'address' : 'poi';
    const geo = p.GeoPosition;
    return prune({
      lines: (p.Mode ?? []).length, // the API repeats a mode for each kind of service
      id, name: text(p.StopPlace?.StopPlaceName) ?? text(p.Name) ?? '?', type,
      lat: geo && Number(geo.Latitude), lon: geo && Number(geo.Longitude),
      modes: [...new Set((p.Mode ?? []).map((m: Node) => m.PtMode as string))].filter(Boolean) as string[],
      match: r.Probability && Number(r.Probability),
    });
  });
}

/**
 * When a name exists in many towns, the API rates all of them nearly alike and lists "Port, Bellevue" before "Zürich, Bellevue".
 * It gives no measure of importance, so among such stops those with trams or trains come first.
 */
export function rankByImportance(places: Place[], query: string): Place[] {
  const top = places[0]?.match ?? 1;
  if (top >= 0.9) return places; // the API is sure
  const wanted = words(query).split(' ');
  const weight = (p: Place) => {
    const has = words(p.name).split(' ');
    const alike = p.type === 'stop' && (p.match ?? 0) >= top - 0.06 && wanted.every((w) => has.includes(w));
    return alike && p.modes?.some((m) => m === 'tram' || m === 'rail') ? 1 + (p.lines ?? 0) : 0;
  };
  return places.map((p) => ({ p, w: weight(p) })).sort((a, b) => b.w - a.w).map(({ p }) => p);
}

function metresBetween(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = Math.PI / 180;
  const x = (lon2 - lon1) * rad * Math.cos(((lat1 + lat2) / 2) * rad);
  return Math.round(Math.hypot(x, (lat2 - lat1) * rad) * 6_371_000);
}

/** The API measures its circle on a Mercator map: at 47° north, 800 reaches only 540 real metres. */
export const apiRadius = (lat: number, metres: number) => Math.ceil((metres / Math.cos((lat * Math.PI) / 180)) * 1.02);

/** Nearest first. The nearest railway station stays in the list even if many bus stops are closer. */
export function nearest(places: Place[], lat: number, lon: number, limit: number, radius = Infinity): Place[] {
  const sorted = places.filter((p) => p.lat !== undefined && p.lon !== undefined)
    .map(({ match: _score, ...p }) => ({ ...p, distance_m: metresBetween(lat, lon, p.lat!, p.lon!) }))
    .filter((p) => p.distance_m <= radius).sort((a, b) => a.distance_m - b.distance_m);
  const top = sorted.slice(0, limit);
  const isStation = (p: Place) => !!p.modes?.includes('rail');
  const station = sorted.find(isStation);
  return station && !top.some(isStation) ? [...top.slice(0, limit - 1), station] : top;
}

/** First of each list, then second of each, so that no type crowds out another. */
export function interleave<T>(lists: T[][]): T[] {
  return Array.from({ length: Math.max(0, ...lists.map((l) => l.length)) }, (_, i) => lists.flatMap((l) => l.slice(i, i + 1))).flat();
}

export async function findPlaces(
  key: string,
  q: { query?: string; lat?: number; lon?: number; radius?: number; types?: string[]; limit?: number; separate?: boolean }, lang: string,
): Promise<Place[]> {
  const radius = q.radius ?? 800;
  let input: string;
  if (q.lat !== undefined && q.lon !== undefined) {
    const pos = `<siri:Longitude>${q.lon}</siri:Longitude><siri:Latitude>${q.lat}</siri:Latitude>`;
    input = `<GeoRestriction><Circle><Center>${pos}</Center><Radius>${apiRadius(q.lat, radius)}</Radius></Circle></GeoRestriction>`;
  } else if (q.query) {
    input = `<Name>${esc(q.query)}</Name>`;
  } else {
    throw new Error('Give either a name (query) or both lat and lon.');
  }
  const near = q.lat !== undefined && q.lon !== undefined;
  // Ask for many, so the nearest railway station is among them.
  const wanted = near ? 100 : 40; // enough to find the important ones among many of the same name
  // With several types the API favours stops and may drop every sight, so ask for each type on its own.
  const kinds = [...new Set(q.types)]; // one request each, so no repeats
  if (q.separate && kinds.length > 1) {
    const lists = await Promise.all(kinds.map((t) => findPlaces(key, { ...q, types: [t] }, lang)));
    return near ? nearest(lists.flat(), q.lat!, q.lon!, q.limit ?? 5, radius) : interleave(lists).slice(0, q.limit ?? 5);
  }
  const types = (kinds.length ? kinds : ['stop']).map((t) => `<Type>${t}</Type>`).join('');
  const places = parsePlaces(await ojp(key, 'LocationInformation',
    `<InitialInput>${input}</InitialInput><Restrictions>${types}<NumberOfResults>${wanted}</NumberOfResults><IncludePtModes>true</IncludePtModes></Restrictions>`, lang));
  const sorted = near ? nearest(places, q.lat!, q.lon!, q.limit ?? 5, radius) : rankByImportance(places, q.query!).slice(0, q.limit ?? 5);
  return sorted.map(({ lines: _lines, ...p }) => p);
}

export interface Resolved { xml: string; label: string; alternatives?: string[]; uncertain?: boolean }

const words = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/[^\p{L}\d]+/u).filter(Boolean).sort().join(' ');

/** Below this the API is guessing: "München Hbf" gives "Münchenstein, Hofmatt" at 0.59. Real names and typos score 0.74 or more. */
const MIN_MATCH = 0.7;

export function choosePlace(found: Place[], input: string): { best: Place; uncertain: boolean } {
  const best = found.find((p) => p.type === 'stop' && (p.match ?? 0) >= 0.9) ?? found[0];
  if (!best) throw new ApiError(`No stop or place found for "${input}".`);
  const score = best.match ?? 1;
  const sameWords = words(best.name) === words(input);
  if (score < MIN_MATCH && !sameWords) {
    throw new ApiError(`No stop or place matches "${input}". Closest names, probably not what was meant: ${found.slice(0, 3).map((p) => p.name).join('; ')}. ` +
      'Check the spelling, add the town, or for places abroad try the station name used locally or "lat,lon".');
  }
  return { best, uncertain: score < 0.9 && !sameWords };
}

/** Turns a stop name, stop ID or "lat,lon" into a PlaceRef. Falls back to addresses and POIs. */
export async function resolvePlace(key: string, input: string, lang: string, stopsOnly = false): Promise<Resolved> {
  const coords = COORDS.exec(input);
  const geo = (lat: number, lon: number, label: string) => ({
    xml: `<GeoPosition><siri:Longitude>${lon}</siri:Longitude><siri:Latitude>${lat}</siri:Latitude></GeoPosition><Name><Text>${esc(label)}</Text></Name>`,
    label,
  });
  if (coords) return geo(Number(coords[1]), Number(coords[2]), input.trim());
  const stop = (id: string, label: string) => ({ xml: `<StopPlaceRef>${esc(id)}</StopPlaceRef><Name><Text>${esc(label)}</Text></Name>`, label });
  if (STOP_ID.test(input.trim())) {
    // Platform-level IDs (…:7000:5:10) need StopPointRef.
    const id = input.trim();
    return /sloid:\w+:/.test(id)
      ? { xml: `<siri:StopPointRef>${id}</siri:StopPointRef><Name><Text>${id}</Text></Name>`, label: id }
      : stop(id, id);
  }
  // Names of streets and sights also match stops loosely, so rank everything together.
  const found = await findPlaces(key, { query: input, types: stopsOnly ? ['stop'] : ['stop', 'address', 'poi'], limit: 6 }, lang);
  const { best, uncertain } = choosePlace(found, input);
  const ref = best.type === 'stop' && best.id ? stop(best.id, best.name)
    : best.lat !== undefined && best.lon !== undefined ? geo(best.lat, best.lon, best.name) : undefined;
  if (!ref) throw new ApiError(`"${input}" matched "${best.name}", which cannot be routed to. Use a stop name.`);
  const exact = words(best.name) === words(input) || (best.match ?? 0) >= 0.99;
  return exact ? ref : { ...ref, uncertain, alternatives: found.filter((p) => p !== best).slice(0, 3).map((p) => p.name) };
}

// ---------- Calls and services ----------

function moment(node: Node) {
  if (!node) return undefined;
  const planned = node.TimetabledTime as string | undefined;
  const live = node.EstimatedTime as string | undefined;
  const delay = planned && live ? Math.floor((Date.parse(live) - Date.parse(planned)) / 60_000) : undefined;
  return { planned: toLocal(planned ?? live), delay_min: delay };
}

const ACCESS: Record<string, string> = {
  PLATFORM_ACCESS_WITHOUT_ASSISTANCE: 'step-free without assistance',
  PLATFORM_ACCESS_WITH_ASSISTANCE: 'with staff/driver assistance',
  PLATFORM_ACCESS_WITH_ASSISTANCE_WHEN_NOTIFIED: 'with assistance, advance notice required',
  PLATFORM_NOT_WHEELCHAIR_ACCESSIBLE: 'not wheelchair accessible',
  ALTERNATIVE_TRANSPORT: 'alternative transport provided',
};

export function parseCall(raw: Node, opts: { access?: boolean; id?: boolean; brief?: boolean } = {}) {
  const c = raw?.CallAtStop ?? raw ?? {};
  const arr = moment(c.ServiceArrival);
  const dep = moment(c.ServiceDeparture);
  const planned = text(c.PlannedQuay);
  const live = text(c.EstimatedQuay);
  const access = text(c.NameSuffix);
  return prune({
    stop: text(c.StopPointName) ?? '?',
    stop_id: opts.id ? c.StopPointRef : undefined,
    arrival: arr?.planned, arrival_delay_min: arr?.delay_min,
    departure: dep?.planned, departure_delay_min: dep?.delay_min,
    platform: live ?? planned,
    platform_changed_from: live && planned && live !== planned ? planned : undefined,
    wheelchair: opts.access && access ? (ACCESS[access] ?? access) : undefined,
    not_served: c.NotServicedStop === 'true',
    occupancy: opts.brief ? undefined : occupancy(c.ExpectedDepartureOccupancy),
  });
}

const OCCUPANCY: Record<string, string> = {
  empty: 'nearly empty', manySeatsAvailable: 'many seats free', seatsAvailable: 'seats free', fewSeatsAvailable: 'few seats free',
  standingAvailable: 'standing room only', standingRoomOnly: 'standing room only', crushedStandingRoomOnly: 'very crowded, little standing room',
  full: 'full', notAcceptingPassengers: 'not taking passengers',
};

function occupancy(list: Node[] | undefined): string | undefined {
  const parts = (list ?? []).filter((o) => o?.OccupancyLevel && o.OccupancyLevel !== 'unknown')
    .map((o) => `${o.FareClass === 'firstClass' ? '1st class' : o.FareClass === 'secondClass' ? '2nd class' : 'all classes'}: ${OCCUPANCY[o.OccupancyLevel] ?? o.OccupancyLevel.replace(/([A-Z])/g, ' $1').toLowerCase()}`);
  return parts.length ? parts.join(', ') : undefined;
}

function operatorName(ref: string | undefined): string | undefined {
  const code = ref?.replace(/^.*:/, '').replace(/^0+/, '') ?? '';
  return Object.hasOwn(names, code) ? (names as Record<string, string>)[code] : undefined;
}

/** Trains without a line number are known by their train number: "EC" -> "EC 17", and some night trains "S" -> "S 18013". */
function lineName(name: string | undefined, train: string | undefined, rail: boolean): string | undefined {
  return name && train && (/^(IC|ICE|ICN|EC|ECE|EN|IR|NJ|RJ|RJX|TGV)$/.test(name) || (rail && /^[A-Z]{1,4}$/.test(name))) ? `${name} ${train}` : name;
}

export function parseService(s: Node, attributes = false) {
  const mode = s?.Mode?.[0];
  const category = text(s?.ProductCategory?.ShortName) ?? text(mode?.ShortName);
  return prune({
    line: lineName(text(s?.PublishedServiceName) ?? text(s?.PublishedLineName), s?.TrainNumber, mode?.PtMode === 'rail'),
    // The API files cog railways (CC) under cable cars.
    mode: category === 'CC' ? 'rail' : mode?.PtMode as string | undefined,
    category,
    train_number: s?.TrainNumber as string | undefined,
    direction: text(s?.DestinationText),
    operator: attributes ? operatorName(s?.OperatorRef) : undefined,
    operator_ref: s?.OperatorRef as string | undefined,
    journey_ref: s?.JourneyRef as string | undefined,
    operating_day: s?.OperatingDayRef as string | undefined,
    cancelled: s?.Cancelled === 'true',
    extra_service: s?.Unplanned === 'true',
    deviates_from_schedule: s?.Deviation === 'true',
    notes: attributes
      ? (s?.Attribute ?? []).map((a: Node) => text(a.UserText) ?? text(a.Text)).filter((t: string | undefined) => t && !/^TC-/.test(t))
      : undefined,
  });
}

/** Lift faults hang on every service at a station, so they are only shown to those who asked for accessibility. */
export function parseSituations(context: Node, access = false): { ids: string[]; text: string }[] {
  const all: { id: string; text: string }[] = (context?.Situations?.PtSituation ?? []).filter((s: Node) => access || s.AlertCause !== 'liftFailure').map((s: Node) => {
    const contents = (s.PublishingActions?.PublishingAction ?? [])
      .flatMap((a: Node) => a.PassengerInformationAction ?? [])
      .flatMap((a: Node) => a.TextualContent ?? []);
    const pick = (group: string, leaf: string) => {
      const found = contents.map((c: Node) => text(c?.[group]?.[leaf])).filter(Boolean);
      return found.sort((a: string, b: string) => b.length - a.length)[0];
    };
    const texts = [
      pick('SummaryContent', 'SummaryText'), pick('ReasonContent', 'ReasonText'), pick('DescriptionContent', 'DescriptionText'),
      pick('ConsequenceContent', 'ConsequenceText'), pick('RecommendationContent', 'RecommendationText'), pick('DurationContent', 'DurationText'),
    ].filter(Boolean);
    return { id: String(s.SituationNumber ?? ''), text: [...new Set(texts)].join(' ') };
  }).filter((s: { text: string }) => s.text);
  // The same notice is often published under several numbers.
  const byText = new Map<string, string[]>();
  for (const s of all) byText.set(s.text, [...(byText.get(s.text) ?? []), s.id]);
  return [...byText].map(([text, ids]) => ({ ids, text }));
}

/** Numbers of all notices attached anywhere inside a leg. */
function situationRefs(node: Node): string[] {
  if (!node || typeof node !== 'object') return [];
  return Object.entries(node).flatMap(([k, v]) => (k === 'SituationNumber' ? [String(v)] : situationRefs(v)));
}

// ---------- Trips ----------

interface TripOptions { stops: boolean; access: boolean; ga?: boolean }

function parseLeg(leg: Node, opts: TripOptions) {
  if (leg.TimedLeg) {
    const t = leg.TimedLeg;
    const service = parseService(t.Service, true);
    return prune({
      ...service,
      ...(opts.ga ? gaForLeg({
        operatorRef: service.operator_ref, line: service.line,
        from: text(t.LegBoard?.StopPointName) ?? '', to: text(t.LegAlight?.StopPointName) ?? '',
        fromId: t.LegBoard?.StopPointRef, toId: t.LegAlight?.StopPointRef,
      }) : {}),
      from: parseCall(t.LegBoard, { access: opts.access }),
      to: parseCall(t.LegAlight, { access: opts.access }),
      stops_between: opts.stops ? (t.LegIntermediate ?? []).map((c: Node) => parseCall(c, { brief: true })) : undefined,
    });
  }
  const w = leg.TransferLeg ?? leg.ContinuousLeg ?? {};
  return prune({
    mode: leg.TransferLeg ? 'transfer' : (w.Service?.PersonalMode ?? 'walk'),
    from: text(w.LegStart?.Name) ?? '?', to: text(w.LegEnd?.Name) ?? '?',
    minutes: durationMinutes(w.Duration ?? leg.Duration), metres: Number(w.Length) || undefined, // the API often says 0
  });
}

/** The API adds a connection from before the wanted time, or more than asked for. */
export function limitTrips<T extends { departure?: string; arrival?: string; legs?: Node[] }>(trips: T[], q: { at: string; arriveBy: boolean; results: number }): T[] {
  const minute = (local: string | undefined) => Date.parse(`${local}Z`) / 60_000;
  // A late train can still be caught after its planned time.
  const late = (t: T) => Math.max(0, t.legs?.find((l) => l.from?.departure)?.from.departure_delay_min ?? 0);
  const inTime = trips.filter((t) => (q.arriveBy ? minute(t.arrival) <= minute(q.at) : minute(t.departure) + late(t) >= minute(q.at)));
  const kept = inTime.length ? inTime : trips;
  return q.arriveBy ? kept.slice(-q.results) : kept.slice(0, q.results);
}

export function parseTrips(delivery: Node, opts: TripOptions = { stops: false, access: false }, limit?: Parameters<typeof limitTrips>[1]) {
  const affected = new Map<string, Set<string>>();
  const parsed = (delivery.TripResult ?? []).filter((r: Node) => r.Trip).map((r: Node) => {
    const t = r.Trip;
    const legs = (t.Leg ?? []).map((l: Node) => parseLeg(l, opts));
    return { raw: t, xml: r.xml as string | undefined, trip: prune({
      departure: toLocal(t.StartTime), arrival: toLocal(t.EndTime),
      minutes: durationMinutes(t.Duration), transfers: Number(t.Transfers ?? 0),
      cancelled: t.Cancelled === 'true', not_feasible: t.Infeasible === 'true',
      ga: gaForTrip(legs), legs,
    }) };
  });
  const all = parsed.map((p: Node) => p.trip);
  const trips = limit ? limitTrips(all, limit) : all;
  for (const { raw, trip } of parsed) {
    if (!trips.includes(trip)) continue;
    (raw.Leg ?? []).forEach((leg: Node, i: number) => {
      const l = trip.legs[i];
      for (const id of leg.TimedLeg ? situationRefs(leg) : []) {
        if (!affected.has(id)) affected.set(id, new Set());
        affected.get(id)!.add(`${l.line ?? l.mode} ${l.from.stop} – ${l.to.stop}`);
      }
    });
  }
  const disruptions = parseSituations(delivery.TripResponseContext, opts.access).flatMap((s) => {
    const legs = [...new Set(s.ids.flatMap((id) => [...(affected.get(id) ?? [])]))];
    // With trips left out, a notice that no remaining leg refers to belongs to one of those.
    return legs.length || trips.length === all.length ? [prune({ text: s.text, legs })] : [];
  });
  return { trips, disruptions, xml: trips.map((t: Node) => parsed.find((p: Node) => p.trip === t)?.xml as string | undefined) };
}

export function parseStopEvents(delivery: Node, opts: { onward: boolean; access: boolean; arrivals?: boolean } = { onward: false, access: false }) {
  const events = (delivery.StopEventResult ?? []).map((r: Node) => {
    const e = r.StopEvent ?? {};
    return prune({
      ...parseCall(e.ThisCall, { access: opts.access }),
      ...parseService(e.Service),
      origin: opts.arrivals ? text(e.Service?.OriginText)?.replace(/^n\/a$/, '') : undefined,
      onward: opts.onward ? (e.OnwardCall ?? []).map((c: Node) => parseCall(c, { brief: true })) : undefined,
    });
  });
  return { events, disruptions: parseSituations(delivery.StopEventResponseContext, opts.access).map((s) => s.text) };
}

export function parseTripInfo(delivery: Node) {
  const r = Array.isArray(delivery.TripInfoResult) ? delivery.TripInfoResult[0] : delivery.TripInfoResult;
  if (!r) throw new ApiError('Journey not found. It may have ended, or journey_ref and operating_day do not match.');
  return prune({
    ...parseService(r.Service, true),
    stops_passed: (r.PreviousCall ?? []).map((c: Node) => parseCall(c)),
    stops_ahead: (r.OnwardCall ?? []).map((c: Node) => parseCall(c)),
    disruptions: parseSituations(delivery.TripInfoResponseContext).map((s) => s.text),
  });
}
