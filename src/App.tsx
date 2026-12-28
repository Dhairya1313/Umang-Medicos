import { useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { maps, phoneText, store, tel } from './data';
import { Icon, Logo } from './components/bits';
import Home from './pages/Home';
import Medicines from './pages/Medicines';
import { Licence, Poster, Privacy } from './pages/Info';

const root = document.documentElement;
const save = (k: string, v: string) => { root.dataset[k] = v; try { localStorage.setItem(k, v); } catch { /* storage blocked */ } };
const TITLES: Record<string, string> = { '/medicines': 'Medicine prices', '/licence': 'Licence and pharmacist', '/privacy': 'Privacy', '/poster': 'QR poster' };

export default function App() {
  const { pathname } = useLocation();
  const path = pathname.replace(/\/$/, '') || '/';
  const [dark, setDark] = useState(() => (root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches));
  const [large, setLarge] = useState(root.dataset.text === 'large');
  useEffect(() => { root.dataset.theme = dark ? 'dark' : 'light'; }, [dark]);
  useEffect(() => { scrollTo(0, 0); document.title = `${TITLES[path] ?? 'Check medicine prices'} | ${store.name}, Rampur`; }, [path]);

  return <>
    <a className="skip" href="#main">Skip to content</a>
    {store.notice && <p className="sample">{store.notice}</p>}
    <header className="top"><div className="wrap">
      <Link to="/" className="brand"><Logo /><span><b>{store.name}</b><small>{store.tagline}, Rampur</small></span></Link>
      <nav aria-label="Main"><NavLink to="/medicines">Prices</NavLink><NavLink to="/licence">Licence</NavLink></nav>
      <div className="tools">
        <button className="icon-btn" aria-pressed={large} aria-label="Large text" onClick={() => { setLarge(!large); save('text', large ? 'normal' : 'large'); }}><span className="aa">A+</span></button>
        <button className="icon-btn" aria-label={dark ? 'Use light mode' : 'Use dark mode'} onClick={() => { setDark(!dark); save('theme', dark ? 'light' : 'dark'); }}><Icon name={dark ? 'sun' : 'moon'} /></button>
        <a className="btn call" href={tel} aria-label={`Call ${phoneText}`}><Icon name="phone" /><span>{phoneText}</span></a>
      </div>
    </div></header>
    <main id="main" key={path}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/medicines" element={<Medicines />} />
        <Route path="/licence" element={<Licence />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/poster" element={<Poster />} />
        <Route path="*" element={<div className="wrap page"><h1>Page not found</h1><p className="lead">That page does not exist. You can look up a medicine instead.</p><Link className="btn" to="/medicines">See medicine prices</Link></div>} />
      </Routes>
    </main>
    <footer className="foot"><div className="wrap">
      <div><b>{store.name}</b><span>{store.shopAddress}</span></div>
      <div><span>Drug licences {store.licence.forms.map((f) => f.number).join(' and ')}</span><span>GSTIN {store.gstin}</span></div>
      <nav aria-label="Footer"><a href={tel}>{phoneText}</a><a href={maps} target="_blank" rel="noreferrer">Directions</a><Link to="/licence">Licence</Link><Link to="/privacy">Privacy</Link></nav>
    </div></footer>
  </>;
}
