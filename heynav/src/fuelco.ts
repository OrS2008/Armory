/**
 * The fuel companies' own published price lists (Delek, Paz, Dor Alon, Sonol): one price per
 * company for the whole country (the maximum or recommended price at their stations), read from
 * each company's public price page about once a day.
 *
 * These are company-wide lists, not the price at a given station (stations may sell for less);
 * the app labels them that way and shows a driver's report for the station first. A page that
 * fails, blocks the request or changes shape is skipped and its last good list (with its own
 * date) is kept; nothing is guessed. Ten's site refuses automated requests, so it is not read.
 */

export type CoId = 'delek' | 'paz' | 'doralon' | 'sonol';
export interface CoItems { f95?: number; s95?: number; b98?: number; dsl?: number; lpg?: number }
export interface CoList { id: CoId; url: string; updated: string; items: CoItems; fetched: number }

export const COMPANIES: { id: CoId; url: string }[] = [
  { id: 'delek', url: 'https://www.delek.co.il/%D7%9E%D7%97%D7%99%D7%A8%D7%95%D7%9F/' },
  { id: 'paz', url: 'https://www.paz.co.il/price-lists' },
  { id: 'doralon', url: 'https://www.doralon.co.il/fuels-price/' },
  { id: 'sonol', url: 'https://www.sonol.co.il/gas-stations/price_list/' },
];

const KEY = 'fuelco:v1';
const MAX_AGE_DAYS = 75; // a list not updated for this long is no longer shown
const P = String.raw`(\d{1,2}\.\d{2})`;

/** The page as plain text (scripts, styles and tags removed). */
export function pageText(html: string): string {
  return html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/g, ' ').replace(/&quot;|&#34;/g, '"').replace(/&#039;|&#39;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/&#8211;|&ndash;/g, '–')
    .replace(/[״”“]/g, '"').replace(/[׳’]/g, "'")
    .replace(/\s+/g, ' ');
}

const num = (t: string, re: RegExp) => { const m = t.match(re); return m ? Number(m[1]) : undefined; };
/** dd/mm/yyyy or dd.mm.yyyy after one of the words → yyyy-mm-dd */
function dateAfter(t: string, words: string): string | null {
  const m = t.match(new RegExp(`(?:${words})[^0-9]{0,25}(\\d{1,2})[./](\\d{1,2})[./](\\d{4})`));
  return m ? `${m[3]}-${m[2]!.padStart(2, '0')}-${m[1]!.padStart(2, '0')}` : null;
}

/** One company's list from its page, or null when the page doesn't look as expected. */
export function parseList(id: CoId, html: string): { updated: string; items: CoItems } | null {
  const t = pageText(html);
  let updated: string | null = null, items: CoItems = {};
  if (id === 'delek') {
    updated = dateAfter(t, 'עודכן בתאריך');
    items = { f95: num(t, new RegExp(`בנזין 95 ₪?\\s?${P}`)), b98: num(t, new RegExp(`בנזין 98 ₪?\\s?${P}`)), dsl: num(t, new RegExp(`סולר ₪?\\s?${P}`)), lpg: num(t, new RegExp(`גפ"מ אוטומטיבי ₪?\\s?${P}`)) };
  } else if (id === 'paz') {
    // the page starts with wholesale prices per tonne; the pump prices are under "דלקים בתחנות"
    const i = t.indexOf('דלקים בתחנות');
    if (i < 0) return null;
    const s = t.slice(i);
    updated = (s.match(/בנ"ע 95 [\d.]+ [\d.]+ (\d{2})\/(\d{2})\/(\d{4})/) ?? []).slice(1).reverse().join('-') || null;
    items = { f95: num(s, new RegExp(`בנ"ע 95 ${P}`)), b98: num(s, new RegExp(`סופר 98 ${P}`)), dsl: num(s, new RegExp(`סולר-? ?תחבורה ${P}`)), lpg: num(s, new RegExp(`גפ"מ תחבורה ${P}`)) };
  } else if (id === 'doralon') {
    updated = dateAfter(t, 'תקפים מ');
    items = { s95: num(t, new RegExp(`בנזין 95 בשירות עצמי ${P}`)), f95: num(t, new RegExp(`בנזין 95 (?:ב)?שירות מלא ${P}`)), b98: num(t, new RegExp(`בנזין 98 ${P}`)), dsl: num(t, new RegExp(`סולר תחבורה ${P}`)), lpg: num(t, new RegExp(`גפ"ם אוטומטיבי ${P}`)) };
  } else if (id === 'sonol') {
    updated = dateAfter(t, 'מעודכן לתאריך');
    items = { f95: num(t, new RegExp(`95 בשירות מלא ${P}`)), b98: num(t, new RegExp(`בנזין 98 ${P}`)), dsl: num(t, new RegExp(`סולר תחבורה[^0-9]{0,40}${P}`)) };
  }
  // only prices that make sense for a litre at the pump
  const clean: CoItems = {};
  for (const [k, v] of Object.entries(items) as [keyof CoItems, number | undefined][]) if (v != null && v >= 2 && v <= 35) clean[k] = v;
  if (!updated || !/^\d{4}-\d{2}-\d{2}$/.test(updated) || clean.f95 == null && clean.s95 == null) return null;
  return { updated, items: clean };
}

async function fetchList(c: { id: CoId; url: string }, ua: string): Promise<CoList | null> {
  const r = await fetch(c.url, { headers: { 'user-agent': ua, accept: 'text/html' }, signal: AbortSignal.timeout(15000) }).catch(() => null);
  if (!r?.ok) { console.error('fuelco', c.id, r?.status ?? 'network'); return null; } // blocked or down: skipped, never worked around
  const p = parseList(c.id, await r.text());
  if (!p) { console.error('fuelco', c.id, 'page changed'); return null; }
  return { id: c.id, url: c.url, ...p, fetched: Date.now() };
}

/** Lists that are still current enough to show. */
export function current(lists: CoList[], now = Date.now()): CoList[] {
  return lists.filter((l) => now - Date.parse(l.updated + 'T00:00:00Z') < MAX_AGE_DAYS * 864e5 && Date.parse(l.updated) <= now + 2 * 864e5);
}

/** Read every company again; a company that fails keeps its last good list. */
export async function refreshLists(kv: KVNamespace, ua: string, list = COMPANIES): Promise<CoList[]> {
  const old = ((await kv.get(KEY, 'json')) as { lists?: CoList[] } | null)?.lists ?? [];
  const got = await Promise.all(list.map((c) => fetchList(c, ua)));
  const lists = list.map((c, i) => got[i] ?? old.find((o) => o.id === c.id)).filter((x): x is CoList => !!x);
  // nothing came back at all: leave the stored copy as it was, so the next visit tries again
  if (got.every((x) => !x)) return lists;
  await kv.put(KEY, JSON.stringify({ lists, at: Date.now() }));
  return lists;
}

/** What the app shows; asks the companies again (in the background) when the copy is over a day old. */
export async function companyLists(kv: KVNamespace | undefined, ua: string, wait?: (p: Promise<unknown>) => void): Promise<CoList[]> {
  if (!kv) return [];
  const d = (await kv.get(KEY, 'json')) as { lists?: CoList[]; at?: number } | null;
  // a company missing from the last read (its site failed) is asked again after an hour, not a day
  const stale = !d || Date.now() - (d.at ?? 0) > ((d.lists?.length ?? 0) < COMPANIES.length ? 36e5 : 26 * 36e5);
  if (stale) {
    if (!(await kv.get('fuelcoq'))) {
      await kv.put('fuelcoq', '1', { expirationTtl: 120 });
      const job = refreshLists(kv, ua).catch((e) => { console.error('fuelco', String(e)); return [] as CoList[]; });
      if (wait && d) wait(job); else return current(await job);
    }
  }
  return current(d?.lists ?? []);
}
