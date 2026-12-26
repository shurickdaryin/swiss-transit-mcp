import data from './ga-data.json';

export type GaStatus = 'free' | 'not covered' | 'check';
export interface GaResult { ga: GaStatus; ga_note?: string }
interface Leg { operatorRef?: string; line?: string; from: string; to: string; fromId?: string; toId?: string }

const operators = data.operators as unknown as Record<string, { name: string; rows: [string, boolean][] }>;

const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Swiss stops have IDs such as ch:1:sloid:3000; foreign ones have UIC numbers or ch:1:sloid:11xxxxx (DE), 12 (AT), 13 (IT), 14 (FR). */
export const isAbroad = (id: string | undefined) => !!id && (!id.startsWith('ch:1:sloid:') || /^ch:1:sloid:1[1-9]\d{5}(:|$)/.test(id));

/**
 * The timetable numbers some operators differently from the GA list. Left: timetable code, right: code in the list.
 * Only pairs where the official operator register or the list itself shows that both are the same company.
 */
const SAME_OPERATOR: Record<string, string> = {
  33: '34', // BLS AG main line; every BLS AG railway row in the list has the same rule
  13600: '136', 13700: '137', 15300: '153', // timetable planning codes of Pilatus, Rigi, transN
  619: '307', // cable car Meiringen-Reuti, listed under Bergbahnen Meiringen-Hasliberg
  L7____: '351', '800693': '353', '8006C5': '353', '8006C4': '353', // SBB GmbH, DB Regio
  sbg034: '354', '81_VVV': '478', 120001: '748', '87_LEX': '426',
};
/** Replacement buses run under their own code; tickets of the replaced operator apply. */
const REPLACEMENT_FOR: Record<string, string> = { 7231: '11', 7230: '34', 7257: '61', 7259: '43', 7252: '22', 7255: '153', 7250: '72', 7251: '78' };

/** "Romanshorn Autoquai" -> "romanshorn", "St. Gallen, Bahnhof" -> "st. gallen" */
function place(name: string): string {
  const town = fold(name).split(',')[0].trim();
  const prefix = /^(st\.?|ste\.?|la|le|les|bad|san|sankt)[ -]/.exec(town)?.[0] ?? '';
  return prefix + town.slice(prefix.length).split(/[ (/]/)[0];
}

const mentions = (text: string, word: string) =>
  word.length > 2 && new RegExp(`(?<![\\p{L}])${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}])`, 'u').test(fold(text));

function namesLeg(row: string, leg: Leg): boolean {
  const number = /^(?:linie|ligne) (\w+)/i.exec(row)?.[1];
  if (number) return number === leg.line;
  const [a, b] = [place(leg.from), place(leg.to)];
  // Both ends must be in the same alternative: "A - B / C - D" says nothing about A - D.
  return a !== b && row.split(/ ?\/ /).some((part) => mentions(part, a) && mentions(part, b));
}

const BORDER = /schweizer grenze|frontiere suisse|territoire suisse|in der schweiz|ch-ufer|schweizer becken/;

const THURBO = '65';

/** Is the GA valid on this leg? Anything the official list does not settle is "check", never a guess. */
export function gaForLeg(leg: Leg): GaResult {
  const code = leg.operatorRef?.replace(/^.*:/, '').replace(/^0+/, '') ?? '';
  if (code === THURBO) { // SBB's regional subsidiary; the list does not name it
    const result = gaForLeg({ ...leg, operatorRef: '11' });
    return result.ga === 'free' ? { ga: 'free', ga_note: 'Thurbo is not named in the official list; treated like its parent company SBB.' } : result;
  }
  const lookup = <T>(table: Record<string, T>, key: string) => (Object.hasOwn(table, key) ? table[key] : undefined);
  const operator = lookup(operators, lookup(SAME_OPERATOR, code) ?? lookup(REPLACEMENT_FOR, code) ?? code);
  if (!operator) return { ga: 'check', ga_note: `Operator ${code || 'unknown'} is not on the official GA list.` };
  const verdict = (yes: boolean): GaStatus => (yes ? 'free' : 'not covered');
  const list = (yes: boolean) => operator.rows.filter(([line, ga]) => line && ga === yes).map(([line]) => line).join('; ');

  const named = operator.rows.filter(([line]) => line && namesLeg(line, leg));
  if (named.length && named.every(([, ga]) => ga === named[0][1])) return { ga: verdict(named[0][1]) };

  const abroad = isAbroad(leg.fromId) || isAbroad(leg.toId);
  const general = operator.rows.find(([line]) => !line);
  const mixed = new Set(operator.rows.map(([, ga]) => ga)).size > 1;
  if (general && !mixed) {
    if (!general[1]) return { ga: 'not covered' };
    return abroad ? { ga: 'check', ga_note: `${operator.name}: GA is valid in Switzerland, but this leg crosses the border.` } : { ga: 'free' };
  }
  if (general) {
    return { ga: 'check', ga_note: general[1]
      ? `${operator.name}: GA is valid except on: ${list(false)}.`
      : `${operator.name}: GA is valid only on: ${list(true)}.` };
  }
  if (!abroad && !mixed && operator.rows.some(([line, ga]) => ga && BORDER.test(fold(line)))) return { ga: 'free' };
  const yes = list(true), no = list(false);
  return { ga: 'check', ga_note: `${operator.name}: ${[yes && `GA valid on: ${yes}`, no && `not valid on: ${no}`].filter(Boolean).join('; ')}.` };
}

export function gaForTrip(legs: { ga?: GaStatus }[]): string | undefined {
  const all = legs.flatMap((l) => l.ga ?? []);
  if (!all.length) return undefined;
  if (all.every((g) => g === 'free')) return 'whole trip free with GA';
  if (all.includes('not covered')) return 'part of the trip is not covered by the GA, see legs';
  return 'some legs need checking, see ga_note';
}

export function gaSource(tripDates: string[]) {
  const outside = tripDates.some((d) => d.slice(0, 10) < data.edition || d.slice(0, 10) > data.until);
  return {
    list: `Alliance SwissPass scope list, edition ${data.edition}`, url: data.source,
    warning: outside ? 'The travel date is outside the period of this list, so GA validity may have changed.' : undefined,
    remark: 'Covers the basic fare in the class of the GA. Seat reservations and surcharges (some panoramic, tourist or night services) cost extra.',
  };
}
