// Gerçek ToS sayfalarını headless tarayıcıda açıp uzantının yakalama koduyla eval/cache/'e kaydeder.
// Metinlerin telif hakkı sahiplerine aittir; bu yüzden depoya yalnızca adresler ve kısa altın etiketler girer.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openBrowser } from './browser.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const corpus = JSON.parse(fs.readFileSync(path.join(here, 'corpus.json'), 'utf8'));
const only = process.argv.slice(2);
fs.mkdirSync(path.join(here, 'cache'), { recursive: true });
const b = await openBrowser();
for (const d of corpus.documents.filter((d) => !only.length || only.includes(d.id))) {
  const doc = await b.capture(d.url, { waitMs: 5000 });
  doc.fetchedAt = new Date().toISOString();
  fs.writeFileSync(path.join(here, 'cache', `${d.id}.json`), JSON.stringify(doc));
  console.log(`${d.id}: ${doc.chars} karakter${doc.truncated ? ' (kırpıldı)' : ''}, ${doc.hidden.length} gizli parça, "${doc.title.slice(0, 60)}"`);
}
await b.close();
process.exit(0);
