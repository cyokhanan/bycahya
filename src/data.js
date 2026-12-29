// Data untuk halaman Pesanan, Iklan, dan Stok.
import { ambil } from './simpan.js';
import { muat, KELOMPOK } from './buku.js';
import { PRODUK, kenali, syarat, terpilih } from './produk.js';

export async function dataPesanan(db, periode, grup, pilih) {
  const d = await muat(db, periode.dari, periode.sampai, pilih), jumlah = Object.fromEntries(Object.keys(KELOMPOK).map((k) => [k, 0]));
  for (const n of d.pesanan) { jumlah.semua++; jumlah[n.kelompok]++; }
  return { periode, grup, pilih, mulai: d.mulai, tanpaModal: d.tanpaModal, jumlah, daftar: grup === 'semua' ? d.pesanan : d.pesanan.filter((n) => n.kelompok === grup) };
}

export async function dataIklan(db, periode, pilih) {
  const d = await muat(db, periode.dari, periode.sampai, pilih), total = { biaya: 0, ppn: 0, dilihat: 0, klik: 0, pesanan: 0, omzet: 0 };
  for (const b of d.iklan) for (const k in total) total[k] += b[k];
  return { periode, mulai: d.mulai, saldo: d.s.saldoIklan, galatSaldo: d.s.galatSaldo, galatIklan: d.s.galatIklan, harian: d.iklan, total, persenPpn: d.ppn };
}

export async function dataStok(db, pilih) {
  const { stok } = await ambil(db, 'stok'), isi = (Array.isArray(stok) ? stok : stok?.isi || []).filter((x) => terpilih(pilih, kenali(x)));
  // Saat semua produk ditampilkan, produk lain yang stoknya habis disembunyikan.
  const utama = (p) => PRODUK.some((x) => x.kode === p.kode);
  return { pilih, waktu: stok?.waktu, produk: pilih.daftar.map((p) => ({ nama: p.nama, utama: utama(p), variasi: isi.filter((x) => kenali(x).kode === p.kode).sort((a, b) => a.sku.localeCompare(b.sku)) })).filter((p) => p.variasi.length && (!pilih.semua || p.utama || p.variasi.some((v) => v.stok))) };
}

// Halaman Dana: retur beserta hasil uangnya, dan mutasi saldo penjual pada periode itu.
export async function dataDana(db, periode, pilih) {
  const [mana, kode] = syarat(pilih, 'p.kode');
  const { dari, sampai } = periode;
  const [awal, m, terakhir] = await Promise.all([
    db.prepare('SELECT MIN(p.tgl) AS t FROM retur r JOIN pesanan p ON p.sn = r.sn WHERE r.tgl >= ? AND r.tgl <= ? AND ' + mana).bind(dari, sampai, ...kode).first(),
    db.prepare('SELECT m.tgl, m.waktu, m.jenis, m.ket, m.jumlah, m.sn, p.barang FROM mutasi m LEFT JOIN pesanan p ON p.sn = m.sn WHERE m.tgl >= ? AND m.tgl <= ? AND (m.sn = \'\' OR ' + mana + ') ORDER BY m.waktu DESC').bind(dari, sampai, ...kode).all(),
    db.prepare('SELECT saldo, waktu FROM mutasi WHERE saldo IS NOT NULL ORDER BY waktu DESC LIMIT 1').first()
  ]);
  const d = await muat(db, awal?.t && awal.t < dari ? awal.t : dari, sampai, pilih), total = { masuk: 0, keluar: 0, tarik: 0, lepas: 0 }, jenis = {};
  for (const x of m.results) {
    jenis[x.jenis] = (jenis[x.jenis] || 0) + x.jumlah;
    if (x.jenis === 'tarik') total.tarik -= x.jumlah;
    else total[x.jumlah < 0 ? 'keluar' : 'masuk'] += Math.abs(x.jumlah);
    if (!x.sn && /sesuai|afiliasi|retur/.test(x.jenis)) total.lepas += x.jumlah;
  }
  const retur = d.pesanan.filter((n) => n.retur).map((n) => ({ ...n, tglRetur: n.retur.tgl || n.tgl })).filter((n) => n.tglRetur >= dari && n.tglRetur <= sampai).sort((a, b) => (a.tglRetur < b.tglRetur ? 1 : -1));
  return { pilih, periode, mulai: d.mulai, s: d.s, lengkap: d.lengkap, tanpaModal: d.tanpaModal, total, jenis, terakhir, retur, mutasi: m.results.map((x) => ({ ...x, nama: x.barang ? JSON.parse(x.barang).map((i) => kenali(i).nama + (i.variasi ? ', ' + i.variasi : '')).join(', ') : '' })) };
}
