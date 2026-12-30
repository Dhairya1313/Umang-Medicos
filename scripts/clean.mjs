// Turns rows from the store's Excel sheet into the public medicine list.
// Rows that would mislead a customer are held back and reported, never published.

const ALIASES = {
  name: ['name', 'medicine', 'medicine name', 'product', 'product name', 'item', 'item name', 'brand', 'brand name', 'particulars', 'description'],
  generic: ['generic', 'generic name', 'salt', 'salt name', 'composition', 'content', 'contents'],
  maker: ['manufacturer', 'manufacturer name', 'maker', 'company', 'company name', 'mfg', 'mfr', 'mfg by', 'marketed by'],
  category: ['category', 'use', 'health need', 'type', 'group'],
  form: ['form', 'dosage form', 'unit type'],
  pack: ['pack', 'pack size', 'packing', 'unit', 'packaging'],
  schedule: ['schedule', 'sch', 'prescription', 'prescription required', 'rx'],
  batch: ['batch', 'batch no', 'batch number', 'batchno'],
  expiry: ['expiry', 'expiry date', 'exp', 'exp date', 'ex dt', 'exp dt'],
  mrp: ['mrp', 'mrp rs', 'mrp inr', 'maximum retail price'],
  price: ['selling price', 'sale price', 'price', 'rate', 'sale rate', 'our price', 'ptc', 'price to consumer', 'selling rate'],
  purchase: ['purchase price', 'purchase rate', 'cost', 'ptr', 'price to retailer', 'price to retail', 'p rate', 'purchase'],
  stock: ['stock', 'qty', 'quantity', 'stock qty', 'weekly stock', 'closing stock', 'current stock', 'balance', 'stock status', 'available stock'],
};

const norm = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
/** Reads data/medicine-details.csv: the tidy name, salt and category for each name used in the sheet. */
export function readDetails(csv) {
  return new Map(csv.trim().split(/\r?\n/).slice(1).map((line) => {
    const [sheet, name, generic, category, form, pack, schedule, hold] = line.split(',').map((c) => c.trim());
    return [norm(sheet), { name, generic, category, form, pack, schedule, hold }];
  }));
}

const text = (v) => String(v ?? '').replace(/\s+/g, ' ').trim();

/** Find the header row and map each known field to a column index. */
export function readHeader(rows) {
  let best = null;
  rows.slice(0, 15).forEach((row, index) => {
    const cols = {};
    const cells = row.map(norm);
    // Aliases are listed most specific first, so "brand" only wins when there is no "medicine name".
    for (const [field, names] of Object.entries(ALIASES)) {
      for (const n of names) {
        const at = cells.indexOf(n);
        if (at >= 0 && !Object.values(cols).includes(at)) { cols[field] = at; break; }
      }
    }
    const score = Object.keys(cols).length;
    if (cols.name !== undefined && (!best || score > best.score)) best = { index, cols, score };
  });
  if (!best || (best.cols.mrp === undefined && best.cols.price === undefined)) {
    throw new Error('Could not find the heading row. The sheet needs at least a medicine name column and an MRP or price column.');
  }
  return best;
}

/** undefined = blank, NaN = present but not a number. */
export function toNumber(v) {
  if (v === null || v === undefined || text(v) === '' || text(v) === '-') return undefined;
  if (typeof v === 'number') return v;
  const s = text(v).replace(/₹|rs\.?|inr|,|\/-/gi, '').trim();
  return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const monthEnd = (y, m) => iso(y, m, new Date(Date.UTC(y, m, 0)).getUTCDate());
const year = (y) => (y < 100 ? 2000 + y : y);

/** Last day the medicine may be used, as YYYY-MM-DD. A month and year means the end of that month. */
export function toExpiry(v) {
  if (v === null || v === undefined || text(v) === '' || text(v) === '-') return undefined;
  if (v instanceof Date) {
    if (Number.isNaN(v.getTime())) return null;
    const y = v.getUTCFullYear(), m = v.getUTCMonth() + 1, d = v.getUTCDate();
    // Excel stores "Mar-27" as 1 March 2027.
    return d === 1 ? monthEnd(y, m) : iso(y, m, d);
  }
  if (typeof v === 'number' && v > 20000 && v < 90000) return toExpiry(new Date(Date.UTC(1899, 11, 30) + v * 864e5));
  const s = text(v).toLowerCase();
  let m;
  if ((m = s.match(/^(\d{1,2})[-/. ](\d{4}|\d{2})$/)) && +m[1] >= 1 && +m[1] <= 12) return monthEnd(year(+m[2]), +m[1]);
  if ((m = s.match(/^([a-z]{3})[a-z]*[-/. ,']*(\d{4}|\d{2})$/)) && MONTHS.includes(m[1])) return monthEnd(year(+m[2]), MONTHS.indexOf(m[1]) + 1);
  if ((m = s.match(/^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?$/)) && +m[2] >= 1 && +m[2] <= 12) return m[3] ? iso(+m[1], +m[2], +m[3]) : monthEnd(+m[1], +m[2]);
  if ((m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})$/)) && +m[2] >= 1 && +m[2] <= 12 && +m[1] >= 1 && +m[1] <= 31) return iso(year(+m[3]), +m[2], +m[1]);
  return null;
}

const FORMS = [
  ['Suppository', /\b(suppository|suppositories|pessary|pessaries)\b/], ['Spray', /\bspray\b/], ['Powder', /\bdusting powder\b/],
  ['Drops', /\bdrops?\b/], ['Injection', /\b(inj|injection|vial|ampoule|amp)\b/], ['Inhaler', /\b(inhaler|rotacaps?|respules?)\b/],
  ['Syrup', /\b(syp|syr|syrup|susp|suspension|liquid|solution|tonic)\b/], ['Capsule', /\b(cap|caps|capsules?)\b/],
  ['Cream or gel', /\b(cream|gel|oint|ointment|lotion)\b/], ['Sachet', /\b(sachets?|powder|granules|ors)\b/],
  ['Tablet', /\b(tab|tabs|tablets?|strip)\b/],
];
export function toForm(...sources) {
  for (const s of sources) {
    const n = norm(s);
    if (!n) continue;
    const hit = FORMS.find(([label]) => norm(label) === n) ?? FORMS.find(([, re]) => re.test(n));
    if (hit) return hit[0];
  }
  return 'Other';
}

export function toSchedule(v) {
  const n = norm(v);
  if (!n) return 'unknown';
  if (['otc', 'no', 'n', 'not required', 'none'].includes(n)) return 'otc';
  if (/^(yes|y|rx|required|(sch|schedule)?\s*(h|h1|x|g))$/.test(n)) return 'rx';
  return 'unknown';
}

export function toStock(v) {
  const n = toNumber(v);
  if (n === undefined) return { status: 'ask', qty: null };
  if (Number.isNaN(n)) {
    const s = norm(v);
    if (/\b(out|nil|no|unavailable)\b/.test(s)) return { status: 'out', qty: 0 };
    if (/\b(low|few|limited)\b/.test(s)) return { status: 'low', qty: null };
    if (/\b(in|yes|available)\b/.test(s)) return { status: 'in', qty: null };
    return { status: 'ask', qty: null };
  }
  if (n <= 0) return { status: 'out', qty: 0 };
  return { status: n <= 10 ? 'low' : 'in', qty: n };
}

const slug = (s) => norm(s).replace(/ /g, '-').slice(0, 80);

export function buildList(rows, { today, showPurchasePrice = false, details = new Map() }) {
  const { index, cols } = readHeader(rows);
  const held = [], check = [];
  const groups = new Map(), makers = new Map(), seen = new Set();
  const soon = new Date(Date.parse(today) + 90 * 864e5).toISOString().slice(0, 10);

  rows.slice(index + 1).forEach((row, i) => {
    const raw = (f) => (cols[f] === undefined ? undefined : row[cols[f]]);
    const known = details.get(norm(raw('name')));
    const at = (f) => (text(raw(f)) && f !== 'name' ? raw(f) : known?.[f] || raw(f));
    if (row.every((c) => text(c) === '')) return;
    const line = index + i + 2;
    const name = text(at('name'));
    const hold = (why) => held.push({ line, name: name || '(no name)', why });
    if (known?.hold) return hold(known.hold);
    const note = (why) => check.push({ line, name, why });

    if (!name) return hold('No medicine name');
    const mrp = toNumber(at('mrp')), sell = toNumber(at('price')), purchase = toNumber(at('purchase'));
    if (Number.isNaN(mrp) || Number.isNaN(sell)) return hold('Price or MRP is not a number');
    if (mrp === undefined && sell === undefined) return hold('No price or MRP');
    if ((mrp ?? 1) <= 0 || (sell ?? 1) <= 0) return hold('Price or MRP is zero or negative');
    if (mrp !== undefined && sell !== undefined && sell > mrp) return hold(`Selling price ₹${sell} is above MRP ₹${mrp}`);
    if (purchase > mrp) return hold(`Purchase price ₹${purchase} is above MRP ₹${mrp}`);
    if (purchase > 0 && mrp / purchase > 5) return hold(`MRP ₹${mrp} is more than five times the purchase price, so it may be a typing mistake`);
    if (details.size && !known) note('Not in medicine-details.csv, so it has no salt or category');
    if (mrp / sell > 5) return hold(`MRP ₹${mrp} is more than five times the selling price ₹${sell}, so one may be a typing mistake`);
    if (mrp !== undefined && sell <= mrp / 2) note(`Selling price ₹${sell} is half the MRP ₹${mrp} or less`);
    if (mrp === undefined) note('No MRP, so the price could not be checked against it');

    const expiry = toExpiry(at('expiry'));
    if (expiry === null) return hold(`Expiry "${text(at('expiry'))}" could not be read`);
    if (expiry && expiry < today) return hold(`Expired on ${expiry}`);
    if (expiry === undefined && cols.expiry !== undefined) note('No expiry date');
    if (expiry && expiry <= soon) note(`Expires soon, on ${expiry}`);

    const batchNo = text(at('batch'));
    if (!batchNo && cols.batch !== undefined) note('No batch number');
    const category = text(at('category'));
    if (!category && cols.category !== undefined) note('No category');

    let maker = text(at('maker'));
    if (maker) {
      const key = norm(maker).replace(/ /g, '');
      if (!makers.has(key)) makers.set(key, maker);
      maker = makers.get(key);
    }
    const pack = text(at('pack'));
    const key = [name, maker, pack].map(norm).join('|');
    const dup = `${key}|${norm(batchNo)}|${expiry ?? ''}`;
    if (seen.has(dup)) return hold('Repeats an earlier row with the same batch');
    seen.add(dup);

    if (!groups.has(key)) {
      groups.set(key, {
        id: '', name, generic: text(at('generic')), maker, category: category || 'Other medicines',
        form: toForm(at('form'), name, pack), pack, rx: toSchedule(at('schedule')), batches: [],
      });
    }
    const batch = { batch: batchNo, expiry: expiry ?? null, mrp: mrp ?? null, price: sell ?? mrp, mrpOnly: sell === undefined, ...toStock(at('stock')) };
    if (showPurchasePrice && Number.isFinite(purchase)) batch.purchase = purchase;
    groups.get(key).batches.push(batch);
  });

  const ids = new Set();
  const medicines = [...groups.values()].map((m) => {
    let id = slug(m.name) || 'medicine', n = 2;
    const base = id;
    while (ids.has(id)) id = `${base}-${n++}`;
    ids.add(id);
    m.batches.sort((a, b) => (a.expiry ?? '9999').localeCompare(b.expiry ?? '9999'));
    return { ...m, id };
  }).sort((a, b) => a.name.localeCompare(b.name));

  // Similar maker names are usually one company spelled two ways.
  const list = [...makers.values()];
  list.forEach((a, i) => list.slice(i + 1).forEach((b) => {
    if (a.length > 4 && distance(norm(a), norm(b)) === 1) check.push({ line: 0, name: a, why: `Manufacturer also appears as "${b}"` });
  }));
  return { medicines, held, check };
}

function distance(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
