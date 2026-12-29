// Data untuk halaman Pesanan, Iklan, dan Stok.
import { ambil } from './simpan.js';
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
