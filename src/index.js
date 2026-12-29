// Dasbor byCahya: Shopee Open Platform v2 -> D1 -> halaman web. Semua di bawah /dashboard hanya untuk pemilik.
import { pemilik } from './masuk.js';
import { siapkan, ambil, taruh, kunci, lepas } from './simpan.js';
import { buatUrl, hubungkan } from './shopee.js';
import { putaran } from './tarik.js';
import { hitung, isianModal } from './hitung.js';
import { bacaPilihan, daftarProduk, riwayatModal, ubahModal } from './produk.js';
import { buku, catat, berkas, KELOMPOK } from './buku.js';
import { hari } from './tarik.js';
import { dataPesanan, dataIklan, dataStok, dataDana } from './data.js';
import { bacaPeriode, bacaLihat, HARIAN } from './periode.js';
import { dasbor, pesanan, iklan, stok, dana, pembukuan, modal, pesan, aman } from './tampil.js';

const angka = (t) => Number(String(t).replace(/\./g, ''));
const pindah = (ke, kepala = {}) => new Response(null, { status: 303, headers: { Location: ke, ...kepala } });

async function rute(req, env) {
  const url = new URL(req.url), jalur = url.pathname.replace(/\/+$/, ''), kirim = req.method === 'POST';
  if (!kirim && /^\/dasbor(\/|$)/.test(jalur)) return pindah(jalur.replace('/dasbor', '/dashboard') + url.search); // alamat lama
  if (jalur !== '/dashboard' && !jalur.startsWith('/dashboard/')) return new Response('Halaman tidak ditemukan', { status: 404 });
  if (!await pemilik(req, env)) return new Response('Akses ditolak. Masuk lewat halaman utama dengan email pemilik.', { status: 403 });
  if (kirim ? req.headers.get('Origin') !== url.origin : req.method !== 'GET') return new Response('Permintaan ditolak', { status: 403 });
  await siapkan(env.DB);

  if (kirim && jalur === '/dashboard/perbarui') return Response.json(await putaran(env));
  const { katalog } = await ambil(env.DB, 'katalog'), pilih = bacaPilihan(req.headers.get('Cookie'), katalog);
  if (kirim && jalur === '/dashboard/produk') {
    // Pilihan berlaku di semua halaman selama satu hari, lalu kembali ke produk bawaan.
    const f = await req.formData(), cepat = f.get('cepat'), kode = f.getAll('produk').map(String).filter((k) => /^[\w-]+$/.test(k)), ke = new URL(String(f.get('kembali') || '/dashboard'), url.origin);
    const isi = cepat === 'semua' ? 'semua' : cepat === 'bawaan' ? '' : kode.slice(0, 40).join('~');
    return pindah(ke.origin === url.origin && /^\/dashboard(\/|$)/.test(ke.pathname) ? ke.pathname + ke.search : '/dashboard', { 'Set-Cookie': `produk=${isi}; Path=/dashboard; Max-Age=${isi ? 86400 : 0}; HttpOnly; Secure; SameSite=Lax` });
  }
  if (kirim && jalur === '/dashboard/modal') {
    const f = await req.formData(), lama = riwayatModal(await ambil(env.DB, 'modalRiwayat', 'modal', 'kemasan')), baru = { ...lama.at(-1).modal };
    for (const { kode } of daftarProduk(katalog)) if (f.has(kode)) { const isi = String(f.get(kode)).trim(); if (isi) baru[kode] = angka(isi); else delete baru[kode]; }
    const kemasan = angka(f.get('kemasan') || 0), ppnIklan = Number(String(f.get('ppn') ?? '').trim().replace(',', '.') || NaN);
    if (![...Object.values(baru), kemasan, ppnIklan].every((n) => Number.isFinite(n) && n >= 0) || ppnIklan > 50) return pesan('Belum tersimpan', '<p>Isi modal dengan angka saja.</p><p><a class="tombol" href="/dashboard/modal">Kembali</a></p>');
    await taruh(env.DB, { ppnIklan, modalRiwayat: ubahModal(lama, { modal: baru, kemasan }, hari(0), f.get('semua') === '1') });
    return pindah('/dashboard/modal?ok=1');
  }
  if (kirim && jalur === '/dashboard/pembukuan') {
    const f = await req.formData(), P = bacaLihat(new URLSearchParams(String(f.get('kembali') || '')));
    const tuju = (q, periode = P.kueri) => pindah('/dashboard/pembukuan?' + periode + '&' + q);
    if (f.get('aksi') === 'hapus') {
      await env.DB.prepare('DELETE FROM catatan WHERE id = ?').bind(Number(f.get('id')) || 0).run();
      return tuju('ok=hapus');
    }
    const r = await catat(env.DB, f, pilih.daftar);
    if (r.galat) return tuju('galat=' + encodeURIComponent(r.galat));
    return tuju('ok=tambah', r.tgl >= P.dari && r.tgl <= P.sampai ? P.kueri : 'lihat=harian&bulan=' + r.tgl.slice(0, 7));
  }
  if (kirim && jalur === '/dashboard/dana') {
    const f = await req.formData(), barang = f.get('barang') === 'hilang' ? 'hilang' : 'kembali';
    await env.DB.prepare('UPDATE retur SET barang = ? WHERE rsn = ?').bind(barang, String(f.get('rsn') || '')).run();
    return pindah('/dashboard/dana?' + bacaPeriode(new URLSearchParams(String(f.get('kembali') || '')), HARIAN, 'h30').kueri + '&ok=1');
  }
  if (kirim) return new Response('Halaman tidak ditemukan', { status: 404 });

  const q = url.searchParams, status = url.searchParams.get('status');
  if (jalur === '/dashboard') return dasbor(await hitung(env.DB, bacaPeriode(q, HARIAN, 'h30'), pilih));
  if (jalur === '/dashboard/pesanan') return pesanan(await dataPesanan(env.DB, bacaPeriode(q, HARIAN, 'bulan'), Object.hasOwn(KELOMPOK, status || '') ? status : 'semua', pilih));
  if (jalur === '/dashboard/iklan') return iklan(await dataIklan(env.DB, bacaPeriode(q, HARIAN, 'bulan'), pilih));
  if (jalur === '/dashboard/dana') return dana(await dataDana(env.DB, bacaPeriode(q, HARIAN, 'h30'), pilih), { ok: q.has('ok') });
  if (jalur === '/dashboard/stok') return stok(await dataStok(env.DB, pilih));
  if (jalur === '/dashboard/pembukuan') return pembukuan(await buku(env.DB, bacaLihat(q), pilih), { ok: url.searchParams.get('ok'), galat: url.searchParams.get('galat') });
  if (jalur === '/dashboard/pembukuan/unduh') return berkas(await buku(env.DB, bacaLihat(q), pilih));
  if (jalur === '/dashboard/modal') return modal(await isianModal(env.DB), url.searchParams.has('ok'));
  if (jalur === '/dashboard/hubungkan') {
    const tuju = await buatUrl(env, '/api/v2/shop/auth_partner', { redirect: url.origin + '/dashboard/terhubung' });
    const r = pesan('Hubungkan toko', `<p><a class="tombol" href="${aman(tuju)}">Hubungkan toko Shopee</a></p><p class="k">Link berlaku 5 menit. Muat ulang halaman jika kedaluwarsa.</p>`);
    r.headers.append('Set-Cookie', 'hubung=1; Path=/dashboard/terhubung; Max-Age=900; HttpOnly; Secure; SameSite=Lax');
    return r;
  }
  if (jalur === '/dashboard/terhubung') {
    // Hanya diterima bila prosesnya dimulai dari halaman Hubungkan di browser ini.
    const kode = url.searchParams.get('code'), toko = url.searchParams.get('shop_id');
    if (!/(^|;\s*)hubung=1/.test(req.headers.get('Cookie') || '') || !kode || !/^\d+$/.test(toko || '')) throw new Error('Tautan tidak berlaku. Mulai lagi dari Hubungkan toko.');
    if (!await kunci(env.DB)) throw new Error('Penarikan sedang berjalan. Coba lagi sebentar.');
    try { await hubungkan(env, kode, toko); } finally { await lepas(env.DB); }
    return pindah('/dashboard', { 'Set-Cookie': 'hubung=; Path=/dashboard/terhubung; Max-Age=0; HttpOnly; Secure; SameSite=Lax' });
  }
  return new Response('Halaman tidak ditemukan', { status: 404 });
}

export default {
  async fetch(req, env) {
    let r;
    try { r = await rute(req, env); } catch (e) {
      console.error(e);
      r = pesan('Gagal', `<p>${aman(e.message)}</p><p><a class="tombol" href="/dashboard">Kembali ke dasbor</a></p>`);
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
