// Pembukuan: laba rugi per bulan dari pesanan Shopee, biaya iklan, dan catatan yang ditulis sendiri.
import { ambil } from './simpan.js';
import { BATAL, hari } from './tarik.js';
import { riwayatModal } from './produk.js';
import { pecah } from './hitung.js';

// arah 1 menambah laba, -1 mengurangi, 0 hanya dicatat (sudah terhitung lewat modal per pcs dan kemasan).
export const KATEGORI = {
  listrik: ['Listrik dan internet', -1], alat: ['Alat dan perawatan', -1], gaji: ['Upah', -1], lain: ['Pengeluaran lain', -1],
  bahan: ['Belanja bahan dan kemasan', 0], luar: ['Penjualan di luar Shopee', 1], masuk: ['Pemasukan lain', 1]
};

const kosong = () => ({ pesanan: 0, belum: 0, omzet: 0, potongan: 0, modal: 0, kemasan: 0, iklan: 0, tambah: 0, kurang: 0, bahan: 0 });
export const labaBersih = (r) => r.omzet - r.potongan - r.modal - r.kemasan - r.iklan + r.tambah - r.kurang;

export async function buku(db, bulan) {
  const tahun = bulan.slice(0, 4), awal = tahun + '-01-01', akhir = tahun + '-12-31';
  const [s, p, a, c, t] = await Promise.all([
    ambil(db, 'modalRiwayat', 'modal', 'kemasan', 'riwayat', 'terakhir'),
    db.prepare('SELECT sn, tgl, status, barang, bersih FROM pesanan WHERE tgl >= ? AND tgl <= ? ORDER BY tgl DESC, sn DESC').bind(awal, akhir).all(),
    db.prepare('SELECT substr(tgl, 1, 7) AS bulan, SUM(biaya) AS biaya FROM iklan WHERE tgl >= ? AND tgl <= ? GROUP BY 1').bind(awal, akhir).all(),
    db.prepare('SELECT id, tgl, kategori, ket, jumlah FROM catatan WHERE tgl >= ? AND tgl <= ? ORDER BY tgl DESC, id DESC').bind(awal, akhir).all(),
    db.prepare('SELECT MIN(tgl) AS awal FROM (SELECT MIN(tgl) AS tgl FROM pesanan UNION ALL SELECT MIN(tgl) FROM catatan)').first()
  ]);
  const riwayat = riwayatModal(s), rekap = {}, penjualan = [];
  const pada = (b) => rekap[b] ||= kosong();
  pada(bulan);
  for (const b of p.results) {
    if (BATAL.test(b.status)) continue;
    const barang = pecah(b, riwayat);
    if (!barang.length) continue;
    const r = pada(b.tgl.slice(0, 7)), lengkap = barang.every((i) => i.lengkap);
    r.pesanan++;
    const n = { sn: b.sn, tgl: b.tgl, selesai: b.status === 'COMPLETED', lengkap, barang: barang.map((i) => i.jenis.nama + (i.variasi ? ' ' + i.variasi : '') + (i.qty > 1 ? ' x' + i.qty : '')).join(', '), omzet: 0, potongan: 0, modal: 0, kemasan: 0 };
    for (const i of barang) {
      n.omzet += i.omzet;
      if (lengkap) for (const k of ['potongan', 'modal', 'kemasan']) n[k] += i[k];
    }
    if (lengkap) for (const k of ['omzet', 'potongan', 'modal', 'kemasan']) r[k] += n[k]; else r.belum++;
    if (b.tgl.startsWith(bulan)) penjualan.push(n);
  }
  for (const b of a.results) pada(b.bulan).iklan += b.biaya;
  for (const b of c.results) {
    const r = pada(b.tgl.slice(0, 7)), arah = KATEGORI[b.kategori]?.[1] ?? -1;
    r[arah > 0 ? 'tambah' : arah < 0 ? 'kurang' : 'bahan'] += b.jumlah;
  }
  return { bulan, tahun, kini: hari(0), pertama: (t?.awal || hari(0)).slice(0, 7), rekap, bulanIni: rekap[bulan], penjualan, catatan: c.results.filter((b) => b.tgl.startsWith(bulan)), riwayat: !!s.riwayat };
}

// Memeriksa isian catatan. Mengembalikan pesan kesalahan, atau menyimpan lalu mengembalikan tanggalnya.
export async function catat(db, f) {
  const tgl = String(f.get('tgl') || ''), kategori = String(f.get('kategori') || ''), ket = String(f.get('ket') || '').trim().slice(0, 200);
  const jumlah = Number(String(f.get('jumlah') || '').replace(/[Rp.\s]/gi, ''));
  const waktu = new Date(tgl + 'T00:00:00Z');
  if (!/^20\d\d-\d\d-\d\d$/.test(tgl) || Number.isNaN(+waktu) || waktu.toISOString().slice(0, 10) !== tgl || tgl > hari(0)) return { galat: 'Tanggal tidak benar atau melewati hari ini.' };
  if (!Object.hasOwn(KATEGORI, kategori)) return { galat: 'Pilih jenis transaksinya.' };
  if (!Number.isInteger(jumlah) || jumlah <= 0 || jumlah > 1e10) return { galat: 'Isi jumlah dengan angka rupiah, misalnya 150000.' };
  await db.prepare('INSERT INTO catatan (tgl, kategori, ket, jumlah) VALUES (?, ?, ?, ?)').bind(tgl, kategori, ket, jumlah).run();
  return { tgl };
}

// Berkas untuk Excel: dipisah titik koma sesuai pengaturan Indonesia. Teks yang mirip rumus dinetralkan.
export function berkas(d) {
  const sel = (v) => typeof v === 'number' ? String(Math.round(v)) : '"' + String(v).replace(/^([=+\-@\t\r])/, "'$1").replace(/"/g, '""') + '"';
  const baris = [['Tanggal', 'Jenis', 'Keterangan', 'No Pesanan', 'Status', 'Penjualan', 'Potongan Shopee', 'Modal', 'Kemasan', 'Pengaruh ke laba']];
  for (const n of d.penjualan) baris.push([n.tgl, 'Penjualan Shopee', n.barang, n.sn, n.lengkap ? (n.selesai ? 'Selesai' : 'Berjalan') : 'Belum lengkap', n.omzet, ...(n.lengkap ? [-n.potongan, -n.modal, -n.kemasan, n.omzet - n.potongan - n.modal - n.kemasan] : ['', '', '', 0])]);
  for (const c of d.catatan) { const [nama, arah] = KATEGORI[c.kategori] || ['Pengeluaran lain', -1]; baris.push([c.tgl, nama, c.ket + (arah ? '' : ' (' + c.jumlah + ', tidak mengurangi laba)'), '', '', '', '', '', '', arah * c.jumlah]); }
  if (d.bulanIni.iklan) baris.push([d.bulan, 'Iklan Shopee', 'Total sebulan', '', '', '', '', '', '', -d.bulanIni.iklan]);
  baris.push(['', 'Laba bersih', '', '', '', '', '', '', '', labaBersih(d.bulanIni)]);
  return new Response('\ufeff' + baris.map((b) => b.map(sel).join(';')).join('\r\n'), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="pembukuan-${d.bulan}.csv"` } });
}
