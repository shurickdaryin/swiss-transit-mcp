import { t as __esmMin } from "./rolldown-runtime.mjs";
import { c as array, f as init_schemas, g as number, l as boolean, o as _enum, x as string } from "./zod.mjs";
import { n as init_mcp, t as McpServer } from "./mcp-sdk2.mjs";
import { n as init_XMLParser, t as XMLParser } from "./xml-parser.mjs";
import { a as operators$1, i as init_ga_data, n as operator_names_default, o as source, r as edition, s as until, t as init_operator_names } from "./data.mjs";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { gunzip, gzip } from "node:zlib";

// src/file-cache.ts
var FileCache;
function init_file_cache() {
	return (init_file_cache = __esmMin((() => {
		/** For the local plugin: holds only the public list of notices, shared by all Claude Code sessions. */
		FileCache = class {
			dir;
			constructor(dir = process.env.CLAUDE_PLUGIN_DATA || join(homedir(), ".cache", "swiss-transit-mcp")) {
				this.dir = dir;
			}
			file = (name) => join(this.dir, `${name}.json.gz`);
			async get(name) {
				const data = await readFile(this.file(name)).catch(() => void 0);
				return data && JSON.parse((await promisify(gunzip)(data)).toString());
			}
			async put(name, copy) {
				await mkdir(this.dir, { recursive: true });
				const temp = `${this.file(name)}.${process.pid}`;
				await writeFile(temp, await promisify(gzip)(JSON.stringify(copy)));
				await rename(temp, this.file(name));
			}
		};
	})))();
}

// src/time.ts
function fields(date) {
	return Object.fromEntries(parts.formatToParts(date).map((p) => [p.type, p.value]));
}
/** "2026-12-26T14:05" in Swiss local time. */
function toLocal(iso) {
	if (!iso) return void 0;
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return void 0;
	const f = fields(date);
	return `${f.year}-${f.month}-${f.day}T${f.hour}:${f.minute}`;
}
function localDate(date = /* @__PURE__ */ new Date()) {
	return toLocal(date.toISOString()).slice(0, 10);
}
function offsetMs(at) {
	const f = fields(new Date(at));
	return Date.UTC(+f.year, +f.month - 1, +f.day, +f.hour, +f.minute, +f.second) - Math.floor(at / 1e3) * 1e3;
}
/**
* Accepts "HH:mm" (today), "YYYY-MM-DDTHH:mm[:ss]" or "YYYY-MM-DD HH:mm" as Swiss local time,
* or any ISO timestamp with an explicit offset. Returns UTC ISO.
*/
function parseTime(input, now = /* @__PURE__ */ new Date()) {
	if (!input) return now.toISOString().replace(/\.\d+Z$/, "Z");
	let text = input.trim();
	if (/^\d{1,2}:\d{2}$/.test(text)) text = `${localDate(now)}T${text.padStart(5, "0")}`;
	text = text.replace(" ", "T");
	const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(text);
	let ms;
	if (m) {
		const wall = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] ?? 0));
		if (new Date(wall).toISOString().slice(0, 16) !== text.slice(0, 16)) throw new Error(`Invalid date/time "${input}"`);
		ms = wall - offsetMs(wall);
		ms = wall - offsetMs(ms);
	} else if (/T.*(Z|[+-]\d{2}:?\d{2})$/.test(text)) ms = Date.parse(text);
	else ms = NaN;
	if (Number.isNaN(ms)) throw new Error(`Invalid date/time "${input}". Use HH:mm or YYYY-MM-DDTHH:mm (Swiss local time).`);
	return new Date(ms).toISOString().replace(/\.\d+Z$/, "Z");
}
/** "PT1H34M" -> 94 */
function durationMinutes(iso) {
	const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:([\d.]+)S)?)?$/.exec(iso ?? "");
	if (!m) return void 0;
	return Math.round(+(m[1] ?? 0) * 1440 + +(m[2] ?? 0) * 60 + +(m[3] ?? 0) + +(m[4] ?? 0) / 60);
}
var parts;
function init_time() {
	return (init_time = __esmMin((() => {
		parts = new Intl.DateTimeFormat("en-CA", {
			timeZone: "Europe/Zurich",
			hourCycle: "h23",
			year: "numeric",
			month: "2-digit",
			day: "2-digit",
			hour: "2-digit",
			minute: "2-digit",
			second: "2-digit"
		});
	})))();
}

// src/http.ts
/** GET/POST against opentransportdata.swiss with errors that tell the user what to fix. */
async function apiFetch(url, key, api, init = {}, timeoutMs = 25e3) {
	if (!key) throw new ApiError(`No API key is configured for ${api}.`);
	const headers = new Headers(init.headers);
	headers.set("Authorization", `Bearer ${key}`);
	headers.set("User-Agent", "swiss-transit-mcp/1.0");
	let res;
	const send = () => fetch(url, {
		...init,
		headers,
		signal: AbortSignal.timeout(timeoutMs)
	});
	try {
		res = await send().catch((error) => {
			if (error?.name === "TimeoutError") throw error;
			return send();
		});
	} catch (error) {
		throw new ApiError(`${api} did not respond: ${error instanceof Error ? error.message : String(error)}`);
	}
	if (res.ok) return res;
	const full = await res.text();
	const body = (/ErrorText>([^<]+)</.exec(full)?.[1] ?? full).slice(0, 300);
	if (res.status === 401 || res.status === 403) throw new ApiError(`${api} rejected the API key (HTTP ${res.status}). The key must be subscribed to this API at https://api-manager.opentransportdata.swiss.`);
	if (res.status === 429) {
		const reset = Number(res.headers.get("x-ratelimit-reset")) * 1e3;
		const known = reset > Date.now() && reset < Date.now() + 9e7;
		const error = new ApiError(`${api} rate limit reached (HTTP 429). ${known ? `It resets at ${toLocal(new Date(reset).toISOString())}.` : "Most limits reset within a minute."}`);
		if (known) error.retryAt = reset;
		throw error;
	}
	throw new ApiError(`${api} returned HTTP ${res.status}: ${body}`);
}
var ApiError;
function init_http() {
	return (init_http = __esmMin((() => {
		init_time();
		ApiError = class extends Error {
			/** Set when a rate limit is reached: asking again before this time is pointless. */
			retryAt;
		};
	})))();
}

// src/disruptions.ts
/** Reads one notice with plain scans; a single notice can be 13 MB, nearly all of it lists of affected stops. */
function parseNotice(block) {
	const cut = block.indexOf("PublishingActions>");
	const header = cut >= 0 ? block.slice(0, cut) : block;
	const one = (tag, src = header) => new RegExp(`<(?:\\w+:)?${tag}\\b[^>]*>([^<]*)<`).exec(src)?.[1];
	const best = {};
	const element = /<(?:\w+:)?(Summary|Reason|Description|Consequence|Recommendation|Duration)Text\b[^>]*?lang="(\w\w)[^"]*"[^>]*>([^<]*)</y;
	for (let at = block.indexOf("Text xml:lang="); at >= 0; at = block.indexOf("Text xml:lang=", at + 1)) {
		element.lastIndex = block.lastIndexOf("<", at);
		const hit = element.exec(block);
		if (!hit) continue;
		const [, kind, lang, raw] = hit;
		const value = unescape(raw).replace(/\s+/g, " ").trim();
		const slot = best[lang.toLowerCase()] ??= {};
		if (value.length > (slot[kind]?.length ?? 0)) slot[kind] = value;
	}
	const text = {};
	for (const [lang, s] of Object.entries(best)) {
		const joined = [
			"Summary",
			"Reason",
			"Description",
			"Consequence",
			"Recommendation",
			"Duration"
		].map((k) => s[k]).filter(Boolean).join(" ");
		if (joined) text[lang] = joined;
	}
	if (!Object.keys(text).length) return void 0;
	const names = /* @__PURE__ */ new Set();
	for (const [, name] of block.slice(0, 5e5).matchAll(/<(?:\w+:)?(?:PlaceName|StopPointName|PublishedLineName)\b[^>]*>([^<]+)</g)) {
		names.add(unescape(name));
		if (names.size >= 300) break;
	}
	const validity = /<(?:\w+:)?ValidityPeriod>([\s\S]*?)<\/(?:\w+:)?ValidityPeriod>/.exec(header)?.[1] ?? "";
	const notice = {
		id: one("SituationNumber") ?? "",
		planned: one("Planned") === "true",
		operator: unescape(/<(?:\w+:)?Source>[\s\S]*?<(?:\w+:)?Name>([^<]*)</.exec(header)?.[1] ?? ""),
		start: one("StartTime", validity),
		end: one("EndTime", validity),
		cause: one("AlertCause"),
		priority: Number(one("Priority")) || void 0,
		text,
		affected: [...names].join(" | ")
	};
	return JSON.parse(JSON.stringify(notice));
}
/** Takes the feed in chunks: the full one is about 145 MB, far more than fits in memory at once. */
async function parseSiri(chunks) {
	const out = [];
	let parts = [];
	let tail = "";
	for await (const chunk of chunks) {
		let rest = chunk;
		while ((tail + rest).includes(CLOSE)) {
			const whole = parts.join("") + rest;
			const from = Math.max(0, whole.length - rest.length - tail.length);
			const close = /<\/(?:\w+:)?PtSituationElement>/g;
			close.lastIndex = Math.max(0, from - 20);
			const hit = close.exec(whole);
			if (!hit) break;
			const start = whole.search(OPEN);
			const notice = start >= 0 && start < hit.index ? parseNotice(whole.slice(start, hit.index)) : void 0;
			if (notice) out.push(notice);
			rest = whole.slice(hit.index + hit[0].length);
			parts = [];
			tail = "";
		}
		parts.push(rest);
		tail = (tail + rest).slice(-19);
	}
	return out;
}
async function load(env, name, cache) {
	const feed = FEEDS[name];
	const fresh = (copy) => copy && copy.at + feed.ttl > Date.now();
	let copy = memory.get(name);
	if (!fresh(copy) && feed.keep && cache) {
		const kept = await cache.get(name).catch((error) => {
			console.error("Reading the kept feed failed", error);
		});
		if (kept && kept.at > (copy?.at ?? 0)) memory.set(name, copy = kept);
	}
	if (copy && fresh(copy)) return copy;
	try {
		const block = blocked.get(name);
		if (block?.retryAt && block.retryAt > Date.now()) throw block;
		const list = await parseSiri((await apiFetch(`https://api.opentransportdata.swiss/la/${feed.path}`, env[feed.key] || env.OTD_API_KEY, `Disruptions (${name})`, {}, 5e4)).body.pipeThrough(new TextDecoderStream()));
		const loaded = {
			at: Date.now(),
			list
		};
		memory.set(name, loaded);
		if (feed.keep && cache) await cache.put(name, loaded).catch((error) => console.error("Keeping the feed failed", error));
		return loaded;
	} catch (error) {
		if (error instanceof ApiError && error.retryAt) blocked.set(name, error);
		if (feed.keep && copy && copy.at + MAX_AGE > Date.now()) return copy;
		throw error;
	}
}
/** Calls that arrive together share one download. */
function shared(env, name, cache) {
	let job = running.get(name);
	if (!job) {
		job = load(env, name, cache).finally(() => running.delete(name));
		running.set(name, job);
	}
	return job;
}
function selectDisruptions(list, q) {
	const words = fold$1(q.query ?? "").split(/[\s,]+/).filter(Boolean);
	const hits = list.filter((d) => {
		if (d.start && Date.parse(d.start) > q.at.getTime()) return false;
		if (d.end && Date.parse(d.end) < q.at.getTime()) return false;
		const all = fold$1([
			...Object.values(d.text),
			d.operator,
			d.affected
		].join(" "));
		return words.every((w) => new RegExp(`(?<![\\p{L}\\d])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\d])`, "u").test(all));
	}).sort((a, b) => (a.priority ?? 9) - (b.priority ?? 9) || (b.start ?? "").localeCompare(a.start ?? ""));
	const pick = (t) => [
		q.lang,
		"en",
		...LANGS
	].map((l) => t[l]).find(Boolean) ?? Object.values(t)[0];
	return {
		total_matching: hits.length,
		disruptions: hits.slice(0, q.limit).map((d) => ({
			text: pick(d.text),
			planned: d.planned,
			since: toLocal(d.start),
			until: toLocal(d.end),
			cause: d.cause,
			operator: d.operator === "oct-sip2" ? void 0 : d.operator
		}))
	};
}
async function getDisruptions(env, q, cache) {
	const [current, planned] = await Promise.allSettled([shared(env, "unplanned"), ...q.planned ? [shared(env, "planned", cache)] : []]);
	if (current.status === "rejected" && planned?.status !== "fulfilled") throw current.reason;
	const why = (r) => r?.status === "rejected" ? r.reason instanceof Error ? r.reason.message : String(r.reason) : void 0;
	const list = [current, planned].flatMap((r) => r?.status === "fulfilled" ? r.value.list : []);
	const missing = [why(current) && `Current incidents are missing: ${why(current)}`, why(planned) && `Planned works are missing: ${why(planned)}`].filter(Boolean);
	const old = planned?.status === "fulfilled" && planned.value.at + 2 * FEEDS.planned.ttl < Date.now();
	return {
		...selectDisruptions(list, q),
		incomplete: missing.length ? missing.join(" ") : void 0,
		planned_works_as_of: old ? toLocal(new Date(planned.value.at).toISOString()) : void 0
	};
}
var LANGS, unescape, OPEN, CLOSE, FEEDS, MAX_AGE, memory, running, blocked, fold$1;
function init_disruptions() {
	return (init_disruptions = __esmMin((() => {
		init_http();
		init_time();
		LANGS = [
			"de",
			"fr",
			"it",
			"en"
		];
		unescape = (s) => s.replace(/&(lt|gt|quot|apos|amp|#\d+|#x[\da-f]+);/gi, (_, e) => e[0] === "#" ? String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : {
			lt: "<",
			gt: ">",
			quot: "\"",
			apos: "'",
			amp: "&"
		}[e.toLowerCase()]);
		OPEN = /<(?:\w+:)?PtSituationElement\b/;
		CLOSE = "PtSituationElement>";
		FEEDS = {
			planned: {
				path: "siri-sx",
				key: "OTD_SIRI_SX_REDUCED_PLAN_KEY",
				ttl: 36e5,
				keep: true
			},
			unplanned: {
				path: "siri-sx-unplanned",
				key: "OTD_SIRI_SX_PLAN_KEY",
				ttl: 6e4,
				keep: false
			}
		};
		/** Planned works change slowly, so an old copy beats none. */
		MAX_AGE = 1728e5;
		memory = /* @__PURE__ */ new Map();
		running = /* @__PURE__ */ new Map();
		blocked = /* @__PURE__ */ new Map();
		fold$1 = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
	})))();
}

// src/ga.ts
/** "Romanshorn Autoquai" -> "romanshorn", "St. Gallen, Bahnhof" -> "st. gallen" */
function place$1(name) {
	const town = fold(name).split(",")[0].trim();
	const prefix = /^(st\.?|ste\.?|la|le|les|bad|san|sankt)[ -]/.exec(town)?.[0] ?? "";
	return prefix + town.slice(prefix.length).split(/[ (/]/)[0];
}
function namesLeg(row, leg) {
	const number = /^(?:linie|ligne) (\w+)/i.exec(row)?.[1];
	if (number) return number === leg.line;
	const [a, b] = [place$1(leg.from), place$1(leg.to)];
	return a !== b && row.split(/ ?\/ /).some((part) => mentions(part, a) && mentions(part, b));
}
/** Is the GA valid on this leg? Anything the official list does not settle is "check", never a guess. */
function gaForLeg(leg) {
	const code = leg.operatorRef?.replace(/^.*:/, "").replace(/^0+/, "") ?? "";
	if (code === THURBO) {
		const result = gaForLeg({
			...leg,
			operatorRef: "11"
		});
		return result.ga === "free" ? {
			ga: "free",
			ga_note: "Thurbo is not named in the official list; treated like its parent company SBB."
		} : result;
	}
	const lookup = (table, key) => Object.hasOwn(table, key) ? table[key] : void 0;
	const operator = lookup(operators, lookup(SAME_OPERATOR, code) ?? lookup(REPLACEMENT_FOR, code) ?? code);
	if (!operator) return {
		ga: "check",
		ga_note: `Operator ${code || "unknown"} is not on the official GA list.`
	};
	const verdict = (yes) => yes ? "free" : "not covered";
	const list = (yes) => operator.rows.filter(([line, ga]) => line && ga === yes).map(([line]) => line).join("; ");
	const named = operator.rows.filter(([line]) => line && namesLeg(line, leg));
	if (named.length && named.every(([, ga]) => ga === named[0][1])) return { ga: verdict(named[0][1]) };
	const abroad = isAbroad(leg.fromId) || isAbroad(leg.toId);
	const general = operator.rows.find(([line]) => !line);
	const mixed = new Set(operator.rows.map(([, ga]) => ga)).size > 1;
	if (general && !mixed) {
		if (!general[1]) return { ga: "not covered" };
		return abroad ? {
			ga: "check",
			ga_note: `${operator.name}: GA is valid in Switzerland, but this leg crosses the border.`
		} : { ga: "free" };
	}
	if (general) return {
		ga: "check",
		ga_note: general[1] ? `${operator.name}: GA is valid except on: ${list(false)}.` : `${operator.name}: GA is valid only on: ${list(true)}.`
	};
	if (!abroad && !mixed && operator.rows.some(([line, ga]) => ga && BORDER.test(fold(line)))) return { ga: "free" };
	const yes = list(true), no = list(false);
	return {
		ga: "check",
		ga_note: `${operator.name}: ${[yes && `GA valid on: ${yes}`, no && `not valid on: ${no}`].filter(Boolean).join("; ")}.`
	};
}
function gaForTrip(legs) {
	const all = legs.flatMap((l) => l.ga ?? []);
	if (!all.length) return void 0;
	if (all.every((g) => g === "free")) return "whole trip free with GA";
	if (all.includes("not covered")) return "part of the trip is not covered by the GA, see legs";
	return "some legs need checking, see ga_note";
}
function gaSource(tripDates) {
	const outside = tripDates.some((d) => d.slice(0, 10) < edition || d.slice(0, 10) > until);
	return {
		list: `Alliance SwissPass scope list, edition ${edition}`,
		url: source,
		warning: outside ? "The travel date is outside the period of this list, so GA validity may have changed." : void 0,
		remark: "Covers the basic fare in the class of the GA. Seat reservations and surcharges (some panoramic, tourist or night services) cost extra."
	};
}
var operators, fold, isAbroad, SAME_OPERATOR, REPLACEMENT_FOR, mentions, BORDER, THURBO;
function init_ga() {
	return (init_ga = __esmMin((() => {
		init_ga_data();
		operators = operators$1;
		fold = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
		/** Swiss stops have IDs such as ch:1:sloid:3000; foreign ones have UIC numbers or ch:1:sloid:11xxxxx (DE), 12 (AT), 13 (IT), 14 (FR). */
		isAbroad = (id) => !!id && (!id.startsWith("ch:1:sloid:") || /^ch:1:sloid:1[1-9]\d{5}(:|$)/.test(id));
		/**
		* The timetable numbers some operators differently from the GA list. Left: timetable code, right: code in the list.
		* Only pairs where the official operator register or the list itself shows that both are the same company.
		*/
		SAME_OPERATOR = {
			33: "34",
			13600: "136",
			13700: "137",
			15300: "153",
			619: "307",
			L7____: "351",
			"800693": "353",
			"8006C5": "353",
			"8006C4": "353",
			sbg034: "354",
			"81_VVV": "478",
			120001: "748",
			"87_LEX": "426"
		};
		/** Replacement buses run under their own code; tickets of the replaced operator apply. */
		REPLACEMENT_FOR = {
			7231: "11",
			7230: "34",
			7257: "61",
			7259: "43",
			7252: "22",
			7255: "153",
			7250: "72",
			7251: "78"
		};
		mentions = (text, word) => word.length > 2 && new RegExp(`(?<![\\p{L}])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}])`, "u").test(fold(text));
		BORDER = /schweizer grenze|frontiere suisse|territoire suisse|in der schweiz|ch-ufer|schweizer becken/;
		THURBO = "65";
	})))();
}

// src/ojp.ts
/** Drops undefined, false, empty strings and empty arrays so answers stay short. */
function prune(obj) {
	return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== void 0 && v !== "" && v !== false && !(Array.isArray(v) && !v.length)));
}
function text(node) {
	const t = node?.Text ?? node;
	const value = Array.isArray(t) ? t[0] : t;
	return typeof value === "string" ? value : void 0;
}
async function ojp(key, kind, body, lang) {
	const xml = ojpEnvelope(`<OJP${kind}Request><siri:RequestTimestamp>${(/* @__PURE__ */ new Date()).toISOString()}</siri:RequestTimestamp>${body}</OJP${kind}Request>`, lang);
	return parseDelivery(await (await apiFetch(ENDPOINT, key, "OJP 2.0", {
		method: "POST",
		body: xml,
		headers: { "Content-Type": "application/xml" }
	})).text(), kind);
}
function parseDelivery(xml, kind) {
	const service = parser.parse(xml)?.OJP?.OJPResponse?.ServiceDelivery;
	const delivery = service?.[`OJP${kind}Delivery`];
	if (!delivery) throw new ApiError(`OJP returned no ${kind} result: ${JSON.stringify(service?.ErrorCondition ?? "empty response").slice(0, 300)}`);
	if (kind === "Trip") {
		const results = (delivery.TripResult ?? []).filter((r) => r.Trip);
		const raw = xml.match(/<Trip>[\s\S]*?<\/Trip>/g) ?? [];
		if (raw.length === results.length) results.forEach((r, i) => {
			r.xml = raw[i];
		});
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
function parsePlaces(delivery) {
	return (delivery.PlaceResult ?? []).map((r) => {
		const p = r.Place ?? {};
		const id = p.StopPlace?.StopPlaceRef ?? p.StopPoint?.StopPointRef;
		const type = p.StopPlace || p.StopPoint ? "stop" : p.Address ? "address" : "poi";
		const geo = p.GeoPosition;
		return prune({
			lines: (p.Mode ?? []).length,
			id,
			name: text(p.StopPlace?.StopPlaceName) ?? text(p.Name) ?? "?",
			type,
			lat: geo && Number(geo.Latitude),
			lon: geo && Number(geo.Longitude),
			modes: [...new Set((p.Mode ?? []).map((m) => m.PtMode))].filter(Boolean),
			match: r.Probability && Number(r.Probability)
		});
	});
}
/**
* When a name exists in many towns, the API rates all of them nearly alike and lists "Port, Bellevue" before "Zürich, Bellevue".
* It gives no measure of importance, so among such stops those with trams or trains come first.
*/
function rankByImportance(places, query) {
	const top = places[0]?.match ?? 1;
	if (top >= .9) return places;
	const wanted = words(query).split(" ");
	const weight = (p) => {
		const has = words(p.name).split(" ");
		return p.type === "stop" && (p.match ?? 0) >= top - .06 && wanted.every((w) => has.includes(w)) && p.modes?.some((m) => m === "tram" || m === "rail") ? 1 + (p.lines ?? 0) : 0;
	};
	return places.map((p) => ({
		p,
		w: weight(p)
	})).sort((a, b) => b.w - a.w).map(({ p }) => p);
}
function metresBetween(lat1, lon1, lat2, lon2) {
	const rad = Math.PI / 180;
	const x = (lon2 - lon1) * rad * Math.cos((lat1 + lat2) / 2 * rad);
	return Math.round(Math.hypot(x, (lat2 - lat1) * rad) * 6371e3);
}
/** Nearest first. The nearest railway station stays in the list even if many bus stops are closer. */
function nearest(places, lat, lon, limit, radius = 1e400) {
	const sorted = places.filter((p) => p.lat !== void 0 && p.lon !== void 0).map(({ match: _score, ...p }) => ({
		...p,
		distance_m: metresBetween(lat, lon, p.lat, p.lon)
	})).filter((p) => p.distance_m <= radius).sort((a, b) => a.distance_m - b.distance_m);
	const top = sorted.slice(0, limit);
	const isStation = (p) => !!p.modes?.includes("rail");
	const station = sorted.find(isStation);
	return station && !top.some(isStation) ? [...top.slice(0, limit - 1), station] : top;
}
/** First of each list, then second of each, so that no type crowds out another. */
function interleave(lists) {
	return Array.from({ length: Math.max(0, ...lists.map((l) => l.length)) }, (_, i) => lists.flatMap((l) => l.slice(i, i + 1))).flat();
}
async function findPlaces(key, q, lang) {
	const radius = q.radius ?? 800;
	let input;
	if (q.lat !== void 0 && q.lon !== void 0) input = `<GeoRestriction><Circle><Center>${`<siri:Longitude>${q.lon}</siri:Longitude><siri:Latitude>${q.lat}</siri:Latitude>`}</Center><Radius>${apiRadius(q.lat, radius)}</Radius></Circle></GeoRestriction>`;
	else if (q.query) input = `<Name>${esc(q.query)}</Name>`;
	else throw new Error("Give either a name (query) or both lat and lon.");
	const near = q.lat !== void 0 && q.lon !== void 0;
	const wanted = near ? 100 : 40;
	const kinds = [...new Set(q.types)];
	if (q.separate && kinds.length > 1) {
		const lists = await Promise.all(kinds.map((t) => findPlaces(key, {
			...q,
			types: [t]
		}, lang)));
		return near ? nearest(lists.flat(), q.lat, q.lon, q.limit ?? 5, radius) : interleave(lists).slice(0, q.limit ?? 5);
	}
	const types = (kinds.length ? kinds : ["stop"]).map((t) => `<Type>${t}</Type>`).join("");
	const places = parsePlaces(await ojp(key, "LocationInformation", `<InitialInput>${input}</InitialInput><Restrictions>${types}<NumberOfResults>${wanted}</NumberOfResults><IncludePtModes>true</IncludePtModes></Restrictions>`, lang));
	return (near ? nearest(places, q.lat, q.lon, q.limit ?? 5, radius) : rankByImportance(places, q.query).slice(0, q.limit ?? 5)).map(({ lines: _lines, ...p }) => p);
}
function choosePlace(found, input) {
	const best = found.find((p) => p.type === "stop" && (p.match ?? 0) >= .9) ?? found[0];
	if (!best) throw new ApiError(`No stop or place found for "${input}".`);
	const score = best.match ?? 1;
	const sameWords = words(best.name) === words(input);
	if (score < MIN_MATCH && !sameWords) throw new ApiError(`No stop or place matches "${input}". Closest names, probably not what was meant: ${found.slice(0, 3).map((p) => p.name).join("; ")}. Check the spelling, add the town, or for places abroad try the station name used locally or "lat,lon".`);
	return {
		best,
		uncertain: score < .9 && !sameWords
	};
}
/** Turns a stop name, stop ID or "lat,lon" into a PlaceRef. Falls back to addresses and POIs. */
async function resolvePlace(key, input, lang, stopsOnly = false) {
	const coords = COORDS.exec(input);
	const geo = (lat, lon, label) => ({
		xml: `<GeoPosition><siri:Longitude>${lon}</siri:Longitude><siri:Latitude>${lat}</siri:Latitude></GeoPosition><Name><Text>${esc(label)}</Text></Name>`,
		label
	});
	if (coords) return geo(Number(coords[1]), Number(coords[2]), input.trim());
	const stop = (id, label) => ({
		xml: `<StopPlaceRef>${esc(id)}</StopPlaceRef><Name><Text>${esc(label)}</Text></Name>`,
		label
	});
	if (STOP_ID.test(input.trim())) {
		const id = input.trim();
		return /sloid:\w+:/.test(id) ? {
			xml: `<siri:StopPointRef>${id}</siri:StopPointRef><Name><Text>${id}</Text></Name>`,
			label: id
		} : stop(id, id);
	}
	const found = await findPlaces(key, {
		query: input,
		types: stopsOnly ? ["stop"] : [
			"stop",
			"address",
			"poi"
		],
		limit: 6
	}, lang);
	const { best, uncertain } = choosePlace(found, input);
	const ref = best.type === "stop" && best.id ? stop(best.id, best.name) : best.lat !== void 0 && best.lon !== void 0 ? geo(best.lat, best.lon, best.name) : void 0;
	if (!ref) throw new ApiError(`"${input}" matched "${best.name}", which cannot be routed to. Use a stop name.`);
	return words(best.name) === words(input) || (best.match ?? 0) >= .99 ? ref : {
		...ref,
		uncertain,
		alternatives: found.filter((p) => p !== best).slice(0, 3).map((p) => p.name)
	};
}
function moment(node) {
	if (!node) return void 0;
	const planned = node.TimetabledTime;
	const live = node.EstimatedTime;
	const delay = planned && live ? Math.floor((Date.parse(live) - Date.parse(planned)) / 6e4) : void 0;
	return {
		planned: toLocal(planned ?? live),
		delay_min: delay
	};
}
function parseCall(raw, opts = {}) {
	const c = raw?.CallAtStop ?? raw ?? {};
	const arr = moment(c.ServiceArrival);
	const dep = moment(c.ServiceDeparture);
	const planned = text(c.PlannedQuay);
	const live = text(c.EstimatedQuay);
	const access = text(c.NameSuffix);
	return prune({
		stop: text(c.StopPointName) ?? "?",
		stop_id: opts.id ? c.StopPointRef : void 0,
		arrival: arr?.planned,
		arrival_delay_min: arr?.delay_min,
		departure: dep?.planned,
		departure_delay_min: dep?.delay_min,
		platform: live ?? planned,
		platform_changed_from: live && planned && live !== planned ? planned : void 0,
		wheelchair: opts.access && access ? ACCESS[access] ?? access : void 0,
		not_served: c.NotServicedStop === "true",
		occupancy: opts.brief ? void 0 : occupancy(c.ExpectedDepartureOccupancy)
	});
}
function occupancy(list) {
	const parts = (list ?? []).filter((o) => o?.OccupancyLevel && o.OccupancyLevel !== "unknown").map((o) => `${o.FareClass === "firstClass" ? "1st class" : o.FareClass === "secondClass" ? "2nd class" : "all classes"}: ${OCCUPANCY[o.OccupancyLevel] ?? o.OccupancyLevel.replace(/([A-Z])/g, " $1").toLowerCase()}`);
	return parts.length ? parts.join(", ") : void 0;
}
function operatorName(ref) {
	const code = ref?.replace(/^.*:/, "").replace(/^0+/, "") ?? "";
	return Object.hasOwn(operator_names_default, code) ? operator_names_default[code] : void 0;
}
/** Trains without a line number are known by their train number: "EC" -> "EC 17", and some night trains "S" -> "S 18013". */
function lineName(name, train, rail) {
	return name && train && (/^(IC|ICE|ICN|EC|ECE|EN|IR|NJ|RJ|RJX|TGV)$/.test(name) || rail && /^[A-Z]{1,4}$/.test(name)) ? `${name} ${train}` : name;
}
function parseService(s, attributes = false) {
	const mode = s?.Mode?.[0];
	const category = text(s?.ProductCategory?.ShortName) ?? text(mode?.ShortName);
	return prune({
		line: lineName(text(s?.PublishedServiceName) ?? text(s?.PublishedLineName), s?.TrainNumber, mode?.PtMode === "rail"),
		mode: category === "CC" ? "rail" : mode?.PtMode,
		category,
		train_number: s?.TrainNumber,
		direction: text(s?.DestinationText),
		operator: attributes ? operatorName(s?.OperatorRef) : void 0,
		operator_ref: s?.OperatorRef,
		journey_ref: s?.JourneyRef,
		operating_day: s?.OperatingDayRef,
		cancelled: s?.Cancelled === "true",
		extra_service: s?.Unplanned === "true",
		deviates_from_schedule: s?.Deviation === "true",
		notes: attributes ? (s?.Attribute ?? []).map((a) => text(a.UserText) ?? text(a.Text)).filter((t) => t && !/^TC-/.test(t)) : void 0
	});
}
/** Lift faults hang on every service at a station, so they are only shown to those who asked for accessibility. */
function parseSituations(context, access = false) {
	const all = (context?.Situations?.PtSituation ?? []).filter((s) => access || s.AlertCause !== "liftFailure").map((s) => {
		const contents = (s.PublishingActions?.PublishingAction ?? []).flatMap((a) => a.PassengerInformationAction ?? []).flatMap((a) => a.TextualContent ?? []);
		const pick = (group, leaf) => {
			return contents.map((c) => text(c?.[group]?.[leaf])).filter(Boolean).sort((a, b) => b.length - a.length)[0];
		};
		const texts = [
			pick("SummaryContent", "SummaryText"),
			pick("ReasonContent", "ReasonText"),
			pick("DescriptionContent", "DescriptionText"),
			pick("ConsequenceContent", "ConsequenceText"),
			pick("RecommendationContent", "RecommendationText"),
			pick("DurationContent", "DurationText")
		].filter(Boolean);
		return {
			id: String(s.SituationNumber ?? ""),
			text: [...new Set(texts)].join(" ")
		};
	}).filter((s) => s.text);
	const byText = /* @__PURE__ */ new Map();
	for (const s of all) byText.set(s.text, [...byText.get(s.text) ?? [], s.id]);
	return [...byText].map(([text, ids]) => ({
		ids,
		text
	}));
}
/** Numbers of all notices attached anywhere inside a leg. */
function situationRefs(node) {
	if (!node || typeof node !== "object") return [];
	return Object.entries(node).flatMap(([k, v]) => k === "SituationNumber" ? [String(v)] : situationRefs(v));
}
function parseLeg(leg, opts) {
	if (leg.TimedLeg) {
		const t = leg.TimedLeg;
		const service = parseService(t.Service, true);
		return prune({
			...service,
			...opts.ga ? gaForLeg({
				operatorRef: service.operator_ref,
				line: service.line,
				from: text(t.LegBoard?.StopPointName) ?? "",
				to: text(t.LegAlight?.StopPointName) ?? "",
				fromId: t.LegBoard?.StopPointRef,
				toId: t.LegAlight?.StopPointRef
			}) : {},
			from: parseCall(t.LegBoard, { access: opts.access }),
			to: parseCall(t.LegAlight, { access: opts.access }),
			stops_between: opts.stops ? (t.LegIntermediate ?? []).map((c) => parseCall(c, { brief: true })) : void 0
		});
	}
	const w = leg.TransferLeg ?? leg.ContinuousLeg ?? {};
	return prune({
		mode: leg.TransferLeg ? "transfer" : w.Service?.PersonalMode ?? "walk",
		from: text(w.LegStart?.Name) ?? "?",
		to: text(w.LegEnd?.Name) ?? "?",
		minutes: durationMinutes(w.Duration ?? leg.Duration),
		metres: Number(w.Length) || void 0
	});
}
/** The API adds a connection from before the wanted time, or more than asked for. */
function limitTrips(trips, q) {
	const minute = (local) => Date.parse(`${local}Z`) / 6e4;
	const late = (t) => Math.max(0, t.legs?.find((l) => l.from?.departure)?.from.departure_delay_min ?? 0);
	const inTime = trips.filter((t) => q.arriveBy ? minute(t.arrival) <= minute(q.at) : minute(t.departure) + late(t) >= minute(q.at));
	const kept = inTime.length ? inTime : trips;
	return q.arriveBy ? kept.slice(-q.results) : kept.slice(0, q.results);
}
function parseTrips(delivery, opts = {
	stops: false,
	access: false
}, limit) {
	const affected = /* @__PURE__ */ new Map();
	const parsed = (delivery.TripResult ?? []).filter((r) => r.Trip).map((r) => {
		const t = r.Trip;
		const legs = (t.Leg ?? []).map((l) => parseLeg(l, opts));
		return {
			raw: t,
			xml: r.xml,
			trip: prune({
				departure: toLocal(t.StartTime),
				arrival: toLocal(t.EndTime),
				minutes: durationMinutes(t.Duration),
				transfers: Number(t.Transfers ?? 0),
				cancelled: t.Cancelled === "true",
				not_feasible: t.Infeasible === "true",
				ga: gaForTrip(legs),
				legs
			})
		};
	});
	const all = parsed.map((p) => p.trip);
	const trips = limit ? limitTrips(all, limit) : all;
	for (const { raw, trip } of parsed) {
		if (!trips.includes(trip)) continue;
		(raw.Leg ?? []).forEach((leg, i) => {
			const l = trip.legs[i];
			for (const id of leg.TimedLeg ? situationRefs(leg) : []) {
				if (!affected.has(id)) affected.set(id, /* @__PURE__ */ new Set());
				affected.get(id).add(`${l.line ?? l.mode} ${l.from.stop} – ${l.to.stop}`);
			}
		});
	}
	return {
		trips,
		disruptions: parseSituations(delivery.TripResponseContext, opts.access).flatMap((s) => {
			const legs = [...new Set(s.ids.flatMap((id) => [...affected.get(id) ?? []]))];
			return legs.length || trips.length === all.length ? [prune({
				text: s.text,
				legs
			})] : [];
		}),
		xml: trips.map((t) => parsed.find((p) => p.trip === t)?.xml)
	};
}
function parseStopEvents(delivery, opts = {
	onward: false,
	access: false
}) {
	return {
		events: (delivery.StopEventResult ?? []).map((r) => {
			const e = r.StopEvent ?? {};
			return prune({
				...parseCall(e.ThisCall, { access: opts.access }),
				...parseService(e.Service),
				origin: opts.arrivals ? text(e.Service?.OriginText)?.replace(/^n\/a$/, "") : void 0,
				onward: opts.onward ? (e.OnwardCall ?? []).map((c) => parseCall(c, { brief: true })) : void 0
			});
		}),
		disruptions: parseSituations(delivery.StopEventResponseContext, opts.access).map((s) => s.text)
	};
}
function parseTripInfo(delivery) {
	const r = Array.isArray(delivery.TripInfoResult) ? delivery.TripInfoResult[0] : delivery.TripInfoResult;
	if (!r) throw new ApiError("Journey not found. It may have ended, or journey_ref and operating_day do not match.");
	return prune({
		...parseService(r.Service, true),
		stops_passed: (r.PreviousCall ?? []).map((c) => parseCall(c)),
		stops_ahead: (r.OnwardCall ?? []).map((c) => parseCall(c)),
		disruptions: parseSituations(delivery.TripInfoResponseContext).map((s) => s.text)
	});
}
var ENDPOINT, LISTS, parseXml, parser, esc, ojpEnvelope, STOP_ID, COORDS, apiRadius, words, MIN_MATCH, ACCESS, OCCUPANCY;
function init_ojp() {
	return (init_ojp = __esmMin((() => {
		init_XMLParser();
		init_ga();
		init_http();
		init_operator_names();
		init_time();
		ENDPOINT = "https://api.opentransportdata.swiss/ojp20";
		LISTS = /* @__PURE__ */ new Set([
			"PlaceResult",
			"TripResult",
			"StopEventResult",
			"Leg",
			"LegIntermediate",
			"PreviousCall",
			"OnwardCall",
			"Attribute",
			"Mode",
			"PtSituation",
			"PublishingAction",
			"PassengerInformationAction",
			"TextualContent",
			"ErrorCondition",
			"SituationFullRef",
			"ExpectedDepartureOccupancy",
			"SummaryText",
			"ReasonText",
			"DescriptionText",
			"ConsequenceText",
			"RecommendationText",
			"DurationText"
		]);
		parseXml = (xml) => parser.parse(xml);
		parser = new XMLParser({
			removeNSPrefix: true,
			ignoreAttributes: true,
			parseTagValue: false,
			isArray: (name) => LISTS.has(name)
		});
		esc = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
		ojpEnvelope = (requests, lang) => `<?xml version="1.0" encoding="UTF-8"?>
<OJP xmlns="http://www.vdv.de/ojp" xmlns:siri="http://www.siri.org.uk/siri" version="2.0"><OJPRequest><siri:ServiceRequest>
<siri:ServiceRequestContext><siri:Language>${lang}</siri:Language></siri:ServiceRequestContext>
<siri:RequestTimestamp>${(/* @__PURE__ */ new Date()).toISOString()}</siri:RequestTimestamp><siri:RequestorRef>swiss-transit-mcp</siri:RequestorRef>
${requests}
</siri:ServiceRequest></OJPRequest></OJP>`;
		STOP_ID = /^(ch:1:sloid:[\w:]+|\d{7})$/;
		COORDS = /^\s*(-?\d{1,2}\.\d+)\s*[,; ]\s*(-?\d{1,3}\.\d+)\s*$/;
		/** The API measures its circle on a Mercator map: at 47° north, 800 reaches only 540 real metres. */
		apiRadius = (lat, metres) => Math.ceil(metres / Math.cos(lat * Math.PI / 180) * 1.02);
		words = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().split(/[^\p{L}\d]+/u).filter(Boolean).sort().join(" ");
		/** Below this the API is guessing: "München Hbf" gives "Münchenstein, Hofmatt" at 0.59. Real names and typos score 0.74 or more. */
		MIN_MATCH = .7;
		ACCESS = {
			PLATFORM_ACCESS_WITHOUT_ASSISTANCE: "step-free without assistance",
			PLATFORM_ACCESS_WITH_ASSISTANCE: "with staff/driver assistance",
			PLATFORM_ACCESS_WITH_ASSISTANCE_WHEN_NOTIFIED: "with assistance, advance notice required",
			PLATFORM_NOT_WHEELCHAIR_ACCESSIBLE: "not wheelchair accessible",
			ALTERNATIVE_TRANSPORT: "alternative transport provided"
		};
		OCCUPANCY = {
			empty: "nearly empty",
			manySeatsAvailable: "many seats free",
			seatsAvailable: "seats free",
			fewSeatsAvailable: "few seats free",
			standingAvailable: "standing room only",
			standingRoomOnly: "standing room only",
			crushedStandingRoomOnly: "very crowded, little standing room",
			full: "full",
			notAcceptingPassengers: "not taking passengers"
		};
	})))();
}

// src/fare.ts
function fareRequest(trips, type, offer = "normal") {
	const now = (/* @__PURE__ */ new Date()).toISOString();
	const card = type === "half_fare" ? "<EntitlementProduct><FareAuthorityRef>ch:1:NOVA</FareAuthorityRef><EntitlementProductRef>HTA</EntitlementProductRef><EntitlementProductName>Halbtax-Abonnement</EntitlementProductName></EntitlementProduct>" : "";
	const params = `<Params><FareAuthorityFilter>${FILTER[offer]}</FareAuthorityFilter><Traveller><Age>${type === "child" ? 10 : 30}</Age><PassengerCategory>Adult</PassengerCategory><EntitlementProducts>${card}</EntitlementProducts></Traveller></Params>`;
	return ojpEnvelope(trips.map((trip) => `<OJPFareRequest><siri:RequestTimestamp>${now}</siri:RequestTimestamp><TripFareRequest>${trip}</TripFareRequest>${params}</OJPFareRequest>`).join(""), "de");
}
/** Prices by trip ID. Trips without a price are missing. */
function parseFares(xml, offer = "normal") {
	const fares = /* @__PURE__ */ new Map();
	for (const delivery of list(parseXml(xml)?.OJP?.OJPResponse?.ServiceDelivery?.OJPFareDelivery)) for (const result of list(delivery.FareResult)) {
		const best = {};
		for (const p of list(result.TripFareResult).flatMap((r) => list(r.FareProduct))) {
			const price = Number(p.Price);
			const cls = text(p.FareClass)?.trim();
			if (String(p.FareProductId) === SUPERSAVER !== (offer === "supersaver")) continue;
			if (!cls || p.Currency !== "CHF" || !(price > 0)) continue;
			if (!best[cls] || price < best[cls].price) best[cls] = {
				price,
				name: text(p.FareProductName)
			};
		}
		const { secondClass: second, firstClass: first } = best;
		if (result.Id && (second || first)) fares.set(String(result.Id), prune({
			second_class: second?.price,
			first_class: first?.price,
			ticket: second?.name ?? first?.name
		}));
	}
	return fares;
}
/** Asks for the prices of all trips at once. A failing fare service must not cost the user the connections. */
async function getFares(env, xml, type, offer) {
	try {
		return { fares: parseFares(await (await apiFetch("https://api.opentransportdata.swiss/ojpfare/", env.OTD_FARE_KEY || env.OTD_API_KEY, "OJPFare (ticket prices)", {
			method: "POST",
			body: fareRequest(xml, type, offer),
			headers: { "Content-Type": "application/xml" }
		})).text(), offer) };
	} catch (error) {
		if (!(error instanceof ApiError)) {
			console.error("Ticket prices failed:", error instanceof Error ? error.name : typeof error);
			return {
				fares: /* @__PURE__ */ new Map(),
				problem: "The ticket price service did not give a usable answer. The connections are not affected."
			};
		}
		return {
			fares: /* @__PURE__ */ new Map(),
			problem: /no valid NOVA response|No pricable/i.test(error.message) ? void 0 : error.message
		};
	}
}
/** Adds the normal price to each trip, and the supersaver price where the train still has one. */
async function addFares(env, trips, xml, type) {
	const usable = xml.filter((x) => !!x && !!tripId(x));
	if (!usable.length) return {
		trips,
		fare_info: { problem: "Prices could not be requested for these trips." }
	};
	const [normal, saver] = await Promise.all([getFares(env, usable, type, "normal"), getFares(env, usable, type, "supersaver")]);
	if (normal.problem) return {
		trips,
		fare_info: { problem: normal.problem }
	};
	const priced = trips.map((trip, i) => {
		const { legs, ...rest } = trip;
		const id = tripId(xml[i] ?? "");
		const fare = normal.fares.get(id);
		return {
			...rest,
			fare: fare ? completeFare(fare, saver.fares.get(id), legs, xml[i]) : "no price available",
			legs
		};
	});
	return {
		trips: priced,
		fare_info: {
			for: LABEL[type],
			currency: "CHF, one way",
			note: "Not binding; check in the SBB app before buying. " + (saver.problem ? "Supersaver prices could not be checked, so cheaper tickets may exist. " : "supersaver is valid only on exactly these trains, and its price can change or sell out; " + (type === "child" ? "where it is missing there may still be one, because the service then often offers a children's day pass instead. " : "where it is missing, none was offered. ")) + "A day pass can be cheaper still, above all for return trips." + (priced.some((t) => typeof t.fare === "string") ? " There is usually no price for trips that start or end abroad or have already left." : "")
		}
	};
}
function completeFare(fare, saver, legs, xml) {
	const no1st = legs.filter((l) => l.from?.stop).every((l) => l.mode === "bus" || l.mode === "tram") && !!fare.second_class;
	const cheaper = (price, than) => price && (!than || price < than) ? price : void 0;
	const supersaver = prune({
		second_class: cheaper(saver?.second_class, fare.second_class),
		first_class: no1st ? void 0 : cheaper(saver?.first_class, fare.first_class)
	});
	return prune({
		second_class: fare.second_class,
		first_class: no1st ? void 0 : fare.first_class,
		ticket: fare.ticket,
		supersaver: Object.keys(supersaver).length ? supersaver : void 0,
		note: /demandAndResponseBus|internationalCoach/.test(xml) ? "Does not include the on-demand bus or long-distance coach." : void 0
	});
}
var FARE_TYPES, LABEL, FILTER, SUPERSAVER, list, tripId;
function init_fare() {
	return (init_fare = __esmMin((() => {
		init_http();
		init_ojp();
		FARE_TYPES = [
			"full",
			"half_fare",
			"child"
		];
		LABEL = {
			full: "one adult without a travelcard",
			half_fare: "one adult with a Half Fare travelcard",
			child: "one child aged 6 to 15 without a travelcard"
		};
		/** Without "NoDiscount" the service gives the cheapest offer of each class: a supersaver if the train has one left, else a normal ticket or a day pass. */
		FILTER = {
			normal: "NOVA-NoDiscount",
			supersaver: "ch:1:NOVA"
		};
		SUPERSAVER = "84004";
		list = (x) => x === void 0 ? [] : Array.isArray(x) ? x : [x];
		tripId = (xml) => /<Id>([^<]+)<\/Id>/.exec(xml)?.[1] ?? "";
	})))();
}

// src/formation.ts
function formationOperator(input) {
	const value = input.trim();
	const code = OPERATORS.find((o) => o.toLowerCase() === value.toLowerCase()) ?? BY_REF[value.replace(/^.*:/, "").replace(/^0+/, "")];
	if (!code) throw new ApiError(`Operator "${input}" publishes no coach data. Available: ${OPERATORS.join(", ")}.`);
	return code;
}
/**
* Decodes the CUS short string, e.g. "@A,F@B[(LK,2:9#NF;VH),(-WR:7)]@C,X": status, type, coach number,
* offers. Order follows the platform sectors, which is not necessarily the direction of travel.
*/
function parseShortString(input) {
	const coaches = [];
	let sector;
	for (const token of input.replace(/[[\]()\\\s]/g, "").match(/@[A-Z]|[^,@]+/g) ?? []) {
		if (token[0] === "@") {
			sector = token[1];
			continue;
		}
		const m = /^([-=>%]*)([A-Z]+\d?|\d{1,2})(?::(\d+))?(?:#(.+))?$/.exec(token);
		if (!m || m[2] === "F" || m[2] === "X") continue;
		coaches.push(prune({
			sector,
			type: TYPES[m[2]] ?? m[2],
			number: m[3],
			closed: m[1].includes("-"),
			features: [...(m[4] ?? "").split(/[;#]/).filter(Boolean).map((o) => OFFERS[o] ?? o), ...m[1].includes("%") ? ["restaurant unstaffed"] : []]
		}));
	}
	return coaches;
}
async function getFormation(env, q) {
	const operator = formationOperator(q.operator);
	const params = new URLSearchParams({
		evu: operator,
		operationDate: q.date,
		trainNumber: q.train
	});
	return parseFormation(await (await apiFetch(`https://api.opentransportdata.swiss/formation/v2/formations_stop_based?${params}`, env.OTD_FORMATION_KEY || env.OTD_API_KEY, "Train formation").catch((error) => {
		throw /No realtime formation data/i.test(error.message) ? new ApiError(`No coach data for train ${q.train} (${operator}) today. Check the train number and operator; some trains publish none.`) : error;
	})).json(), q.stop);
}
function parseFormation(data, stop) {
	const all = (data.formationsAtScheduledStops ?? []).map((f) => {
		const s = f.scheduledStop ?? {};
		const raw = f.formationShort?.formationShortString;
		return {
			coaches: raw ? parseShortString(raw) : [],
			...prune({
				stop: s.stopPoint?.name,
				arrival: toLocal(s.stopTime?.arrivalTime),
				departure: toLocal(s.stopTime?.departureTime),
				platform: s.track
			})
		};
	});
	const wanted = stop?.toLowerCase();
	const stops = wanted ? all.filter((s) => s.stop?.toLowerCase().includes(wanted)) : all;
	if (wanted && !stops.length) return {
		error: `The train does not stop at "${stop}".`,
		stops: all.map((s) => s.stop)
	};
	if (wanted) return { stops };
	let last = "";
	return { stops: stops.map((s) => {
		if (!s.coaches.length) return {
			...s,
			coaches: "not published for this stop"
		};
		const key = JSON.stringify(s.coaches.map((c) => [c.type, c.number]));
		const same = key === last;
		last = key;
		const { coaches, ...rest } = s;
		return same ? {
			...rest,
			coaches: "same as previous stop (sectors may differ; ask with stop=)"
		} : {
			...rest,
			coaches
		};
	}) };
}
var OPERATORS, BY_REF, TYPES, OFFERS;
function init_formation() {
	return (init_formation = __esmMin((() => {
		init_http();
		init_ojp();
		init_time();
		OPERATORS = [
			"SBBP",
			"BLSP",
			"MBC",
			"OeBB",
			"RhB",
			"SOB",
			"SZU",
			"THURBO",
			"TPF",
			"TRN",
			"VDBB",
			"ZB"
		];
		/** Number in operator_ref ("ojp:78") -> code of the formation service. */
		BY_REF = {
			11: "SBBP",
			29: "MBC",
			33: "BLSP",
			36: "SOB",
			44: "TRN",
			53: "TPF",
			65: "THURBO",
			68: "OeBB",
			72: "RhB",
			73: "TRN",
			78: "SZU",
			82: "SOB",
			86: "ZB",
			153: "TRN"
		};
		TYPES = {
			"1": "1st class",
			"2": "2nd class",
			"12": "1st+2nd class",
			CC: "couchette",
			FA: "family coach",
			WL: "sleeping car",
			WR: "restaurant",
			W1: "restaurant+1st class",
			W2: "restaurant+2nd class",
			LK: "locomotive",
			D: "luggage",
			K: "classless"
		};
		OFFERS = {
			BHP: "wheelchair spaces",
			BZ: "business zone",
			FZ: "family zone",
			KW: "pram area",
			NF: "low floor",
			VH: "bike hooks",
			VR: "bike hooks (reservation required)"
		};
	})))();
}

// src/tools.ts
async function answer(run) {
	try {
		return { content: [{
			type: "text",
			text: JSON.stringify(await run())
		}] };
	} catch (error) {
		if (!(error instanceof ApiError)) console.error(error);
		return {
			isError: true,
			content: [{
				type: "text",
				text: error instanceof Error ? error.message : String(error)
			}]
		};
	}
}
function createServer(env, { icons, cache } = {}) {
	const key = env.OTD_API_KEY;
	const server = new McpServer({
		name: "swiss-transit",
		title: "Swiss Public Transport",
		version: "1.3.1",
		icons
	}, { instructions: "Live Swiss public transport data from opentransportdata.swiss, covering all operators (rail, bus, tram, boat). All times are Swiss local time. delay_min is live data; when it is absent there is no realtime information, which does not mean on time. If an \"interpreted\" place is marked uncertain, or has alternatives, check it is what the user meant before relying on the result." });
	server.registerTool("find_stops", {
		title: "Find stops",
		description: "Find public transport stops by name or near coordinates (nearest first, straight-line distance). Other tools accept names directly, so this is only needed to disambiguate, get IDs, or see what is nearby.",
		annotations,
		inputSchema: {
			query: string().max(200).optional().describe("Name or part of it"),
			lat: number().min(-90).max(90).optional(),
			lon: number().min(-180).max(180).optional(),
			radius_m: number().int().min(50).max(5e3).default(800).describe("Search radius for coordinates"),
			types: array(_enum([
				"stop",
				"address",
				"poi"
			])).max(3).default(["stop"]).describe("Sights (poi) are found by name; near coordinates the data has hardly any."),
			limit: number().int().min(1).max(20).default(6),
			language
		}
	}, (a) => answer(async () => ({ places: await findPlaces(key, {
		query: a.query,
		lat: a.lat,
		lon: a.lon,
		radius: a.radius_m,
		types: a.types,
		limit: a.limit,
		separate: true
	}, a.language) })));
	server.registerTool("plan_trip", {
		title: "Plan a trip",
		description: "Door-to-door or stop-to-stop connections with live delays, platforms, platform changes, expected occupancy where published, and disruptions on the route. Can also give ticket prices, and tell whether each leg is free with the GA travelcard.",
		annotations,
		inputSchema: {
			from: place.describe(PLACE),
			to: place.describe(PLACE),
			via: place.optional().describe("One stop to travel through"),
			time,
			arrive_by: boolean().default(false).describe("Treat time as latest arrival"),
			results: number().int().min(1).max(8).default(4),
			modes,
			max_transfers: number().int().min(0).max(10).optional(),
			fewest_transfers: boolean().default(false).describe("Prefer fewer changes over speed"),
			with_bike: boolean().default(false).describe("Only services that carry bicycles without restrictions"),
			wheelchair_info: boolean().default(false).describe("Show boarding accessibility per stop, and lift faults"),
			ga_check: boolean().default(false).describe("Show for each leg whether the Swiss GA travelcard (Generalabonnement) covers it. Set this when the user has a GA or asks about it."),
			fares: _enum(FARE_TYPES).optional().describe("Show the normal ticket price of each trip, and the supersaver price where one is left: full (adult), half_fare (adult with a Half Fare travelcard, Halbtax) or child (6 to 15). Set this when the user asks what a trip costs. For a return trip, plan both directions with their own times and add up the two prices. With a GA use ga_check instead. If it is unknown whether they have a Half Fare card, use full and say so."),
			intermediate_stops: boolean().default(false),
			language
		}
	}, (a) => answer(async () => {
		const [from, to, via] = await Promise.all([
			resolvePlace(key, a.from, a.language),
			resolvePlace(key, a.to, a.language),
			a.via ? resolvePlace(key, a.via, a.language, true) : void 0
		]);
		const at = parseTime(a.time);
		const depArr = `<DepArrTime>${at}</DepArrTime>`;
		const params = [
			a.modes?.length ? `<ModeAndModeOfOperationFilter><Exclude>false</Exclude>${a.modes.map((m) => `<PtMode>${m}</PtMode>`).join("")}</ModeAndModeOfOperationFilter>` : "",
			a.with_bike ? "<BikeTransport>true</BikeTransport>" : "",
			`<NumberOfResults>${a.results}</NumberOfResults>`,
			"<UseRealtimeData>explanatory</UseRealtimeData>",
			a.max_transfers !== void 0 ? `<TransferLimit>${a.max_transfers}</TransferLimit>` : "",
			a.fewest_transfers ? "<OptimisationMethod>minChanges</OptimisationMethod>" : "",
			`<IncludeIntermediateStops>${a.intermediate_stops || !!a.fares}</IncludeIntermediateStops>`
		].join("");
		const delivery = await ojp(key, "Trip", `<Origin><PlaceRef>${from.xml}</PlaceRef>${a.arrive_by ? "" : depArr}</Origin><Destination><PlaceRef>${to.xml}</PlaceRef>${a.arrive_by ? depArr : ""}</Destination>` + (via ? `<Via><ViaPoint>${via.xml}</ViaPoint></Via>` : "") + `<Params>${params}</Params>`, a.language);
		const { trips: found, disruptions, xml } = parseTrips(delivery, {
			stops: a.intermediate_stops,
			access: a.wheelchair_info,
			ga: a.ga_check
		}, {
			at: toLocal(at),
			arriveBy: a.arrive_by,
			results: a.results
		});
		const { trips, fare_info } = a.fares && found.length ? await addFares(env, found, xml, a.fares) : {
			trips: found,
			fare_info: void 0
		};
		return prune({
			interpreted: prune({
				from: view(from),
				to: view(to),
				via: via && view(via)
			}),
			trips: trips.length ? trips : "No connection found for these criteria.",
			disruptions,
			fare_info,
			ga_source: a.ga_check && trips.length ? prune(gaSource(trips.flatMap((t) => t.departure ?? []))) : void 0
		});
	}));
	server.registerTool("stop_board", {
		title: "Departures and arrivals",
		description: "Live departure or arrival board for a stop: line, direction, platform, delay, cancellations.",
		annotations,
		inputSchema: {
			stop: place.describe(PLACE),
			type: _enum(["departure", "arrival"]).default("departure"),
			time,
			limit: number().int().min(1).max(40).default(12),
			modes,
			onward_stops: boolean().default(false).describe("List the stops each service calls at next"),
			wheelchair_info: boolean().default(false).describe("Show boarding accessibility, and lift faults"),
			language
		}
	}, (a) => answer(async () => {
		const stop = await resolvePlace(key, a.stop, a.language, true);
		const delivery = await ojp(key, "StopEvent", `<Location><PlaceRef>${stop.xml}</PlaceRef><DepArrTime>${parseTime(a.time)}</DepArrTime></Location><Params>` + (a.modes?.length ? `<ModeFilter><Exclude>false</Exclude>${a.modes.map((m) => `<PtMode>${m}</PtMode>`).join("")}</ModeFilter>` : "") + `<NumberOfResults>${a.limit}</NumberOfResults><StopEventType>${a.type}</StopEventType><IncludePreviousCalls>false</IncludePreviousCalls><IncludeOnwardCalls>${a.onward_stops}</IncludeOnwardCalls><UseRealtimeData>explanatory</UseRealtimeData></Params>`, a.language);
		const { events, disruptions } = parseStopEvents(delivery, {
			onward: a.onward_stops,
			access: a.wheelchair_info,
			arrivals: a.type === "arrival"
		});
		return prune({
			stop: view(stop),
			board: events.length ? events : `No ${a.type}s found.`,
			disruptions
		});
	}));
	server.registerTool("track_journey", {
		title: "Track a train, bus or tram",
		description: "Follow one specific service: every stop with live times and platforms. Take journey_ref and operating_day from plan_trip or stop_board.",
		annotations,
		inputSchema: {
			journey_ref: string().max(200),
			operating_day: string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe("Default: today"),
			language
		}
	}, (a) => answer(async () => parseTripInfo(await ojp(key, "TripInfo", `<JourneyRef>${esc(a.journey_ref)}</JourneyRef><OperatingDayRef>${a.operating_day ?? localDate()}</OperatingDayRef><Params><UseRealtimeData>explanatory</UseRealtimeData><IncludeCalls>true</IncludeCalls><IncludeService>true</IncludeService></Params>`, a.language))));
	server.registerTool("disruptions", {
		title: "Disruptions",
		description: "Current disruptions across the Swiss network (line closures, delays, replacement buses, lift faults). Filter by place, line or operator.",
		annotations,
		inputSchema: {
			query: string().max(200).optional().describe("Words that must all appear in the notice, e.g. \"Olten\" or \"S3 Basel\". Place names work best in the local language."),
			include_planned: boolean().default(false).describe("Also include planned engineering works (refreshed hourly)"),
			time,
			limit: number().int().min(1).max(40).default(10),
			language
		}
	}, (a) => answer(() => getDisruptions(env, {
		query: a.query,
		planned: a.include_planned,
		at: new Date(parseTime(a.time)),
		lang: a.language,
		limit: a.limit
	}, cache)));
	server.registerTool("train_formation", {
		title: "Train formation",
		description: "Coaches in platform-sector order (not necessarily direction of travel): 1st/2nd class, restaurant, family zone, bike hooks, wheelchair and low-floor coaches. Today only. Take train_number from plan_trip or stop_board.",
		annotations,
		inputSchema: {
			train_number: string().regex(/^\d{1,6}$/).describe("e.g. 975, not the line name IC6"),
			operator: string().max(40).default("SBBP").describe("operator_ref from plan_trip or stop_board, e.g. \"ojp:78\"; or a code: SBBP = SBB, BLSP = BLS, SZU, THURBO, RhB, SOB, ZB, TPF, TRN, MBC, OeBB, VDBB = Deutsche Bahn in Switzerland"),
			stop: place.optional().describe("Boarding station; gives sectors there")
		}
	}, (a) => answer(() => getFormation(env, {
		operator: a.operator,
		train: a.train_number,
		date: localDate(),
		stop: a.stop
	})));
	return server;
}
var TIME, PLACE, language, modes, place, time, annotations, view;
function init_tools() {
	return (init_tools = __esmMin((() => {
		init_mcp();
		init_schemas();
		init_disruptions();
		init_fare();
		init_formation();
		init_ga();
		init_http();
		init_ojp();
		init_time();
		TIME = "HH:mm for today, or YYYY-MM-DDTHH:mm. Swiss local time. Default: now.";
		PLACE = "Stop name (\"Zürich HB\", \"Bern, Zytglogge\"), stop ID (ch:1:sloid:…), address, or \"lat,lon\".";
		language = _enum([
			"de",
			"fr",
			"it",
			"en"
		]).default("en").describe("Preferred language for notices; falls back to what the operator published.");
		modes = array(_enum([
			"rail",
			"bus",
			"tram",
			"water"
		])).max(4).optional().describe("Only use these modes.");
		place = string().max(200), time = string().max(40).optional().describe(TIME);
		annotations = {
			readOnlyHint: true,
			openWorldHint: true
		};
		view = (r) => r.alternatives?.length || r.uncertain ? prune({
			name: r.label,
			uncertain: r.uncertain,
			alternatives: r.alternatives
		}) : r.label;
	})))();
}

export { init_file_cache as i, init_tools as n, FileCache as r, createServer as t };