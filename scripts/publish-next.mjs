// Robot penerbit Rianticare: menerbitkan 1 artikel per run dari draft blog.
// Urutan terbit dibaca dari antrian/urutan.txt (satu nama file per baris).
// Artikel pertama dalam urutan yang masih draft:true di src/content/blog/
// diisi pubDate dengan waktu Jakarta saat ini dan diubah menjadi draft:false,
// lalu namanya dihapus dari daftar urutan. Dijalankan oleh
// .github/workflows/publish-harian.yml.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const orderPath = 'antrian/urutan.txt';
const blogDir = 'src/content/blog';

if (!existsSync(orderPath)) {
  console.log('File antrian/urutan.txt tidak ada, tidak ada yang diterbitkan.');
  process.exit(0);
}

const slugs = readFileSync(orderPath, 'utf8')
  .split('\n')
  .map((s) => s.trim())
  .filter(Boolean);

if (slugs.length === 0) {
  console.log('Antrian habis, tidak ada yang diterbitkan.');
  process.exit(0);
}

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

let published = null;
const remaining = [];

for (const slug of slugs) {
  if (published) {
    remaining.push(slug);
    continue;
  }
  const path = join(blogDir, slug);
  if (!existsSync(path)) {
    console.log(`Lewati (file tidak ditemukan): ${slug}`);
    continue;
  }
  const raw = readFileSync(path, 'utf8');
  if (!/^draft:\s*true\s*$/m.test(raw)) {
    console.log(`Lewati (sudah terbit): ${slug}`);
    continue;
  }
  const out = raw
    .replace(/^pubDate:.*$/m, `pubDate: ${stamp}`)
    .replace(/^draft:\s*true\s*$/m, 'draft: false');
  writeFileSync(path, out);
  published = slug;
}

writeFileSync(orderPath, remaining.length ? remaining.join('\n') + '\n' : '');
console.log(
  published
    ? `Terbit: ${published} @ ${stamp} WIB. Sisa antrian: ${remaining.length} artikel.`
    : 'Tidak ada draft yang bisa diterbitkan hari ini.'
);
