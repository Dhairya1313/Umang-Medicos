// Gives every page its own file, so links and QR scans work on any static host.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const store = JSON.parse(readFileSync('data/store.json', 'utf8'));
let html = readFileSync('dist/index.html', 'utf8');
// Search engines should wait for the full list.
if (store.notice) html = html.replace('</title>', '</title>\n    <meta name="robots" content="noindex" />');
writeFileSync('dist/index.html', html);
writeFileSync('dist/404.html', html);
const titles = { medicines: 'Medicine prices', licence: 'Licence and pharmacist', privacy: 'Privacy', poster: 'QR poster' };
for (const [page, title] of Object.entries(titles)) {
  mkdirSync(`dist/${page}`, { recursive: true });
  writeFileSync(`dist/${page}/index.html`, html.replace(/<title>.*?<\/title>/, `<title>${title} | ${store.name}, Rampur</title>`));
}
