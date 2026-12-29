import type { Env } from './env';
import { ApiError, apiFetch } from './http';
import { ojpEnvelope, parseXml, prune, text } from './ojp';

export const FARE_TYPES = ['full', 'half_fare', 'child'] as const;
export type FareType = (typeof FARE_TYPES)[number];

const LABEL: Record<FareType, string> = {
  full: 'one adult without a travelcard', half_fare: 'one adult with a Half Fare travelcard', child: 'one child aged 6 to 15 without a travelcard',
};

interface Prices { second_class?: number; first_class?: number }
export interface Fare extends Prices { ticket?: string; supersaver?: Prices; note?: string }

/** Without "NoDiscount" the service gives the cheapest offer of each class: a supersaver if the train has one left, else a normal ticket or a day pass. */
const FILTER = { normal: 'NOVA-NoDiscount', supersaver: 'ch:1:NOVA' } as const;
type Offer = keyof typeof FILTER;
const SUPERSAVER = '84004';

export function fareRequest(trips: string[], type: FareType, offer: Offer = 'normal'): string {
  const now = new Date().toISOString();
  const card = type === 'half_fare'
    ? '<EntitlementProduct><FareAuthorityRef>ch:1:NOVA</FareAuthorityRef><EntitlementProductRef>HTA</EntitlementProductRef><EntitlementProductName>Halbtax-Abonnement</EntitlementProductName></EntitlementProduct>' : '';
  const params = `<Params><FareAuthorityFilter>${FILTER[offer]}</FareAuthorityFilter><Traveller><Age>${type === 'child' ? 10 : 30}</Age>` +
    `<PassengerCategory>Adult</PassengerCategory><EntitlementProducts>${card}</EntitlementProducts></Traveller></Params>`;
  return ojpEnvelope(trips.map((trip) =>
    `<OJPFareRequest><siri:RequestTimestamp>${now}</siri:RequestTimestamp><TripFareRequest>${trip}</TripFareRequest>${params}</OJPFareRequest>`).join(''), 'de');
}

const list = (x: any): any[] => (x === undefined ? [] : Array.isArray(x) ? x : [x]);

/** Prices by trip ID. Trips without a price are missing. */
export function parseFares(xml: string, offer: Offer = 'normal'): Map<string, Fare> {
  const fares = new Map<string, Fare>();
  for (const delivery of list(parseXml(xml)?.OJP?.OJPResponse?.ServiceDelivery?.OJPFareDelivery)) {
    for (const result of list(delivery.FareResult)) {
      const best: Record<string, { price: number; name?: string }> = {};
      for (const p of list(result.TripFareResult).flatMap((r) => list(r.FareProduct))) {
        const price = Number(p.Price);
        const cls = text(p.FareClass)?.trim(); // the service sends "secondClass " with a space
        if ((String(p.FareProductId) === SUPERSAVER) !== (offer === 'supersaver')) continue;
        if (!cls || p.Currency !== 'CHF' || !(price > 0)) continue;
        if (!best[cls] || price < best[cls].price) best[cls] = { price, name: text(p.FareProductName) };
      }
      const { secondClass: second, firstClass: first } = best;
      if (result.Id && (second || first)) fares.set(String(result.Id), prune({ second_class: second?.price, first_class: first?.price, ticket: second?.name ?? first?.name }));
    }
  }
  return fares;
}

const tripId = (xml: string) => /<Id>([^<]+)<\/Id>/.exec(xml)?.[1] ?? '';

/** Asks for the prices of all trips at once. A failing fare service must not cost the user the connections. */
async function getFares(env: Env, xml: string[], type: FareType, offer: Offer): Promise<{ fares: Map<string, Fare>; problem?: string }> {
  try {
    const res = await apiFetch('https://api.opentransportdata.swiss/ojpfare/', env.OTD_FARE_KEY || env.OTD_API_KEY, 'OJPFare (ticket prices)', {
      method: 'POST', body: fareRequest(xml, type, offer), headers: { 'Content-Type': 'application/xml' },
    });
    return { fares: parseFares(await res.text(), offer) };
  } catch (error) {
    if (!(error instanceof ApiError)) {
      // For example a connection that breaks in the middle of the answer. The name is enough: a message could quote the request.
      console.error('Ticket prices failed:', error instanceof Error ? error.name : typeof error);
      return { fares: new Map(), problem: 'The ticket price service did not give a usable answer. The connections are not affected.' };
    }
    // This is how the service says that it has no price for any of the trips.
    return { fares: new Map(), problem: /no valid NOVA response|No pricable/i.test(error.message) ? undefined : error.message };
  }
}

/** Adds the normal price to each trip, and the supersaver price where the train still has one. */
export async function addFares<T extends { legs: any[] }>(env: Env, trips: T[], xml: (string | undefined)[], type: FareType): Promise<{ trips: (T & { fare?: Fare | string })[]; fare_info: Record<string, string> }> {
  const usable = xml.filter((x): x is string => !!x && !!tripId(x));
  if (!usable.length) return { trips, fare_info: { problem: 'Prices could not be requested for these trips.' } };
  const [normal, saver] = await Promise.all([getFares(env, usable, type, 'normal'), getFares(env, usable, type, 'supersaver')]);
  if (normal.problem) return { trips, fare_info: { problem: normal.problem } };
  const priced = trips.map((trip, i): T & { fare?: Fare | string } => {
    const { legs, ...rest } = trip;
    const id = tripId(xml[i] ?? '');
    const fare = normal.fares.get(id);
    return { ...rest, fare: fare ? completeFare(fare, saver.fares.get(id), legs, xml[i]!) : 'no price available', legs } as unknown as T & { fare: Fare | string }; // legs last, so that the price is read first
  });
  return {
    trips: priced,
    fare_info: {
      for: LABEL[type], currency: 'CHF, one way',
      note: 'Not binding; check in the SBB app before buying. ' +
        (saver.problem ? 'Supersaver prices could not be checked, so cheaper tickets may exist. '
          : 'supersaver is valid only on exactly these trains, and its price can change or sell out; ' +
            (type === 'child' ? 'where it is missing there may still be one, because the service then often offers a children\'s day pass instead. ' : 'where it is missing, none was offered. ')) +
        'A day pass can be cheaper still, above all for return trips.' +
        (priced.some((t) => typeof t.fare === 'string') ? ' There is usually no price for trips that start or end abroad or have already left.' : ''),
    },
  };
}

function completeFare(fare: Fare, saver: Fare | undefined, legs: any[], xml: string): Fare {
  const rides = legs.filter((l) => l.from?.stop);
  // Fare networks quote a 1st class price even where the vehicle has none.
  const no1st = rides.every((l) => l.mode === 'bus' || l.mode === 'tram') && !!fare.second_class;
  const cheaper = (price?: number, than?: number) => (price && (!than || price < than) ? price : undefined);
  const supersaver: Prices = prune({
    second_class: cheaper(saver?.second_class, fare.second_class), first_class: no1st ? undefined : cheaper(saver?.first_class, fare.first_class),
  });
  return prune({
    second_class: fare.second_class, first_class: no1st ? undefined : fare.first_class, ticket: fare.ticket,
    supersaver: Object.keys(supersaver).length ? supersaver : undefined,
    note: /demandAndResponseBus|internationalCoach/.test(xml) ? 'Does not include the on-demand bus or long-distance coach.' : undefined,
  });
}
