// Ringkasan untuk Dasbor dan isian halaman Modal.
import { ambil } from './simpan.js';
import { hari } from './tarik.js';
import { muat, jumlah, kosong } from './buku.js';
import { PRODUK, PPN_IKLAN, modalProduk, riwayatModal } from './produk.js';

export async function hitung(db, periode) {
  const { dari, sampai } = periode, kini = hari(0), d = await muat(db, hari(7) < dari ? hari(7) : dari, kini), masuk = (t) => t >= dari && t <= sampai;
  const ulasan = (await db.prepare("SELECT COUNT(*) AS n FROM ulasan WHERE bintang BETWEEN 1 AND 3 AND balasan = ''").first()).n;
  const produk = {}, status = {}, omzetIklan = d.iklan.reduce((a, b) => a + (masuk(b.tgl) ? b.omzet : 0), 0);
  for (const n of d.pesanan) {
    if (!masuk(n.tgl)) continue;
    status[n.kelompok] = (status[n.kelompok] || 0) + 1;
    if (!n.dihitung) continue;
    for (const i of n.barang) {
      const x = produk[i.sku] ||= { jenis: i.jenis.nama, variasi: i.variasi, qty: 0, omzet: 0, laba: 0, tanpaModal: false };
      x.qty += i.qty;
      x.omzet += i.omzet;
      x.laba += i.laba;
      x.tanpaModal ||= i.tanpaModal;
    }
  }
  return {
    ...d, ulasan, periode, produk, status, omzetIklan, total: jumlah(d.harian, dari, sampai), hariIni: d.harian[kini] || kosong(),
    iklanHarian: Object.fromEntries(d.iklan.map((b) => [b.tgl, b.biaya])), adaIklan: d.iklan.some((b) => masuk(b.tgl)),
    dalam: Object.fromEntries(Object.entries(d.harian).filter(([t]) => masuk(t)))
  };
}

// Isian halaman Modal: satu baris per produk.
export async function isianModal(db) {
  const s = await ambil(db, 'modalRiwayat', 'modal', 'kemasan', 'ppnIklan'), kini = riwayatModal(s).at(-1);
  return { kemasan: kini.kemasan, mulai: kini.mulai, ppn: s.ppnIklan ?? PPN_IKLAN, produk: PRODUK.map((p) => ({ ...p, modal: modalProduk(kini, p) })) };
}
