import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { byId, has, inr, medicines, month, saving, search, statusText, tally, type Medicine } from '../data';
import { FormArt, Icon, Price, Rx, Stock } from '../components/bits';
import Details from '../components/Details';

const PAGE = 24;
const top = Math.ceil(Math.max(...medicines.map((m) => m.now.price)) / 10) * 10;
const FACETS = [['cat', 'Health need', (m: Medicine) => m.category], ['form', 'Form', (m: Medicine) => m.form], ['maker', 'Manufacturer', (m: Medicine) => m.maker]] as const;

export default function Medicines() {
  const [params, setParams] = useSearchParams();
  const [shown, setShown] = useState(PAGE);
  const [compare, setCompare] = useState<string[]>([]);
  const [comparing, setComparing] = useState(false);
  const get = (k: string) => params.get(k) ?? '';
  const list = (k: string) => params.getAll(k);
  const q = get('q'), sort = get('sort'), view = get('view') || 'cards', max = Number(get('max')) || top;
  const key = [...params].filter(([k]) => k !== 'm' && k !== 'view').join('&');
  useEffect(() => setShown(PAGE), [key]);

  const change = (fn: (p: URLSearchParams) => void, push = false) =>
    setParams((p) => { const n = new URLSearchParams(p); fn(n); return n; }, { replace: !push, preventScrollReset: true });
  const set = (k: string, v: string) => change((p) => (v ? p.set(k, v) : p.delete(k)));
  const toggle = (k: string, v: string) => change((p) => {
    const next = p.getAll(k).includes(v) ? p.getAll(k).filter((x) => x !== v) : [...p.getAll(k), v];
    p.delete(k); next.forEach((x) => p.append(k, x));
  });

  const found = useMemo(() => search(q), [q]);
  // `skip` leaves one filter out, so its own counts show what choosing another option would give.
  const passes = (m: Medicine, skip = '') =>
    FACETS.every(([k, , pick]) => k === skip || !list(k).length || list(k).includes(pick(m)))
    && (!get('stock') || m.status !== 'out') && (!get('otc') || m.rx === 'otc') && m.now.price <= max;
  const results = useMemo(() => {
    const r = found.filter((m) => passes(m));
    if (sort === 'low') r.sort((a, b) => a.now.price - b.now.price);
    else if (sort === 'high') r.sort((a, b) => b.now.price - a.now.price);
    else if (sort === 'save') r.sort((a, b) => saving(b.now) - saving(a.now));
    else if (sort === 'name' || !q) r.sort((a, b) => a.name.localeCompare(b.name));
    return r;
  }, [found, key]);

  const active = FACETS.flatMap(([k]) => list(k).map((v) => [k, v] as const));
  const filtered = active.length > 0 || !!get('stock') || !!get('otc') || max < top;
  const clear = () => change((p) => ['cat', 'form', 'maker', 'stock', 'otc', 'max'].forEach((k) => p.delete(k)));
  const openIt = (id: string) => change((p) => p.set('m', id), !get('m'));
  const addCompare = (id: string) => setCompare((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length < 3 ? [...c, id] : c));
  const selected = byId.get(get('m'));

  return (
    <div className="wrap list-page">
      <h1>Medicine prices</h1>
      <div className="bar">
        <label className="search small"><Icon name="search" /><input type="search" value={q} onChange={(e) => set('q', e.target.value)} placeholder="Medicine, salt or maker" aria-label="Search medicines" /></label>
        <label className="select">Sort
          <select value={sort} onChange={(e) => set('sort', e.target.value)}>
            <option value="">{q ? 'Best match' : 'Name'}</option>{q && <option value="name">Name</option>}
            <option value="low">Lowest price</option><option value="high">Highest price</option>{has.saving && <option value="save">Most below MRP</option>}
          </select>
        </label>
        <div className="seg" role="group" aria-label="View">
          <button aria-pressed={view === 'cards'} onClick={() => set('view', '')} aria-label="Cards"><Icon name="grid" /></button>
          <button aria-pressed={view === 'table'} onClick={() => set('view', 'table')} aria-label="Table"><Icon name="rows" /></button>
        </div>
      </div>

      <div className="cols">
        <Filters count={active.length}>
          {has.stock && <label className="tick"><input type="checkbox" checked={!!get('stock')} onChange={(e) => set('stock', e.target.checked ? '1' : '')} />In stock only</label>}
          {has.otc && <label className="tick"><input type="checkbox" checked={!!get('otc')} onChange={(e) => set('otc', e.target.checked ? '1' : '')} />No prescription needed</label>}
          <label className="range">Up to <b>{inr(max)}</b><input type="range" min={10} max={top} step={10} value={max} onChange={(e) => set('max', +e.target.value >= top ? '' : e.target.value)} /></label>
          {FACETS.map(([k, label, pick]) => {
            const all = tally(medicines, pick);
            // A filter that covers only a few medicines would hide the rest without saying so.
            if (all.length < 2 || all.reduce((n, [, c]) => n + c, 0) < medicines.length / 2) return null;
            const counts = new Map(tally(found.filter((m) => passes(m, k)), pick));
            return <fieldset key={k}><legend>{label}</legend><div className="opts">{all.map(([v]) => (
              <label className="tick" key={v}><input type="checkbox" checked={list(k).includes(v)} onChange={() => toggle(k, v)} />{v}<small>{counts.get(v) ?? 0}</small></label>
            ))}</div></fieldset>;
          })}
        </Filters>

        <div className="results">
          <div className="summary">
            <p role="status">{results.length} {results.length === 1 ? 'medicine' : 'medicines'}</p>
            {active.map(([k, v]) => <button className="chip" key={k + v} onClick={() => toggle(k, v)} aria-label={`Remove filter ${v}`}>{v}<Icon name="close" /></button>)}
            {filtered && <button className="link" onClick={clear}>Clear filters</button>}
          </div>

          {!results.length && <div className="empty"><h2>Nothing matches</h2><p>Try fewer filters or a shorter name. The store may still have it, so you can also call and ask.</p>{filtered && <button className="btn" onClick={clear}>Clear filters</button>}</div>}

          {view === 'table' && results.length > 0 ? (
            <div className="scroll"><table className="big">
              <thead><tr><th>Medicine</th><th>Pack</th>{has.expiry && <th>Expiry</th>}<th>MRP</th>{has.selling && <th>Price</th>}<th>Stock</th></tr></thead>
              <tbody>{results.slice(0, shown).map((m) => (
                <tr key={m.id}><td><button className="link" onClick={() => openIt(m.id)}>{m.name}</button><small>{m.maker}</small></td><td>{m.pack}</td>{has.expiry && <td>{month(m.now.expiry)}</td>}<td>{m.now.mrp ? inr(m.now.mrp) : ''}</td>{has.selling && <td><b>{m.now.mrpOnly ? 'Ask' : inr(m.now.price)}</b></td>}<td><Stock status={m.status} qty={m.qty} /></td></tr>
              ))}</tbody>
            </table></div>
          ) : (
            <ul className="cards">{results.slice(0, shown).map((m) => (
              <li key={m.id} className={`card ${m.status === 'out' ? 'is-out' : ''}`}>
                <FormArt form={m.form} />
                <h2><button onClick={() => openIt(m.id)}>{m.name}</button></h2>
                <p>{[m.maker, m.pack].filter(Boolean).join(', ')}</p>
                <Rx rx={m.rx} />
                <Price m={m} />
                <div className="card-foot"><Stock status={m.status} qty={m.qty} />{m.now.expiry && <small>Exp. {month(m.now.expiry)}</small>}</div>
                <button className="cmp" aria-pressed={compare.includes(m.id)} disabled={compare.length === 3 && !compare.includes(m.id)} onClick={() => addCompare(m.id)} aria-label={`Compare ${m.name}`}><Icon name={compare.includes(m.id) ? 'check' : 'compare'} /></button>
              </li>
            ))}</ul>
          )}
          {results.length > shown && <button className="btn ghost more" onClick={() => setShown(shown + PAGE)}>Show more ({results.length - shown} left)</button>}
        </div>
      </div>

      {compare.length > 0 && <div className="tray" role="region" aria-label="Compare medicines">
        <span>{compare.map((id) => byId.get(id)!.name).join(', ')}</span>
        <button className="btn" disabled={compare.length < 2} onClick={() => setComparing(true)}>{compare.length < 2 ? 'Pick one more' : `Compare ${compare.length}`}</button>
        <button className="icon-btn" onClick={() => setCompare([])} aria-label="Clear compare list"><Icon name="close" /></button>
      </div>}
      {comparing && <Compare items={compare.map((id) => byId.get(id)!)} onClose={() => setComparing(false)} />}
      {selected && <Details m={selected} onClose={() => change((p) => p.delete('m'))} onOpen={openIt} compared={compare.includes(selected.id)} onCompare={addCompare} />}
    </div>
  );
}

function Filters({ children, count }: { children: React.ReactNode; count: number }) {
  const [wide, setWide] = useState(() => matchMedia('(min-width: 900px)').matches);
  useEffect(() => { const mq = matchMedia('(min-width: 900px)'); const f = () => setWide(mq.matches); mq.addEventListener('change', f); return () => mq.removeEventListener('change', f); }, []);
  return wide ? <aside className="filters" aria-label="Filters">{children}</aside>
    : <details className="filters"><summary><Icon name="sliders" />Filters{count ? ` (${count})` : ''}</summary>{children}</details>;
}

function Compare({ items, onClose }: { items: Medicine[]; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!ref.current!.open) ref.current!.showModal(); }, []);
  // A cheapest price only means something between packs of the same medicine.
  const alike = items.every((m) => !m.now.mrpOnly && m.generic && m.generic === items[0].generic && m.pack === items[0].pack);
  const low = alike ? Math.min(...items.map((m) => m.now.price)) : -1;
  const priceRow: [string, (m: Medicine) => React.ReactNode] = ['Price', (m) => <><b>{m.now.mrpOnly ? 'Ask at the store' : inr(m.now.price)}</b>{m.now.price === low && <span className="best">Lowest</span>}</>];
  const rows: [string, (m: Medicine) => React.ReactNode][] = [
    ...(items.some((m) => !m.now.mrpOnly) ? [priceRow] : []),
    ['MRP', (m) => (m.now.mrp ? inr(m.now.mrp) : 'Not listed')], ['Pack', (m) => m.pack || 'Not listed'],
    ['Generic name', (m) => m.generic || 'Not listed'], ['Manufacturer', (m) => m.maker || 'Not listed'],
    ['Prescription', (m) => ({ rx: 'Needed', otc: 'Not needed', unknown: 'Ask the pharmacist' })[m.rx]],
    ['Expiry', (m) => month(m.now.expiry)], ['Stock', (m) => statusText[m.status]],
  ];
  return (
    <dialog ref={ref} className="compare" aria-labelledby="c-title" onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current.close(); }}>
      <div className="d-body">
        <button className="icon-btn d-close" onClick={() => ref.current!.close()} aria-label="Close"><Icon name="close" /></button>
        <h2 id="c-title">Compare medicines</h2>
        <div className="scroll"><table><thead><tr><th><span className="sr">Detail</span></th>{items.map((m) => <th key={m.id}>{m.name}</th>)}</tr></thead>
          <tbody>{rows.map(([k, f]) => <tr key={k}><th>{k}</th>{items.map((m) => <td key={m.id}>{f(m)}</td>)}</tr>)}</tbody></table></div>
        <p className="note">Pack sizes can differ, so check them along with the price. Ask the pharmacist or your doctor before you switch medicines.</p>
      </div>
    </dialog>
  );
}
