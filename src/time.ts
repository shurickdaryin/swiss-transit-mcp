const ZONE = 'Europe/Zurich';

const parts = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONE, hourCycle: 'h23',
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
});

function fields(date: Date): Record<string, string> {
  return Object.fromEntries(parts.formatToParts(date).map((p) => [p.type, p.value]));
}

/** "2026-12-26T14:05" in Swiss local time. */
export function toLocal(iso: string | undefined): string | undefined {
  if (!iso) return undefined;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return undefined;
  const f = fields(date);
  return `${f.year}-${f.month}-${f.day}T${f.hour}:${f.minute}`;
}

export function localDate(date = new Date()): string {
  return toLocal(date.toISOString())!.slice(0, 10);
}

function offsetMs(at: number): number {
  const f = fields(new Date(at));
  return Date.UTC(+f.year, +f.month - 1, +f.day, +f.hour, +f.minute, +f.second) - Math.floor(at / 1000) * 1000;
}

/**
 * Accepts "HH:mm" (today), "YYYY-MM-DDTHH:mm[:ss]" or "YYYY-MM-DD HH:mm" as Swiss local time,
 * or any ISO timestamp with an explicit offset. Returns UTC ISO.
 */
export function parseTime(input: string | undefined, now = new Date()): string {
  if (!input) return now.toISOString().replace(/\.\d+Z$/, 'Z');
  let text = input.trim();
  if (/^\d{1,2}:\d{2}$/.test(text)) text = `${localDate(now)}T${text.padStart(5, '0')}`;
  text = text.replace(' ', 'T');
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(text);
  let ms: number;
  if (m) {
    const wall = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] ?? 0));
    if (new Date(wall).toISOString().slice(0, 16) !== text.slice(0, 16)) throw new Error(`Invalid date/time "${input}"`);
    // Second pass settles the offset when the first guess straddles a DST change.
    ms = wall - offsetMs(wall);
    ms = wall - offsetMs(ms);
  } else if (/T.*(Z|[+-]\d{2}:?\d{2})$/.test(text)) {
    ms = Date.parse(text);
  } else {
    ms = NaN;
  }
  if (Number.isNaN(ms)) throw new Error(`Invalid date/time "${input}". Use HH:mm or YYYY-MM-DDTHH:mm (Swiss local time).`);
  return new Date(ms).toISOString().replace(/\.\d+Z$/, 'Z');
}

/** "PT1H34M" -> 94 */
export function durationMinutes(iso: string | undefined): number | undefined {
  const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:([\d.]+)S)?)?$/.exec(iso ?? '');
  if (!m) return undefined;
  return Math.round(+(m[1] ?? 0) * 1440 + +(m[2] ?? 0) * 60 + +(m[3] ?? 0) + +(m[4] ?? 0) / 60);
}
