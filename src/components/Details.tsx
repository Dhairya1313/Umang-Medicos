import { useEffect, useRef, useState } from 'react';
import { type Medicine, day, inr, updated, medicines, month, saving, statusText, store, tel, phoneText } from '../data';
import { FormArt, Icon, Price, Rx, Stock } from './bits';

export default function Details({ m, onClose, onOpen, compared, onCompare }: {
  m: Medicine; onClose: () => void; onOpen: (id: string) => void; compared: boolean; onCompare: (id: string) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [n, setN] = useState(1);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); }, []);
  useEffect(() => { setN(1); ref.current!.scrollTop = 0; }, [m.id]);
  const same = m.generic ? medicines.filter((x) => x.id !== m.id && x.generic.toLowerCase() === m.generic.toLowerCase()) : [];
  const facts: [string, string][] = [
    ['Generic name', m.generic], ['Manufacturer', m.maker], ['Pack', m.pack], ['Form', m.form], ['Category', m.category],
  ];
  return (
    <dialog ref={ref} className="details" aria-labelledby="d-name" onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current.close(); }}>
      <div className="d-body">
        <button className="icon-btn d-close" onClick={() => ref.current!.close()} aria-label="Close"><Icon name="close" /></button>
        <header>
          <FormArt form={m.form} />
          <div><h2 id="d-name">{m.name}</h2><Rx rx={m.rx} /><Stock status={m.status} qty={m.qty} /></div>
        </header>
        <div className="calc">
          <Price m={m} />
          <div className="stepper" role="group" aria-label="Number of packs">
            <button onClick={() => setN(Math.max(1, n - 1))} disabled={n === 1} aria-label="One pack fewer">−</button>
            <output>{n} {n === 1 ? 'pack' : 'packs'}</output>
            <button onClick={() => setN(Math.min(20, n + 1))} disabled={n === 20} aria-label="One pack more">+</button>
          </div>
          <p aria-live="polite">{n === 1 ? (m.now.mrpOnly ? 'Price for one pack. We sell at MRP, which includes all taxes.' : 'Price for one pack') : <>{n} packs {m.now.mrpOnly ? 'at MRP come to' : 'cost'} <b>{inr(m.now.price * n)}</b></>}</p>
        </div>
        <dl className="facts">{facts.filter(([, v]) => v && v !== 'Other').map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        {m.rx === 'unknown' && <p className="note rx-ask">Ask the pharmacist whether this needs a prescription.</p>}
        <h3>Batch and expiry</h3>
        {m.batches.every((b) => !b.batch && !b.expiry) ? <p className="note">Batch and expiry are not listed yet. Please ask the pharmacist and check the pack before you buy.</p> : <div className="scroll"><table>
          <thead><tr><th>Batch</th><th>Use before end of</th><th>MRP</th><th>Price</th>{store.showPurchasePrice && <th>Purchase price</th>}<th>Stock</th></tr></thead>
          <tbody>{m.batches.map((b, i) => (
            <tr key={i}><td>{b.batch || 'Ask at the store'}</td><td>{month(b.expiry)}</td><td>{b.mrp ? inr(b.mrp) : 'Not listed'}</td><td>{b.mrpOnly ? 'Ask at the store' : inr(b.price)}</td>
              {store.showPurchasePrice && <td>{b.purchase ? inr(b.purchase) : 'Not listed'}</td>}<td>{b.qty ?? statusText[b.status]}</td></tr>
          ))}</tbody>
        </table></div>}
        {same.length > 0 && <>
          <h3>Same generic name</h3>
          <p className="note">Strength and form can differ. Ask the pharmacist or your doctor before you switch.</p>
          <ul className="same">{same.slice(0, 6).map((x) => (
            <li key={x.id}><button onClick={() => onOpen(x.id)}><span><b>{x.name}</b><small>{[x.maker, x.pack].filter(Boolean).join(', ')}</small></span><span className="right"><b>{inr(x.now.price)}</b><small>{saving(x.now) > 0 ? `MRP ${inr(x.now.mrp!)}` : statusText[x.status]}</small></span></button></li>
          ))}</ul>
        </>}
        <footer>
          <button className="btn ghost" aria-pressed={compared} onClick={() => onCompare(m.id)}><Icon name={compared ? 'check' : 'compare'} />{compared ? 'Added to compare' : 'Compare'}</button>
          <a className="btn" href={tel}><Icon name="phone" />Call {phoneText}</a>
        </footer>
        <p className="note">{updated} {day(store.stockUpdatedOn)}. Available to buy at the store.</p>
      </div>
    </dialog>
  );
}
