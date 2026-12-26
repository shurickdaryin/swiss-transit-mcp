import type { Env } from './env';
import { ApiError, apiFetch } from './http';
import { prune } from './ojp';
import { toLocal } from './time';

export const OPERATORS = ['SBBP', 'BLSP', 'MBC', 'OeBB', 'RhB', 'SOB', 'SZU', 'THURBO', 'TPF', 'TRN', 'VDBB', 'ZB'] as const;

/** Number in operator_ref ("ojp:78") -> code of the formation service. */
const BY_REF: Record<string, (typeof OPERATORS)[number]> = {
  11: 'SBBP', 29: 'MBC', 33: 'BLSP', 36: 'SOB', 44: 'TRN', 53: 'TPF', 65: 'THURBO', 68: 'OeBB', 72: 'RhB', 73: 'TRN', 78: 'SZU', 82: 'SOB', 86: 'ZB', 153: 'TRN',
};

export function formationOperator(input: string): string {
  const value = input.trim();
  const code = OPERATORS.find((o) => o.toLowerCase() === value.toLowerCase()) ?? BY_REF[value.replace(/^.*:/, '').replace(/^0+/, '')];
  if (!code) throw new ApiError(`Operator "${input}" publishes no coach data. Available: ${OPERATORS.join(', ')}.`);
  return code;
}

const TYPES: Record<string, string> = {
  '1': '1st class', '2': '2nd class', '12': '1st+2nd class', CC: 'couchette', FA: 'family coach', WL: 'sleeping car',
  WR: 'restaurant', W1: 'restaurant+1st class', W2: 'restaurant+2nd class', LK: 'locomotive', D: 'luggage', K: 'classless',
};
const OFFERS: Record<string, string> = {
  BHP: 'wheelchair spaces', BZ: 'business zone', FZ: 'family zone', KW: 'pram area', NF: 'low floor', VH: 'bike hooks', VR: 'bike hooks (reservation required)',
};

/**
 * Decodes the CUS short string, e.g. "@A,F@B[(LK,2:9#NF;VH),(-WR:7)]@C,X": status, type, coach number,
 * offers. Order follows the platform sectors, which is not necessarily the direction of travel.
 */
export function parseShortString(input: string) {
  const coaches: { sector?: string; type: string; number?: string; features?: string[]; closed?: boolean }[] = [];
  let sector: string | undefined;
  for (const token of input.replace(/[[\]()\\\s]/g, '').match(/@[A-Z]|[^,@]+/g) ?? []) {
    if (token[0] === '@') { sector = token[1]; continue; }
    const m = /^([-=>%]*)([A-Z]+\d?|\d{1,2})(?::(\d+))?(?:#(.+))?$/.exec(token);
    // F is filler for empty platform, X is a parked coach of no use to passengers.
    if (!m || m[2] === 'F' || m[2] === 'X') continue;
    coaches.push(prune({
      sector, type: TYPES[m[2]] ?? m[2], number: m[3], closed: m[1].includes('-'),
      features: [...(m[4] ?? '').split(/[;#]/).filter(Boolean).map((o) => OFFERS[o] ?? o), ...(m[1].includes('%') ? ['restaurant unstaffed'] : [])],
    }));
  }
  return coaches;
}

export async function getFormation(env: Env, q: { operator: string; train: string; date: string; stop?: string }) {
  const operator = formationOperator(q.operator);
  const params = new URLSearchParams({ evu: operator, operationDate: q.date, trainNumber: q.train });
  const res = await apiFetch(`https://api.opentransportdata.swiss/formation/v2/formations_stop_based?${params}`,
    env.OTD_FORMATION_KEY || env.OTD_API_KEY, 'Train formation').catch((error: Error) => {
    throw /No realtime formation data/i.test(error.message)
      ? new ApiError(`No coach data for train ${q.train} (${operator}) today. Check the train number and operator; some trains publish none.`) : error;
  });
  return parseFormation(await res.json(), q.stop);
}

export function parseFormation(data: any, stop?: string) {
  const all = (data.formationsAtScheduledStops ?? []).map((f: any) => {
    const s = f.scheduledStop ?? {};
    const raw: string | undefined = f.formationShort?.formationShortString;
    return { coaches: raw ? parseShortString(raw) : [], ...prune({
      stop: s.stopPoint?.name as string, arrival: toLocal(s.stopTime?.arrivalTime), departure: toLocal(s.stopTime?.departureTime),
      platform: s.track,
    }) };
  });
  const wanted = stop?.toLowerCase();
  const stops = wanted ? all.filter((s: any) => s.stop?.toLowerCase().includes(wanted)) : all;
  if (wanted && !stops.length) return { error: `The train does not stop at "${stop}".`, stops: all.map((s: any) => s.stop) };
  if (wanted) return { stops };
  // Without a stop filter, show coaches once and list where the composition changes.
  let last = '';
  return {
    stops: stops.map((s: any) => {
      if (!s.coaches.length) return { ...s, coaches: 'not published for this stop' };
      const key = JSON.stringify(s.coaches.map((c: any) => [c.type, c.number]));
      const same = key === last;
      last = key;
      const { coaches, ...rest } = s;
      return same ? { ...rest, coaches: 'same as previous stop (sectors may differ; ask with stop=)' } : { ...rest, coaches };
    }),
  };
}
