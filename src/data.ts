import raw from './generated/medicines.json';
import storeJson from '../data/store.json';

export type Status = 'in' | 'low' | 'out' | 'ask';
export interface Batch { batch: string; expiry: string | null; mrp: number | null; price: number; mrpOnly: boolean; status: Status; qty: number | null; purchase?: number }
export interface Medicine {
  id: string; name: string; generic: string; maker: string; category: string; form: string; pack: string;
  rx: 'rx' | 'otc' | 'unknown'; batches: Batch[];
  /** The batch a customer would be sold first. */
  now: Batch; status: Status; qty: number | null;
}
export const store = storeJson;

const indiaToday = () => new Date(Date.now() + 5.5 * 36e5).toISOString().slice(0, 10);
export const today = indiaToday();

// The build already removes expired batches. This catches any that expire after the site was last built.
export const medicines: Medicine[] = (raw as unknown as Omit<Medicine, 'now' | 'status' | 'qty'>[]).flatMap((m) => {
  const batches = m.batches.filter((b) => !b.expiry || b.expiry >= today);
  if (!batches.length) return [];
  const now = batches.find((b) => b.status !== 'out') ?? batches[0];
  const available = batches.filter((b) => b.status !== 'out');
  const counted = available.length > 0 && available.every((b) => b.qty !== null);
  const qty = counted ? available.reduce((n, b) => n + (b.qty ?? 0), 0) : available.length ? null : now.status === 'out' ? 0 : null;
  const status: Status = qty !== null && qty > 10 ? 'in' : now.status;
  return [{ ...m, batches, now, status, qty }];
});

/** What the current list actually contains, so the pages never promise details it lacks. */
export const has = {
  otc: medicines.some((m) => m.rx === 'otc'),
  stock: medicines.some((m) => m.status !== 'ask'),
  expiry: medicines.some((m) => m.now.expiry),
  selling: medicines.some((m) => !m.now.mrpOnly),
  saving: medicines.some((m) => saving(m.now) > 0),
};
export const updated = has.stock ? 'Prices and stock updated' : 'Prices updated';

export const byId = new Map(medicines.map((m) => [m.id, m]));

export const tally = (list: Medicine[], pick: (m: Medicine) => string) => {
  const counts = new Map<string, number>();
  for (const m of list) if (pick(m)) counts.set(pick(m), (counts.get(pick(m)) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
};

const rupee = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const inr = (n: number) => `₹${rupee.format(n)}`;
export const month = (d: string | null) => (d ? new Date(d).toLocaleDateString('en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' }) : 'Ask at the store');
export const day = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export function saving(b: Batch) { return b.mrp && b.mrp > b.price ? Math.round((1 - b.price / b.mrp) * 100) : 0; }
export const statusText: Record<Status, string> = { in: 'In stock', low: 'Few left', out: 'Out of stock', ask: 'Ask for stock' };
export const phoneText = store.phone.replace(/(\d{5})(\d{5})/, '$1 $2');
export const tel = `tel:+91${store.phone}`;
export const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(store.mapsQuery)}`;

const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
function near(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return false;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length] <= max;
}
const index = medicines.map((m) => ({ m, name: words(m.name), rest: words(`${m.generic} ${m.maker} ${m.category} ${m.form}`) }));

/** Every typed word must match. Small spelling mistakes are allowed in words of five letters or more. */
export function search(q: string): Medicine[] {
  const terms = words(q);
  if (!terms.length) return medicines;
  const hits: { m: Medicine; score: number }[] = [];
  for (const row of index) {
    let score = 0;
    const all = terms.every((t) => {
      const rate = (list: string[], base: number) => {
        if (list.some((w) => w.startsWith(t))) return base;
        if (t.length >= 3 && list.some((w) => w.includes(t))) return base - 1;
        const slack = /^\d/.test(t) || t.length < 5 ? 0 : t.length < 8 ? 1 : 2;
        return slack && list.some((w) => near(t, w, slack) || near(t, w.slice(0, t.length), slack)) ? base - 2 : 0;
      };
      const s = Math.max(rate(row.name, 6), rate(row.rest, 4));
      score += s;
      return s > 0;
    });
    if (all) hits.push({ m: row.m, score });
  }
  return hits.sort((a, b) => b.score - a.score).map((h) => h.m);
}
