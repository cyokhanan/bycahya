// Dasbor byCahya: Shopee Open Platform v2 -> D1 -> halaman web. Semua di bawah /dasbor hanya untuk pemilik.
import { pemilik } from './masuk.js';
import { siapkan, taruh, kunci, lepas } from './simpan.js';
import { buatUrl, hubungkan } from './shopee.js';
import { putaran } from './tarik.js';
import { hitung, daftarSku } from './hitung.js';
import { dasbor, modal, pesan, aman } from './tampil.js';

const angka = (t) => Number(String(t).replace(/\./g, ''));
const pindah = (ke, kepala = {}) => new Response(null, { status: 303, headers: { Location: ke, ...kepala } });

async function rute(req, env) {
  const url = new URL(req.url), jalur = url.pathname.replace(/\/+$/, ''), kirim = req.method === 'POST';
  if (jalur !== '/dasbor' && !jalur.startsWith('/dasbor/')) return new Response('Halaman tidak ditemukan', { status: 404 });
  if (!await pemilik(req, env)) return new Response('Akses ditolak. Masuk lewat halaman utama dengan email pemilik.', { status: 403 });
  if (kirim ? req.headers.get('Origin') !== url.origin : req.method !== 'GET') return new Response('Permintaan ditolak', { status: 403 });
  await siapkan(env.DB);

  if (kirim && jalur === '/dasbor/perbarui') return Response.json(await putaran(env));
  if (kirim && jalur === '/dasbor/modal') {
    const f = await req.formData(), sku = f.getAll('sku'), isi = f.getAll('modal'), baru = {};
    sku.forEach((k, i) => { if (String(isi[i]).trim() !== '') baru[k] = angka(isi[i]); });
    const kemasan = angka(f.get('kemasan') || 0);
    if (![...Object.values(baru), kemasan].every((n) => Number.isFinite(n) && n >= 0)) return pesan('Belum tersimpan', '<p>Isi modal dengan angka saja.</p><p><a class="tombol" href="/dasbor/modal">Kembali</a></p>');
    await taruh(env.DB, { modal: baru, kemasan });
    return pindah('/dasbor/modal?ok=1');
  }
  if (kirim) return new Response('Halaman tidak ditemukan', { status: 404 });

  if (jalur === '/dasbor') {
    const n = Number(url.searchParams.get('hari'));
    return dasbor(await hitung(env.DB, [7, 14, 30].includes(n) ? n : 30));
  }
  if (jalur === '/dasbor/modal') return modal(await daftarSku(env.DB), url.searchParams.has('ok'));
  if (jalur === '/dasbor/hubungkan') {
    const tuju = await buatUrl(env, '/api/v2/shop/auth_partner', { redirect: url.origin + '/dasbor/terhubung' });
    const r = pesan('Hubungkan toko', `<p><a class="tombol" href="${aman(tuju)}">Hubungkan toko Shopee</a></p><p class="k">Link berlaku 5 menit. Muat ulang halaman jika kedaluwarsa.</p>`);
    r.headers.append('Set-Cookie', 'hubung=1; Path=/dasbor/terhubung; Max-Age=900; HttpOnly; Secure; SameSite=Lax');
    return r;
  }
  if (jalur === '/dasbor/terhubung') {
    // Hanya diterima bila prosesnya dimulai dari halaman Hubungkan di browser ini.
    const kode = url.searchParams.get('code'), toko = url.searchParams.get('shop_id');
    if (!/(^|;\s*)hubung=1/.test(req.headers.get('Cookie') || '') || !kode || !/^\d+$/.test(toko || '')) throw new Error('Tautan tidak berlaku. Mulai lagi dari Hubungkan toko.');
    if (!await kunci(env.DB)) throw new Error('Penarikan sedang berjalan. Coba lagi sebentar.');
    try { await hubungkan(env, kode, toko); } finally { await lepas(env.DB); }
    return pindah('/dasbor', { 'Set-Cookie': 'hubung=; Path=/dasbor/terhubung; Max-Age=0; HttpOnly; Secure; SameSite=Lax' });
  }
  return new Response('Halaman tidak ditemukan', { status: 404 });
}

export default {
  async fetch(req, env) {
    let r;
    try { r = await rute(req, env); } catch (e) {
      console.error(e);
      r = pesan('Gagal', `<p>${aman(e.message)}</p><p><a class="tombol" href="/dasbor">Kembali ke dasbor</a></p>`);
    }
    r = new Response(r.body, r);
    for (const [k, v] of [['Cache-Control', 'no-store'], ['X-Content-Type-Options', 'nosniff'], ['Referrer-Policy', 'same-origin']]) r.headers.set(k, v);
    return r;
  },
  async scheduled(ev, env) {
    await siapkan(env.DB);
    const r = await putaran(env, { otomatis: true });
    if (r.galat) console.error(r.galat); else console.log(r.pesan);
  }
};
