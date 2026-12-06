// Robot penerbit Rianticare: menerbitkan 1 artikel per run dari antrian/artikel/
// Mengambil file bernomor terkecil, mengisi pubDate dengan waktu Jakarta saat ini,
// mengubah draft menjadi false, memindahkannya ke src/content/blog/, dan menghapus
// file antriannya. Dijalankan oleh .github/workflows/publish-harian.yml.
import { readdirSync, readFileSync, writeFileSync, unlinkSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const queueDir = 'antrian/artikel';
const blogDir = 'src/content/blog';

if (!existsSync(queueDir)) {
  console.log('Folder antrian tidak ada, tidak ada yang diterbitkan.');
  process.exit(0);
}

const files = readdirSync(queueDir)
  .filter((f) => /^\d+-.*\.md$/.test(f))
  .sort();

if (files.length === 0) {
  console.log('Antrian kosong, tidak ada yang diterbitkan.');
  process.exit(0);
}

const file = files[0];
const targetName = file.replace(/^\d+-/, '');
const source = readFileSync(join(queueDir, file), 'utf8');

const parts = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
}).formatToParts(new Date());
const p = Object.fromEntries(parts.map((x) => [x.type, x.value]));
const stamp = `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`;

const out = source
  .replace(/^pubDate:.*$/m, `pubDate: ${stamp}`)
  .replace(/^draft:\s*true\s*$/m, 'draft: false');

writeFileSync(join(blogDir, targetName), out);
unlinkSync(join(queueDir, file));
console.log(`Terbit: ${targetName} @ ${stamp} WIB. Sisa antrian: ${files.length - 1} artikel.`);
