import fs from 'node:fs';
import path from 'node:path';

const HOST = 'xn----ctbjn3arftl7c8b.xn--p1ai';
const distDir = path.resolve(process.cwd(), 'dist');

let key = String(process.env.INDEXNOW_KEY || '').trim();
if (!key && fs.existsSync(distDir)) {
  const candidates = fs
    .readdirSync(distDir)
    .filter((f) => /^[a-f0-9]{32}\.txt$/.test(f));
  if (candidates.length === 1) {
    key = candidates[0].replace(/\.txt$/, '');
  }
}

if (!key) {
  console.error('IndexNow key not found. Set INDEXNOW_KEY env or ensure public/<32-hex>.txt is built into dist/.');
  process.exit(1);
}

const keyLocation = `https://${HOST}/${key}.txt`;
const sitemapPath = path.resolve(distDir, 'sitemap.xml');
if (!fs.existsSync(sitemapPath)) {
  console.error('dist/sitemap.xml not found. Run "npm run build" first.');
  process.exit(1);
}

const xml = fs.readFileSync(sitemapPath, 'utf8');
const urlList = Array.from(xml.matchAll(/<loc>(.*?)<\/loc>/g), (m) => m[1].trim()).filter(Boolean);

if (urlList.length === 0) {
  console.error('No URLs found in dist/sitemap.xml');
  process.exit(1);
}

const payload = {
  host: HOST,
  key,
  keyLocation,
  urlList,
};

if (process.argv.includes('--dry-run')) {
  console.log(JSON.stringify(payload, null, 2));
  process.exit(0);
}

const res = await fetch('https://yandex.com/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify(payload),
});

console.log(`IndexNow response: HTTP ${res.status} (${urlList.length} URLs submitted)`);
const text = await res.text().catch(() => '');
if (text) console.log(text);
