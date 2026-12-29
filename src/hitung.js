import { ambil } from './simpan.js';
import { BATAL, hari } from './tarik.js';
import { dataPertama } from './periode.js';
import { PRODUK, kenali, modalProduk, modalPada, riwayatModal } from './produk.js';

// Memecah satu pesanan menjadi angka per barang. "laba" kosong bila modal atau penghasilannya belum ada.
export function pecah(b, riwayat) {
  const berlaku = modalPada(riwayat, b.tgl);
  return JSON.parse(b.barang).filter((i) => kenali(i.sku)).map((i) => {
    const jenis = kenali(i.sku), satuan = modalProduk(berlaku, jenis), omzet = i.harga * i.qty;
    const x = { ...i, jenis, omzet, tanpaModal: satuan === undefined, lengkap: satuan !== undefined && b.bersih !== null };
    if (!x.lengkap) return x;
    x.potongan = omzet - b.bersih * i.porsi;
    x.modal = satuan * i.qty;
    x.kemasan = berlaku.kemasan * i.porsi;
    x.laba = omzet - x.potongan - x.modal - x.kemasan;
    return x;
  });
}

export async function hitung(db, periode) {
  const { dari, sampai } = periode, kini = hari(0), dekat = hari(7) < dari ? hari(7) : dari;
  const [s, p, a, mulai] = await Promise.all([
    ambil(db, 'modalRiwayat', 'modal', 'kemasan', 'terakhir', 'galat', 'galatIklan', 'toko', 'saldoIklan', 'galatSaldo'),
    db.prepare('SELECT sn, tgl, status, barang, bersih FROM pesanan WHERE (tgl >= ? AND tgl <= ?) OR tgl = ?').bind(dari, sampai, kini).all(),
    db.prepare('SELECT tgl, biaya, omzet FROM iklan WHERE tgl >= ? AND tgl <= ?').bind(dekat, kini).all(),
    dataPertama(db)
  ]);
  const riwayat = riwayatModal(s), kemasan = riwayat.at(-1).kemasan;
  const h = {
    periode, mulai, omzetHariIni: 0, iklanDekat: {}, kemasan, omzet: 0, laba: 0, harian: {}, labaHarian: {}, pesanan: 0, batal: 0, produk: {}, tanpaModal: new Set(), tanpaPenghasilan: 0,
    lengkap: { omzet: 0, potongan: 0, modal: 0, kemasan: 0 }, iklan: 0, iklanHarian: {}, omzetIklan: 0, adaIklan: false,
    terakhir: s.terakhir, galat: s.galat, galatIklan: s.galatIklan, terhubung: !!s.toko, saldo: s.saldoIklan, galatSaldo: s.galatSaldo
  };
  for (const b of p.results) {
    const barang = pecah(b, riwayat);
    if (!barang.length) continue;
    const batal = BATAL.test(b.status);
    if (b.tgl === kini && !batal) h.omzetHariIni += barang.reduce((n, i) => n + i.omzet, 0);
    if (b.tgl < dari || b.tgl > sampai) continue;
    if (batal) { h.batal++; continue; }
    h.pesanan++;
    for (const i of barang) {
      h.omzet += i.omzet;
      h.harian[b.tgl] = (h.harian[b.tgl] || 0) + i.omzet;
      const x = h.produk[i.sku] ||= { jenis: i.jenis.nama, variasi: i.variasi, qty: 0, omzet: 0, laba: 0, lengkap: true };
      x.qty += i.qty;
      x.omzet += i.omzet;
      if (!i.lengkap) {
        x.lengkap = false;
        if (i.tanpaModal) h.tanpaModal.add(i.jenis.nama); else h.tanpaPenghasilan++;
        continue;
      }
      x.laba += i.laba;
      h.laba += i.laba;
      h.labaHarian[b.tgl] = (h.labaHarian[b.tgl] || 0) + i.laba;
      for (const k of ['omzet', 'potongan', 'modal', 'kemasan']) h.lengkap[k] += i[k];
    }
  }
  for (const b of a.results) {
    h.iklanDekat[b.tgl] = b.biaya;
    if (b.tgl < dari || b.tgl > sampai) continue;
    h.adaIklan = true;
    h.iklan += b.biaya;
    h.iklanHarian[b.tgl] = b.biaya;
    h.omzetIklan += b.omzet;
  }
  return h;
}

// Isian halaman Modal: satu baris per produk.
export async function isianModal(db) {
  const kini = riwayatModal(await ambil(db, 'modalRiwayat', 'modal', 'kemasan')).at(-1);
  return { kemasan: kini.kemasan, mulai: kini.mulai, produk: PRODUK.map((p) => ({ ...p, modal: modalProduk(kini, p) })) };
}
