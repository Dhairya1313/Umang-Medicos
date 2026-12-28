import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { day, updated, phoneText, store, tel } from '../data';
import { Icon, Logo } from '../components/bits';

function Copy({ value, label }: { value: string; label: string }) {
  const [done, setDone] = useState(false);
  return <button className="icon-btn" aria-label={done ? `${label} copied` : `Copy ${label}`} onClick={async () => {
    try { await navigator.clipboard.writeText(value); setDone(true); setTimeout(() => setDone(false), 1800); } catch { /* clipboard blocked */ }
  }}><Icon name={done ? 'check' : 'copy'} /></button>;
}

export function Licence() {
  const { licence: l, pharmacist: p } = store;
  return (
    <div className="wrap page">
      <h1>Licence and pharmacist</h1>
      <p className="lead">The details below come from the store’s drug licence, retention certificate and bill book.</p>
      <div className="lic-grid">
        <section className="plate">
          <h2>Drug licences</h2>
          {l.forms.map((f) => <div className="lic" key={f.form}><span>{f.form}</span><b>{f.number}</b><Copy value={f.number} label={`${f.form} licence number`} /><small>{f.covers}</small></div>)}
          <dl className="facts">
            <div><dt>Name on licence</dt><dd>{l.nameOnLicence}</dd></div>
            <div><dt>Licence holder</dt><dd>{l.holder}</dd></div>
            <div><dt>First issued</dt><dd>{day(l.firstIssued)}</dd></div>
            <div><dt>Valid to</dt><dd>{day(l.validTo)}</dd></div>
            <div><dt>Certificate number</dt><dd>{l.certificateNo}</dd></div>
            <div className="full"><dt>Store address</dt><dd>{store.shopAddress}</dd></div>
          </dl>
        </section>
        <section className="person">
          <img src={p.photo} alt={`${p.name}, pharmacist`} width="140" height="166" />
          <h2>{p.name}</h2><p>Registered pharmacist</p>
          <dl className="facts"><div><dt>Qualification</dt><dd>{p.qualification}</dd></div><div><dt>Registration number</dt><dd>{p.registrationNo}</dd></div></dl>
        </section>
        <section className="full">
          <h2>Store details</h2>
          <dl className="facts">
            <div><dt>Store name</dt><dd>{store.name}, {store.tagline}</dd></div>
            <div><dt>Phone</dt><dd><a href={tel}>{phoneText}</a></dd></div>
            <div><dt>GSTIN</dt><dd>{store.gstin} (composition taxable person)</dd></div>
            <div><dt>{updated}</dt><dd>{day(store.stockUpdatedOn)}</dd></div>
          </dl>
        </section>
      </div>
    </div>
  );
}

export function Privacy() {
  return (
    <div className="wrap page prose">
      <h1>Privacy and use of this site</h1>
      <h2>What we collect</h2>
      <p>This site has no accounts, forms or tracking cookies, and we do not see what you search for. Your choice of dark mode and text size is saved only on your own device.</p>
      <p>The company that hosts the site may keep standard technical records, such as IP addresses, to run and protect it. Links to Google Maps open Google’s own site, which has its own privacy policy.</p>
      <h2>Prices and stock</h2>
      <p>Prices and stock show the position on the date printed beside them and can change before you visit. Call {phoneText} to confirm.</p>
      <h2>Medical advice</h2>
      <p>The information here helps you check prices. It is not medical advice. Ask a doctor or the pharmacist before you start, stop or switch a medicine.</p>
    </div>
  );
}

export function Poster() {
  const url = store.siteUrl || location.origin;
  const [svg, setSvg] = useState('');
  useEffect(() => { QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#07313d', light: '#ffffff' } }).then(setSvg); }, [url]);
  return (
    <div className="poster-page">
      <div className="no-print wrap"><p>Print this on A4 and place it at the billing counter. The code opens <b>{url}</b>, so print it only from the final web address.</p><button className="btn" onClick={() => print()}>Print poster</button></div>
      <article className="poster">
        <header><Logo /><div><b>{store.name}</b><span>{store.tagline}</span></div></header>
        <h1>Scan to check medicine prices</h1>
        <div className="qr" role="img" aria-label={`QR code for ${url}`} dangerouslySetInnerHTML={{ __html: svg }} />
        <p className="url">{url.replace(/^https?:\/\//, '')}</p>
        <dl>
          {store.licence.forms.map((f) => <div key={f.form}><dt>Drug licence, {f.form}</dt><dd>{f.number}</dd></div>)}
          <div><dt>Pharmacist</dt><dd>{store.pharmacist.name}, Reg. No. {store.pharmacist.registrationNo}</dd></div>
          <div><dt>Phone</dt><dd>{phoneText}</dd></div>
        </dl>
        <footer>{store.shopAddress}</footer>
      </article>
    </div>
  );
}
