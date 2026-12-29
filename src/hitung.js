import { ambil } from './simpan.js';
import { BATAL, hari } from './tarik.js';

export async function hitung(db, periode) {
  const awal = hari(periode - 1), akhir = hari(0);
  const [s, p, a] = await Promise.all([
    ambil(db, 'modal', 'kemasan', 'stok', 'terakhir', 'galat', 'galatIklan', 'toko'),
    db.prepare('SELECT sn, tgl, status, barang, bersih FROM pesanan WHERE tgl >= ? AND tgl <= ?').bind(awal, akhir).all(),
    db.prepare('SELECT tgl, biaya, omzet FROM iklan WHERE tgl >= ? AND tgl <= ?').bind(awal, akhir).all()
  ]);
  const modal = s.modal || {}, kemasan = s.kemasan || 0;
  const h = {
    periode, kemasan, omzet: 0, laba: 0, harian: {}, labaHarian: {}, pesanan: 0, batal: 0, produk: {}, tanpaModal: new Set(), tanpaPenghasilan: 0,
    lengkap: { omzet: 0, potongan: 0, modal: 0, kemasan: 0 }, iklan: 0, iklanHarian: {}, omzetIklan: 0, adaIklan: a.results.length > 0,
    terakhir: s.terakhir, galat: s.galat, galatIklan: s.galatIklan, terhubung: !!s.toko,
    stok: (s.stok || []).filter((x) => x.stok <= 10).sort((x, y) => x.stok - y.stok)
  };
  for (const b of p.results) {
    if (BATAL.test(b.status)) { h.batal++; continue; }
    h.pesanan++;
    for (const i of JSON.parse(b.barang)) {
      const sku = i.sku || '(tanpa kode)', omzet = i.harga * i.qty;
      h.omzet += omzet;
      h.harian[b.tgl] = (h.harian[b.tgl] || 0) + omzet;
      const x = h.produk[sku] ||= { nama: i.nama, variasi: i.variasi, qty: 0, omzet: 0, laba: 0, lengkap: true };
      x.qty += i.qty;
      x.omzet += omzet;
      if (!Object.hasOwn(modal, sku)) { h.tanpaModal.add(sku); x.lengkap = false; continue; }
      if (b.bersih === null) { h.tanpaPenghasilan++; x.lengkap = false; continue; }
      const masuk = b.bersih * i.porsi, bungkus = kemasan * i.porsi, laba = masuk - modal[sku] * i.qty - bungkus;
      x.laba += laba;
      h.laba += laba;
      h.labaHarian[b.tgl] = (h.labaHarian[b.tgl] || 0) + laba;
      h.lengkap.omzet += omzet;
      h.lengkap.potongan += omzet - masuk;
      h.lengkap.modal += modal[sku] * i.qty;
      h.lengkap.kemasan += bungkus;
    }
  }
  for (const b of a.results) {
    h.iklan += b.biaya;
    h.iklanHarian[b.tgl] = b.biaya;
    h.omzetIklan += b.omzet;
  }
  return h;
}

// Semua kode variasi yang dikenal, untuk halaman Modal.
export async function daftarSku(db) {
  const [s, p] = await Promise.all([ambil(db, 'modal', 'kemasan', 'stok'), db.prepare('SELECT barang FROM pesanan ORDER BY tgl DESC LIMIT 300').all()]);
  const semua = {};
  for (const x of [...(s.stok || []), ...p.results.flatMap((b) => JSON.parse(b.barang))]) semua[x.sku || '(tanpa kode)'] ||= { nama: x.nama, variasi: x.variasi };
  return { modal: s.modal || {}, kemasan: s.kemasan || 0, semua };
}
