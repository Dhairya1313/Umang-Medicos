import type { ReactNode } from 'react';
import { type Medicine, type Status, statusText, inr, saving } from '../data';

const paths: Record<string, ReactNode> = {
  search: <><circle cx="11" cy="11" r="6.500" /><path d="m16 16 5 5" /></>,
  phone: <path d="M5 3h4l2 5-2.500 1.500a12 12 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2Z" />,
  pin: <><path d="M12 21s7-6.200 7-11a7 7 0 0 0-14 0c0 4.800 7 11 7 11Z" /><circle cx="12" cy="10" r="2.500" /></>,
  close: <path d="M5 5l14 14M19 5 5 19" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.400 1.400M17.600 17.600 19 19M5 19l1.400-1.400M17.600 6.400 19 5" /></>,
  moon: <path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500Z" />,
  grid: <path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />,
  rows: <path d="M4 6h16M4 12h16M4 18h16" />,
  compare: <path d="M7 4v16M3 8l4-4 4 4M17 20V4M13 16l4 4 4-4" />,
  check: <path d="m4 12.500 5 5L20 6.500" />,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V4H4v12h4" /></>,
  sliders: <path d="M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M10 14v6" />,
};
export const Icon = ({ name }: { name: keyof typeof paths | string }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">{paths[name]}</svg>
);

export const Logo = () => (
  <svg className="logo" viewBox="0 0 64 64" fill="none" strokeWidth="15" aria-hidden="true">
    <path d="M13.500 8v25A18.500 18.500 0 0 0 32 51.500h.4" stroke="var(--green)" />
    <path d="M50.500 8v25A18.500 18.500 0 0 1 32 51.500" stroke="var(--blue)" />
    <path d="M32 9v18M23 18h18" stroke="var(--green)" strokeWidth="6" />
  </svg>
);

/** A plain picture of the medicine's form, used because the list has no product photos. */
export function FormArt({ form }: { form: string }) {
  const art: Record<string, ReactNode> = {
    Tablet: <><rect className="a-soft" x="14" y="20" width="68" height="56" rx="8" />{[31, 48, 65].flatMap((x) => [37, 59].map((y) => <g key={`${x}${y}`}><circle className="a-main" cx={x} cy={y} r="7" /><path className="a-cut" d={`M${x - 4} ${y}h8`} /></g>))}</>,
    Capsule: <g transform="rotate(-35 48 48)"><path className="a-main" d="M48 34H30a14 14 0 0 0 0 28h18z" /><path className="a-blue" d="M48 34h18a14 14 0 0 1 0 28H48z" /></g>,
    Syrup: <><rect className="a-blue" x="38" y="12" width="20" height="13" rx="3" /><path className="a-soft" d="M40 27h16v8c8 3 12 8 12 16v27a6 6 0 0 1-6 6H34a6 6 0 0 1-6-6V51c0-8 4-13 12-16z" /><path className="a-main" d="M28 54h40v18H28z" /></>,
    Drops: <><path className="a-blue" d="M41 10h14v14H41z" /><path className="a-soft" d="M36 26h24v8l6 8v36a6 6 0 0 1-6 6H36a6 6 0 0 1-6-6V42l6-8z" /><path className="a-main" d="M48 44s10 11 10 18a10 10 0 0 1-20 0c0-7 10-18 10-18Z" /></>,
    Injection: <g transform="rotate(45 48 48)"><path className="a-line" d="M48 4v18M38 78h20M48 78v12M40 90h16" /><rect className="a-soft" x="37" y="22" width="22" height="54" rx="4" /><path className="a-main" d="M37 46h22v26a4 4 0 0 1-4 4H41a4 4 0 0 1-4-4z" /></g>,
    'Cream or gel': <g transform="rotate(20 48 48)"><path className="a-soft" d="M30 14h36l-5 56H35z" /><path className="a-main" d="M33 32h30l-2 22H35z" /><rect className="a-blue" x="38" y="70" width="20" height="14" rx="3" /></g>,
    Sachet: <><path className="a-soft" d="M22 14h52v68H22z" /><path className="a-main" d="M22 34h52v28H22z" /><path className="a-line" d="M22 22h52M22 74h52" /></>,
    Spray: <><path className="a-blue" d="M38 14h20v14H38z" /><path className="a-line" d="M66 14l10-4M66 21h11M66 28l10 4" /><rect className="a-soft" x="32" y="30" width="32" height="54" rx="6" /><path className="a-main" d="M32 46h32v22H32z" /></>,
    Powder: <><path className="a-blue" d="M36 12h24v12H36z" /><path className="a-soft" d="M32 26h32l4 58H28z" /><path className="a-main" d="M31 44h34l2 24H29z" /></>,
    Inhaler: <><path className="a-blue" d="M36 10h22v26H36z" /><path className="a-main" d="M32 34h30v30l18 6v14H42a10 10 0 0 1-10-10z" /></>,
  };
  return <svg className="art" viewBox="0 0 96 96" aria-hidden="true">{art[form] ?? <><rect className="a-soft" x="18" y="22" width="60" height="54" rx="5" /><path className="a-main" d="M43 34h10v10h10v10H53v10H43V54H33V44h10z" /></>}</svg>;
}

export const Stock = ({ status, qty }: { status: Status; qty: number | null }) => (
  <span className={`stock s-${status}`}><i aria-hidden="true"><b /><b /><b /></i>{statusText[status]}{qty ? ` (${qty})` : ''}</span>
);

export const Rx = ({ rx }: { rx: Medicine['rx'] }) => rx === 'rx' ? <span className="rx">Prescription needed</span> : null;

export const Price = ({ m }: { m: Medicine }) => (
  <span className="price">
    {m.now.mrpOnly && <span>MRP</span>}<strong>{inr(m.now.price)}</strong>
    {saving(m.now) > 0 && <><s><span className="sr">MRP </span>{inr(m.now.mrp!)}</s><em>{saving(m.now)}% below MRP</em></>}
  </span>
);
