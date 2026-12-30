import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { day, has, maps, medicines, phoneText, store, tally, tel } from '../data';
import { Icon } from '../components/bits';
import SearchBox from '../components/SearchBox';

const categories = tally(medicines, (m) => m.category).filter(([c]) => c !== 'Other medicines');
const byForm = categories.length < 4;
const pockets = (byForm ? tally(medicines, (m) => m.form).filter(([f]) => f !== 'Other') : categories).slice(0, 8);

function Blister() {
  const go = useNavigate();
  const [popped, setPopped] = useState('');
  const open = (name: string) => {
    if (popped) return;
    setPopped(name);
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(() => go(`/medicines?${byForm ? 'form' : 'cat'}=${encodeURIComponent(name)}`), still ? 0 : 380);
  };
  return (
    <nav className="blister" aria-label={byForm ? 'Browse by form' : 'Browse by health need'}>
      {pockets.map(([name, n], i) => (
        <button key={name} className={`pocket p${i % 4} ${popped === name ? 'popped' : ''}`} onClick={() => open(name)}>
          <span className="dome"><span className="pill" /></span>
          <b>{name}</b><small>{n} {n === 1 ? 'medicine' : 'medicines'}</small>
        </button>
      ))}
    </nav>
  );
}

export default function Home() {
  return <>
    <section className="hero">
      <div className="wrap hero-in">
        <div>
          <h1>Know the price before you reach the counter.</h1>
          <p>Look up medicines at {store.name}. {has.selling && has.expiry && has.stock
            ? 'You will see our price, the MRP, the expiry and whether it is in stock.'
            : has.selling && has.stock ? 'Search by brand or salt name to see our price, the MRP and stock before you visit.'
              : has.stock ? 'Search by brand or salt name to see the MRP and stock before you visit.'
              : 'Search by brand or salt name to see the MRP, then call us to confirm stock.'}</p>
          <SearchBox />
          <p className="fresh"><Link to="/medicines">See all {medicines.length} medicines</Link>. Updated {day(store.stockUpdatedOn)}.</p>
        </div>
        <Blister />
      </div>
    </section>

    <section className="wrap shop">
      <div>
        <h2>Come to the store to buy</h2>
        <p>This site is for checking prices. Medicines are sold at our counter on Shaukat Ali Road, where the pharmacist can answer your questions. Bring your prescription for any medicine marked “Prescription needed”.</p>
      </div>
      <address>
        <b>{store.name}</b>
        <span>{store.shopAddress}</span>
        <div className="row">
          <a className="btn" href={maps} target="_blank" rel="noreferrer"><Icon name="pin" />Open in Maps</a>
          <a className="btn ghost" href={tel}><Icon name="phone" />{phoneText}</a>
        </div>
      </address>
    </section>

    <section className="trust">
      <div className="wrap trust-in">
        <img src={store.pharmacist.photo} alt={`${store.pharmacist.name}, pharmacist`} width="112" height="133" />
        <div>
          <h2>{store.pharmacist.name}, your pharmacist</h2>
          <p>{store.pharmacist.qualification}, registration number {store.pharmacist.registrationNo}. The store has held its drug licences since {store.licence.firstIssued.slice(0, 4)}.</p>
          <Link className="btn light" to="/licence">See licence details</Link>
        </div>
      </div>
    </section>
  </>;
}
