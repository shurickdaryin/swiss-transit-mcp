import { describe, expect, it } from 'vitest';
import { gaForLeg, gaForTrip, gaSource } from '../src/ga';

const leg = (code: string, from: string, to: string, extra = {}) =>
  gaForLeg({ operatorRef: code, from, to, fromId: 'ch:1:sloid:3000', toId: 'ch:1:sloid:3001', ...extra }).ga;

describe('GA validity', () => {
  it('handles operators with one rule for the whole network', () => {
    expect(leg('11', 'Zürich HB', 'Romanshorn')).toBe('free');
    expect(leg('121', 'Zermatt', 'Gornergrat')).toBe('not covered');
  });
  it('does not promise anything beyond the border or for unknown operators', () => {
    expect(leg('11', 'Zürich HB', 'München Hbf', { toId: '8000261' })).toBe('check');
    expect(leg('999999', 'A', 'B')).toBe('check');
    expect(gaForLeg({ from: 'A', to: 'B' }).ga).toBe('check');
    expect(leg('constructor', 'A', 'B')).toBe('check');
  });
  it('recognises foreign bus stops with Swiss-style IDs', () => {
    for (const id of ['1101316', '1200004', '1300146', '1400021']) expect(leg('801', 'A', 'B', { toId: `ch:1:sloid:${id}:0:1` })).toBe('check');
    expect(leg('72', 'Pontresina', 'Tirano', { toId: 'ch:1:sloid:9369' })).toBe('free');
  });
  it('knows operators that the timetable numbers differently', () => {
    expect(leg('ojp:33', 'Bern', 'Spiez')).toBe('free');
    expect(leg('ojp:33', 'Brig', 'Domodossola (I)', { toId: '8301003' })).toBe('check');
    expect(leg('ojp:13600', 'Kriens (Pilatusbahn)', 'Fräkmüntegg')).toBe('not covered');
    expect(leg('ojp:619', 'Meiringen (Luftseilbahn)', 'Hasliberg Reuti (Gondelbahn)')).toBe('free');
    expect(leg('ojp:7231', 'Olten', 'Aarau')).toBe('free');
    expect(leg('ojp:800693', 'Schaffhausen', 'Singen (Hohentwiel)', { toId: '8014586' })).toBe('check');
  });
  it('treats Thurbo like SBB and says so', () => {
    expect(gaForLeg({ operatorRef: 'ojp:65', from: 'Chur', to: 'Landquart' })).toEqual({ ga: 'free', ga_note: expect.stringMatching(/Thurbo/) });
    expect(leg('ojp:65', 'St. Margrethen SG', 'Bregenz', { toId: '8102336' })).toBe('check');
  });
  it('matches named lines, also across the border', () => {
    expect(leg('360', 'Romanshorn Autoquai', 'Friedrichshafen Fähre', { toId: '8014481' })).toBe('free');
    expect(leg('361', 'Rorschach Hafen (See)', 'Lindau Hafen')).toBe('not covered');
    expect(leg('180', 'Uster (See)', 'Maur (See)')).toBe('free');
  });
  it('does not mix up alternatives or guess on mixed operators', () => {
    expect(leg('802', 'Laax GR, Posta', 'Fidaz, Bargis')).toBe('check');
    expect(leg('833', 'St-Imier, gare', 'Chasseral, hôtel')).toBe('not covered');
  });
  it('summarises the trip and warns outside the list period', () => {
    expect(gaForTrip([{ ga: 'free' }, {}, { ga: 'free' }])).toMatch(/whole trip free/);
    expect(gaForTrip([{ ga: 'free' }, { ga: 'check' }])).toMatch(/checking/);
    expect(gaForTrip([{ ga: 'check' }, { ga: 'not covered' }])).toMatch(/not covered/);
    expect(gaForTrip([{}])).toBeUndefined();
    expect(gaSource(['2026-12-27T09:00']).warning).toBeUndefined();
    expect(gaSource(['2027-12-20T09:00']).warning).toBeTruthy();
  });
});
