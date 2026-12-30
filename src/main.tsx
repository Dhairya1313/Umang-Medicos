import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/instrument-sans';
import '@fontsource/mukta/devanagari-600.css';
import './styles.css';
import App from './App';

createRoot(document.getElementById('root')!).render(<BrowserRouter><App /></BrowserRouter>);
