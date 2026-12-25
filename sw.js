// Dibuat otomatis oleh game/alat/web.mjs. Menyimpan game di perangkat supaya tetap jalan tanpa internet.
// Versi baru diunduh diam-diam waktu game dibuka, lalu dipakai mulai pembukaan berikutnya.
const VERSI = '7225aa9eb26d', SIMPANAN = 'ngoas-' + VERSI, HALAMAN = './';
const ISI = [HALAMAN, 'manifest.json', 'ikon-32.png', 'ikon-180.png', 'ikon-192.png', 'ikon-512.png'];

async function ambil(alamat) {
  const r = await fetch(alamat + '?v=' + VERSI, { cache: 'reload' });
  if (!r.ok) throw new Error(alamat + ' ' + r.status);
  const isi = await r.blob();
  // Kalau halaman yang tayang masih versi lama (unggahannya belum lengkap), batalkan. Nanti dicoba lagi waktu game dibuka.
  if (alamat === HALAMAN && !(await isi.text()).includes('name="ngoas-versi" content="' + VERSI + '"')) throw new Error('halamannya belum versi ' + VERSI);
  return new Response(isi, { headers: { 'Content-Type': r.headers.get('Content-Type') || isi.type } });
}
addEventListener('install', e => e.waitUntil((async () => {
  const dapat = await Promise.all(ISI.map(async a => [a, await ambil(a)])), c = await caches.open(SIMPANAN);
  for (const [a, r] of dapat) await c.put(a, r);
  await skipWaiting(); // aman, karena halaman yang lagi dimainkan sudah termuat semua
})()));
addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('ngoas-') && k !== SIMPANAN) await caches.delete(k);
  await clients.claim();
})()));
addEventListener('fetch', e => {
  const u = new URL(e.request.url), akar = new URL(registration.scope);
  if (e.request.method !== 'GET' || u.origin !== akar.origin || !u.pathname.startsWith(akar.pathname)) return;
  const n = u.pathname.slice(akar.pathname.length), kunci = n === '' || n === 'index.html' ? HALAMAN : n;
  if (!ISI.includes(kunci)) return;
  e.respondWith((async () => await (await caches.open(SIMPANAN)).match(kunci) || fetch(e.request))());
});
