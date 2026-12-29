import { ambil } from './simpan.js';
import { BATAL, hari } from './tarik.js';
import { PRODUK, KEMASAN, kenali, modalProduk } from './produk.js';

export async function hitung(db, periode) {
  const awal = hari(periode - 1), akhir = hari(0);
  const [s, p, a] = await Promise.all([
    ambil(db, 'modal', 'kemasan', 'stok', 'terakhir', 'galat', 'galatIklan', 'toko'),
    db.prepare('SELECT sn, tgl, status, barang, bersih FROM pesanan WHERE tgl >= ? AND tgl <= ?').bind(awal, akhir).all(),
    db.prepare('SELECT tgl, biaya, omzet FROM iklan WHERE tgl >= ? AND tgl <= ?').bind(awal, akhir).all()
  ]);
  const kemasan = s.kemasan ?? KEMASAN;
  const h = {
    periode, kemasan, omzet: 0, laba: 0, harian: {}, labaHarian: {}, pesanan: 0, batal: 0, produk: {}, tanpaModal: new Set(), tanpaPenghasilan: 0,
    lengkap: { omzet: 0, potongan: 0, modal: 0, kemasan: 0 }, iklan: 0, iklanHarian: {}, omzetIklan: 0, adaIklan: a.results.length > 0,
    terakhir: s.terakhir, galat: s.galat, galatIklan: s.galatIklan, terhubung: !!s.toko,
    stok: (s.stok || []).filter((x) => kenali(x.sku) && x.stok <= 10).sort((x, y) => x.stok - y.stok)
  };
  for (const b of p.results) {
    const barang = JSON.parse(b.barang).filter((i) => kenali(i.sku));
    if (!barang.length) continue;
    if (BATAL.test(b.status)) { h.batal++; continue; }
    h.pesanan++;
    for (const i of barang) {
      const sku = i.sku, jenis = kenali(sku), modal = modalProduk(s.modal, jenis), omzet = i.harga * i.qty;
      h.omzet += omzet;
      h.harian[b.tgl] = (h.harian[b.tgl] || 0) + omzet;
      const x = h.produk[sku] ||= { nama: i.nama, variasi: i.variasi, qty: 0, omzet: 0, laba: 0, lengkap: true };
      x.qty += i.qty;
      x.omzet += omzet;
      if (modal === undefined) { h.tanpaModal.add(jenis.nama); x.lengkap = false; continue; }
      if (b.bersih === null) { h.tanpaPenghasilan++; x.lengkap = false; continue; }
      const masuk = b.bersih * i.porsi, bungkus = kemasan * i.porsi, laba = masuk - modal * i.qty - bungkus;
      x.laba += laba;
      h.laba += laba;
      h.labaHarian[b.tgl] = (h.labaHarian[b.tgl] || 0) + laba;
      h.lengkap.omzet += omzet;
      h.lengkap.potongan += omzet - masuk;
      h.lengkap.modal += modal * i.qty;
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

// Isian halaman Modal: satu baris per produk.
export async function isianModal(db) {
  const s = await ambil(db, 'modal', 'kemasan');
  return { kemasan: s.kemasan ?? KEMASAN, produk: PRODUK.map((p) => ({ ...p, modal: modalProduk(s.modal, p) })) };
}
