// Data untuk halaman Pesanan, Iklan, dan Stok.
import { ambil } from './simpan.js';
import { hari, VERSI } from './tarik.js';
import { muat, KELOMPOK } from './buku.js';
import { PRODUK, kenali } from './produk.js';

export async function dataPesanan(db, periode, pilih) {
  const d = await muat(db, periode.dari, periode.sampai), jumlah = Object.fromEntries(Object.keys(KELOMPOK).map((k) => [k, 0]));
  for (const n of d.pesanan) { jumlah.semua++; jumlah[n.kelompok]++; }
  return { periode, pilih, mulai: d.mulai, tanpaModal: d.tanpaModal, jumlah, daftar: pilih === 'semua' ? d.pesanan : d.pesanan.filter((n) => n.kelompok === pilih) };
}

export async function dataIklan(db, periode) {
  const d = await muat(db, periode.dari, periode.sampai), total = { biaya: 0, ppn: 0, dilihat: 0, klik: 0, pesanan: 0, omzet: 0 };
  for (const b of d.iklan) for (const k in total) total[k] += b[k];
  return { periode, mulai: d.mulai, saldo: d.s.saldoIklan, galatSaldo: d.s.galatSaldo, galatIklan: d.s.galatIklan, harian: d.iklan, total, persenPpn: d.ppn };
}

export async function dataStok(db) {
  const { stok } = await ambil(db, 'stok'), isi = (Array.isArray(stok) ? stok : stok?.isi || []).filter((x) => kenali(x.sku));
  return { waktu: stok?.waktu, produk: PRODUK.map((p) => ({ nama: p.nama, variasi: isi.filter((x) => kenali(x.sku) === p).sort((a, b) => a.sku.localeCompare(b.sku)) })).filter((p) => p.variasi.length) };
}

// Halaman Dana: retur beserta hasil uangnya, dan mutasi saldo penjual pada periode itu.
export async function dataDana(db, periode) {
  const { dari, sampai } = periode;
  const [awal, m, terakhir] = await Promise.all([
    db.prepare('SELECT MIN(p.tgl) AS t FROM retur r JOIN pesanan p ON p.sn = r.sn WHERE r.tgl >= ? AND r.tgl <= ?').bind(dari, sampai).first(),
    db.prepare('SELECT m.tgl, m.waktu, m.jenis, m.ket, m.jumlah, m.sn, p.barang FROM mutasi m LEFT JOIN pesanan p ON p.sn = m.sn WHERE m.tgl >= ? AND m.tgl <= ? ORDER BY m.waktu DESC').bind(dari, sampai).all(),
    db.prepare('SELECT saldo, waktu FROM mutasi WHERE saldo IS NOT NULL ORDER BY waktu DESC LIMIT 1').first()
  ]);
  const d = await muat(db, awal?.t && awal.t < dari ? awal.t : dari, sampai), total = { masuk: 0, keluar: 0, tarik: 0, lepas: 0 }, jenis = {};
  for (const x of m.results) {
    jenis[x.jenis] = (jenis[x.jenis] || 0) + x.jumlah;
    if (x.jenis === 'tarik') total.tarik -= x.jumlah;
    else total[x.jumlah < 0 ? 'keluar' : 'masuk'] += Math.abs(x.jumlah);
    if (!x.sn && /sesuai|afiliasi|retur/.test(x.jenis)) total.lepas += x.jumlah;
  }
  const retur = d.pesanan.filter((n) => n.retur).map((n) => ({ ...n, tglRetur: n.retur.tgl || n.tgl })).filter((n) => n.tglRetur >= dari && n.tglRetur <= sampai).sort((a, b) => (a.tglRetur < b.tglRetur ? 1 : -1));
  return { periode, mulai: d.mulai, s: d.s, lengkap: d.lengkap, tanpaModal: d.tanpaModal, total, jenis, terakhir, retur, mutasi: m.results.map((x) => ({ ...x, nama: x.barang ? JSON.parse(x.barang).filter((i) => kenali(i.sku)).map((i) => kenali(i.sku).nama + (i.variasi ? ', ' + i.variasi : '')).join(', ') : '' })) };
}

// Pembeli yang pesanannya dibatalkan sistem. Yang pernah dilewati muncul lagi bila gagal lagi setelahnya.
export async function dataPembeli(db, lihat) {
  const [r, s] = await Promise.all([
    db.prepare(`SELECT g.uid, g.sn, g.nama, g.tgl, g.sebab, p.isi, p.kali FROM gagal g LEFT JOIN putusan p ON p.uid = g.uid ORDER BY g.tgl DESC, g.sn DESC`).all(),
    ambil(db, 'riwayat', 'terakhir')
  ]);
  const orang = {};
  for (const b of r.results) {
    const x = orang[b.uid] ||= { uid: b.uid, nama: b.nama, terakhir: b.tgl, sn: b.sn, kali: 0, bayar: 0, isi: b.isi, saat: b.kali || 0 };
    x.nama ||= b.nama;
    x.kali++;
    if (b.sebab === 'bayar') x.bayar++;
  }
  const kelompok = { cek: [], blokir: [], lewati: [] };
  for (const x of Object.values(orang)) kelompok[x.isi === 'blokir' ? 'blokir' : x.isi === 'lewati' && x.kali <= x.saat ? 'lewati' : 'cek'].push(x);
  for (const k in kelompok) kelompok[k].sort((a, b) => b.kali - a.kali || (a.terakhir < b.terakhir ? 1 : -1));
  return { lihat: Object.hasOwn(kelompok, lihat) ? lihat : 'cek', kelompok, terakhir: s.terakhir, lengkap: s.riwayat === VERSI };
}

export async function putuskan(db, uid, isi) {
  if (isi !== 'blokir' && isi !== 'lewati') return db.prepare('DELETE FROM putusan WHERE uid = ?').bind(uid).run();
  return db.prepare(`INSERT INTO putusan (uid, isi, tgl, kali) SELECT ?1, ?2, ?3, COUNT(*) FROM gagal WHERE uid = ?1 HAVING COUNT(*) > 0
    ON CONFLICT (uid) DO UPDATE SET isi = excluded.isi, tgl = excluded.tgl, kali = excluded.kali`).bind(uid, isi, hari(0)).run();
}
