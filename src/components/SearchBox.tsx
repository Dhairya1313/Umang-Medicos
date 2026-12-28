import { useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { inr, search, statusText } from '../data';
import { Icon } from './bits';

export default function SearchBox() {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(-1);
  const go = useNavigate();
  const id = useId();
  const box = useRef<HTMLFormElement>(null);
  const hits = q.trim().length > 1 ? search(q).slice(0, 6) : [];
  const show = open && q.trim().length > 1;
  const pick = (i: number) => { setOpen(false); go(`/medicines?q=${encodeURIComponent(q.trim())}&m=${hits[i].id}`); };

  return (
    <form
      ref={box} className="search" role="search"
      onSubmit={(e) => { e.preventDefault(); if (at >= 0 && hits[at]) pick(at); else go(q.trim() ? `/medicines?q=${encodeURIComponent(q.trim())}` : '/medicines'); }}
      onBlur={(e) => { if (!box.current?.contains(e.relatedTarget as Node)) setOpen(false); }}
    >
      <Icon name="search" />
      <input
        type="search" value={q} placeholder="Medicine or salt" aria-label="Search medicines by name or salt"
        role="combobox" aria-expanded={show} aria-controls={id} aria-autocomplete="list" autoComplete="off"
        aria-activedescendant={at >= 0 ? `${id}-${at}` : undefined}
        onFocus={() => setOpen(true)}
        onChange={(e) => { setQ(e.target.value); setAt(-1); setOpen(true); }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' && hits.length) { e.preventDefault(); setAt((at + 1) % hits.length); }
          if (e.key === 'ArrowUp' && hits.length) { e.preventDefault(); setAt((at - 1 + hits.length) % hits.length); }
          if (e.key === 'Escape') setOpen(false);
        }}
      />
      <button className="btn">Check price</button>
      <div className="suggest" id={id} role="listbox" aria-label="Matching medicines" hidden={!show}>
        {hits.map((m, i) => (
          <button type="button" role="option" aria-selected={i === at} id={`${id}-${i}`} key={m.id} tabIndex={-1} onClick={() => pick(i)}>
            <span><b>{m.name}</b><small>{[m.maker, m.pack].filter(Boolean).join(', ')}</small></span>
            <span className="right"><b>{m.now.mrpOnly && 'MRP '}{inr(m.now.price)}</b><small>{statusText[m.status]}</small></span>
          </button>
        ))}
        {!hits.length && <p>No match. Check the spelling, or call the store to ask.</p>}
      </div>
    </form>
  );
}
