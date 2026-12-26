import type { Env } from './env';
import { ApiError, apiFetch } from './http';
import { ojpEnvelope, parseXml, prune, text } from './ojp';

export const FARE_TYPES = ['full', 'half_fare', 'child'] as const;
export type FareType = (typeof FARE_TYPES)[number];

const LABEL: Record<FareType, string> = {
  full: 'one adult without a travelcard', half_fare: 'one adult with a Half Fare travelcard', child: 'one child aged 6 to 15 without a travelcard',
};

export interface Fare { second_class?: number; first_class?: number; ticket?: string; note?: string }

export function fareRequest(trips: string[], type: FareType): string {
  const now = new Date().toISOString();
  const card = type === 'half_fare'
    ? '<EntitlementProduct><FareAuthorityRef>ch:1:NOVA</FareAuthorityRef><EntitlementProductRef>HTA</EntitlementProductRef><EntitlementProductName>Halbtax-Abonnement</EntitlementProductName></EntitlementProduct>' : '';
  // Without "NoDiscount" the service answers with whatever is cheapest, such as supersaver tickets that may be sold out or a day pass.
  const params = `<Params><FareAuthorityFilter>NOVA-NoDiscount</FareAuthorityFilter><Traveller><Age>${type === 'child' ? 10 : 30}</Age>` +
    `<PassengerCategory>Adult</PassengerCategory><EntitlementProducts>${card}</EntitlementProducts></Traveller></Params>`;
  return ojpEnvelope(trips.map((trip) =>
    `<OJPFareRequest><siri:RequestTimestamp>${now}</siri:RequestTimestamp><TripFareRequest>${trip}</TripFareRequest>${params}</OJPFareRequest>`).join(''), 'de');
}

const list = (x: any): any[] => (x === undefined ? [] : Array.isArray(x) ? x : [x]);

/** Prices by trip ID. Trips without a price are missing. */
export function parseFares(xml: string): Map<string, Fare> {
  const fares = new Map<string, Fare>();
  for (const delivery of list(parseXml(xml)?.OJP?.OJPResponse?.ServiceDelivery?.OJPFareDelivery)) {
    for (const result of list(delivery.FareResult)) {
      const best: Record<string, { price: number; name?: string }> = {};
      for (const p of list(result.TripFareResult).flatMap((r) => list(r.FareProduct))) {
        const price = Number(p.Price);
        const cls = text(p.FareClass)?.trim(); // the service sends "secondClass " with a space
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

/** Adds a price to each trip. A failing fare service must not cost the user the connections. */
export async function addFares<T extends { legs: any[] }>(env: Env, trips: T[], xml: (string | undefined)[], type: FareType) {
  const usable = xml.filter((x): x is string => !!x && !!tripId(x));
  let fares = new Map<string, Fare>();
  let problem: string | undefined;
  if (!usable.length) problem = 'Prices could not be requested for these trips.';
  else {
    try {
      const res = await apiFetch('https://api.opentransportdata.swiss/ojpfare/', env.OTD_FARE_KEY || env.OTD_API_KEY, 'OJPFare (ticket prices)', {
        method: 'POST', body: fareRequest(usable, type), headers: { 'Content-Type': 'application/xml' },
      });
      fares = parseFares(await res.text());
    } catch (error) {
      // This is how the service says that it has no price for any of the trips.
      if (!(error instanceof ApiError)) throw error;
      if (!/no valid NOVA response|No pricable/i.test(error.message)) problem = error.message;
    }
  }
  const priced = trips.map((trip, i) => {
    const { legs, ...rest } = trip;
    const fare = fares.get(tripId(xml[i] ?? ''));
    return { ...rest, ...(problem ? {} : { fare: fare ? completeFare(fare, legs, xml[i]!) : 'no price available' }), legs };
  });
  return {
    trips: priced,
    fare_info: problem ? { problem } : {
      for: LABEL[type], currency: 'CHF, one way',
      note: 'Normal ticket price, not binding. Supersaver tickets or a day pass can be cheaper; check in the SBB app before buying.' +
        (priced.some((t) => typeof t.fare === 'string') ? ' There is usually no price for trips that start or end abroad or have already left.' : ''),
    },
  };
}

function completeFare(fare: Fare, legs: any[], xml: string): Fare {
  const rides = legs.filter((l) => l.from?.stop);
  const { first_class, ...rest } = fare;
  return prune({
    ...rest,
    // Fare networks quote a 1st class price even where the vehicle has none.
    first_class: rides.every((l) => l.mode === 'bus' || l.mode === 'tram') && fare.second_class ? undefined : first_class,
    note: /demandAndResponseBus|internationalCoach/.test(xml) ? 'Does not include the on-demand bus or long-distance coach.' : undefined,
  });
}
