// Data mentah untuk halaman Pesanan, Iklan, dan Stok.
import { ambil } from './simpan.js';
import { BATAL, hari } from './tarik.js';
import { PRODUK, riwayatModal, kenali } from './produk.js';
import { pecah } from './hitung.js';

const batas = (bulan) => [bulan + '-01', bulan + '-31'];
const pertama = async (db, tabel) => ((await db.prepare(`SELECT MIN(tgl) AS t FROM ${tabel}`).first())?.t || hari(0)).slice(0, 7);

export const KELOMPOK = { semua: 'Semua', berjalan: 'Berjalan', selesai: 'Selesai', batal: 'Batal dan retur' };
const kelompok = (s) => (BATAL.test(s) ? 'batal' : s === 'COMPLETED' ? 'selesai' : 'berjalan');

export async function dataPesanan(db, bulan, pilih) {
  const [s, p, awal] = await Promise.all([
    ambil(db, 'modalRiwayat', 'modal', 'kemasan'),
    db.prepare('SELECT sn, tgl, status, barang, bersih FROM pesanan WHERE tgl >= ? AND tgl <= ? ORDER BY tgl DESC, sn DESC').bind(...batas(bulan)).all(),
    pertama(db, 'pesanan')
  ]);
  const riwayat = riwayatModal(s), jumlah = { semua: 0, berjalan: 0, selesai: 0, batal: 0 }, daftar = [];
  for (const b of p.results) {
    const barang = pecah(b, riwayat);
    if (!barang.length) continue;
    const k = kelompok(b.status), n = (f) => barang.reduce((a, i) => a + i[f], 0), lengkap = k !== 'batal' && barang.every((i) => i.lengkap);
    jumlah.semua++;
    jumlah[k]++;
    if (pilih !== 'semua' && pilih !== k) continue;
    daftar.push({ sn: b.sn, tgl: b.tgl, status: b.status, kelompok: k, barang, omzet: n('omzet'), diterima: lengkap ? n('omzet') - n('potongan') : null, laba: lengkap ? n('laba') : null });
  }
  return { bulan, pilih, pertama: awal, jumlah, daftar };
}

export async function dataIklan(db, bulan) {
  const [s, a, awal] = await Promise.all([
    ambil(db, 'saldoIklan', 'galatSaldo', 'galatIklan'),
    db.prepare('SELECT tgl, biaya, dilihat, klik, pesanan, omzet FROM iklan WHERE tgl >= ? AND tgl <= ? ORDER BY tgl DESC').bind(...batas(bulan)).all(),
    pertama(db, 'iklan')
  ]);
  const total = { biaya: 0, dilihat: 0, klik: 0, pesanan: 0, omzet: 0 };
  for (const b of a.results) for (const k in total) total[k] += b[k];
  return { bulan, pertama: awal, saldo: s.saldoIklan, galatSaldo: s.galatSaldo, galatIklan: s.galatIklan, harian: a.results, total };
}

export async function dataStok(db) {
  const { stok } = await ambil(db, 'stok'), isi = (Array.isArray(stok) ? stok : stok?.isi || []).filter((x) => kenali(x.sku));
  return { waktu: stok?.waktu, produk: PRODUK.map((p) => ({ nama: p.nama, variasi: isi.filter((x) => kenali(x.sku) === p).sort((a, b) => a.sku.localeCompare(b.sku)) })).filter((p) => p.variasi.length) };
}
