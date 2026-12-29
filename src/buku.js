// Mesin hitung: satu-satunya tempat laba dihitung. Dasbor, Pesanan, Pembukuan, dan laporan unduhan memakai angka yang sama.
//
//   Diterima dari Shopee = penjualan - dipotong Shopee
//   Laba penjualan       = diterima - modal barang - kemasan
//   Hasil retur          = uang yang tetap diterima atau dipotong - modal barang yang hilang - kemasan
//   Laba bersih          = laba penjualan + hasil retur - iklan - PPN iklan + pemasukan lain - pengeluaran lain
//
// Tanggal mengikuti waktu pesanan dibuat (WIB). Pesanan batal dan belum dibayar tidak dihitung, kecuali Shopee memotong atau membayar sesuatu.
// Retur dihitung setelah Shopee memutuskan.
import { ambil } from './simpan.js';
import { hari, VERSI } from './tarik.js';
import { dataPertama } from './periode.js';
import { PPN_IKLAN, IKLAN_UNTUK, kenali, syarat, terpilih, modalPada, modalProduk, riwayatModal } from './produk.js';

// arah 1 menambah laba, -1 mengurangi, 0 hanya dicatat (sudah terhitung lewat modal per pcs dan kemasan).
export const KATEGORI = {
  listrik: ['Listrik dan internet', -1], alat: ['Alat dan perawatan', -1], gaji: ['Upah', -1], lain: ['Pengeluaran lain', -1],
  bahan: ['Belanja bahan dan kemasan', 0], luar: ['Penjualan di luar Shopee', 1], masuk: ['Pemasukan lain', 1]
};
export const RINCI = { admin: 'Biaya administrasi', layanan: 'Biaya layanan dan program', proses: 'Biaya proses pesanan', bayar: 'Biaya transaksi', voucher: 'Voucher dari Anda', afiliasi: 'Komisi afiliasi', sisa: 'Ongkir dan lainnya' };

export const KELOMPOK = { semua: 'Semua', berjalan: 'Berjalan', selesai: 'Selesai', retur: 'Retur', batal: 'Batal', belum: 'Belum dibayar' };
export const kelompok = (s) => (/CANCEL/.test(s) ? 'batal' : /RETURN/.test(s) ? 'retur' : /UNPAID/.test(s) ? 'belum' : s === 'COMPLETED' ? 'selesai' : 'berjalan');

const ANGKA = ['pesanan', 'omzet', 'dipotong', 'modal', 'kemasan', 'iklan', 'ppn', 'masuk', 'modalLuar', 'keluar', 'bahan', 'isiIklan', 'perkiraan', 'tunggu', 'retur', 'returDana', 'returModal', 'returKemas'];
export const kosong = () => ({ ...Object.fromEntries(ANGKA.map((k) => [k, 0])), rinci: Object.fromEntries(Object.keys(RINCI).map((k) => [k, 0])) });
export const gabung = (r, x) => { for (const k of ANGKA) r[k] += x[k]; for (const k in r.rinci) r.rinci[k] += x.rinci[k]; return r; };
export const diterima = (r) => r.omzet - r.dipotong;
export const labaJual = (r) => diterima(r) - r.modal - r.kemasan;
export const hasilRetur = (r) => r.returDana - r.returModal - r.returKemas;
export const labaBersih = (r) => labaJual(r) + hasilRetur(r) - r.iklan - r.ppn + r.masuk - r.modalLuar - r.keluar;
export const jumlah = (harian, dari = '', sampai = '9') => Object.entries(harian).reduce((r, [t, x]) => (t >= dari && t <= sampai ? gabung(r, x) : r), kosong());

// Membagi satu nilai rupiah menurut porsi tanpa kehilangan pembulatan: jumlah bagiannya selalu sama dengan nilainya.
function bagi(nilai, porsi) {
  let jalan = 0, sudah = 0;
  return porsi.map((p, i) => { jalan += p; const n = (i === porsi.length - 1 ? Math.round(nilai) : Math.round(nilai * jalan)) - sudah; sudah += n; return n; });
}

// Hasil akhir satu pesanan yang diretur, atau pesanan batal yang tetap ada mutasi uangnya.
// "saldo" adalah jumlah mutasi saldo untuk pesanan itu; undefined bila belum ada.
function nilaiRetur(b, k, R, saldo, bersih, omzet, porsi, modal, kemasan) {
  if (k === 'batal') return saldo ? { batal: true, dana: Math.round(saldo * porsi), modal: 0, kemas: 0 } : null;
  if (k !== 'retur') return null;
  const penuh = !R || R.dana >= omzet * .8, tunggu = !R || !/ACCEPTED|REFUND|CLOSED|COMPLETED/.test(R.status);
  // Tanpa mutasi saldo: retur penuh berarti tidak ada uang masuk, retur sebagian memakai penghasilan dari Shopee.
  const isi = b.rinci ? JSON.parse(b.rinci).isiIklan || 0 : 0, dana = saldo !== undefined ? saldo + (saldo > 0 ? isi : 0) : penuh ? Math.min(bersih ?? 0, 0) : bersih ?? 0;
  const barang = R?.barang || (penuh && !R?.solusi ? 'kembali' : 'hilang');
  return { ...R, pembeli: R?.dana || 0, tunggu, barang, dana: tunggu ? 0 : Math.round(dana * porsi), modal: tunggu || barang === 'kembali' ? 0 : modal, kemas: tunggu ? 0 : kemasan };
}

// Satu pesanan menjadi angka per barang. "rasio" dipakai sebagai perkiraan selama Shopee belum mengirim penghasilannya.
export function pecah(b, riwayat, rasio, R, saldo, pilih = { semua: true }) {
  const semua = JSON.parse(b.barang), porsi = semua.map((i) => i.porsi), berlaku = modalPada(riwayat, b.tgl), asal = kelompok(b.status), k = R && !/CANCEL|CLOSED/.test(R.status) ? 'retur' : asal;
  const nilai = semua.reduce((a, i) => a + i.harga * i.qty, 0), perkiraan = b.bersih === null;
  const bersih = bagi(perkiraan ? nilai * rasio : b.bersih, porsi), bungkus = bagi(berlaku.kemasan, porsi);
  const barang = semua.flatMap((i, n) => {
    const jenis = kenali(i);
    if (!terpilih(pilih, jenis)) return [];
    const satuan = modalProduk(berlaku, jenis), omzet = i.harga * i.qty, modal = (satuan || 0) * i.qty;
    return [{ sku: i.sku, variasi: i.variasi, qty: i.qty, porsi: i.porsi, jenis, omzet, dipotong: omzet - bersih[n], modal, kemasan: bungkus[n], laba: bersih[n] - modal - bungkus[n], tanpaModal: satuan === undefined }];
  });
  const n = (f) => barang.reduce((a, i) => a + i[f], 0);
  const milik = barang.reduce((a, i) => a + i.porsi, 0), retur = barang.length ? nilaiRetur(b, k, R, saldo, b.bersih, nilai, milik, n('modal'), n('kemasan')) : null;
  if (retur) retur.hasil = retur.dana - retur.modal - retur.kemas;
  return { retur, sn: b.sn, tgl: b.tgl, status: b.status, kelompok: k, dihitung: k === 'berjalan' || k === 'selesai', perkiraan, barang, omzet: n('omzet'), dipotong: n('dipotong'), modal: n('modal'), kemasan: n('kemasan'), laba: n('laba'), rinci: b.rinci ? JSON.parse(b.rinci) : null };
}

export async function muat(db, dari, sampai, pilih) {
  const [mana, kode] = syarat(pilih), pakaiIklan = terpilih(pilih, { kode: IKLAN_UNTUK });
  const [s, p, a, c, acuan, mulai, awal, rt, ms] = await Promise.all([
    ambil(db, 'modalRiwayat', 'modal', 'kemasan', 'ppnIklan', 'riwayat', 'terakhir', 'galat', 'galatIklan', 'toko', 'saldoIklan', 'galatSaldo', 'galatRetur', 'galatDana'),
    db.prepare('SELECT sn, tgl, status, barang, bersih, rinci FROM pesanan WHERE tgl >= ? AND tgl <= ? AND ' + mana + ' ORDER BY tgl DESC, sn DESC').bind(dari, sampai, ...kode).all(),
    db.prepare('SELECT tgl, biaya, dilihat, klik, pesanan, omzet FROM iklan WHERE tgl >= ? AND tgl <= ? ORDER BY tgl DESC').bind(dari, sampai).all(),
    db.prepare('SELECT id, tgl, kategori, ket, jumlah, barang, pcs FROM catatan WHERE tgl >= ? AND tgl <= ? ORDER BY tgl DESC, id DESC').bind(dari, sampai).all(),
    db.prepare("SELECT barang, bersih FROM pesanan WHERE bersih IS NOT NULL AND status NOT LIKE '%CANCEL%' AND status NOT LIKE '%RETURN%' AND sn NOT IN (SELECT sn FROM retur) AND " + mana + ' ORDER BY tgl DESC, sn DESC LIMIT 100').bind(...kode).all(),
    dataPertama(db, pilih),
    db.prepare('SELECT MIN(tgl) AS t FROM iklan').first(),
    // Permintaan retur yang dibatalkan pembeli diurutkan paling awal, supaya yang berlaku menimpanya.
    db.prepare("SELECT * FROM retur WHERE sn IN (SELECT sn FROM pesanan WHERE tgl >= ? AND tgl <= ?) ORDER BY status = 'CANCELLED' DESC, diubah").bind(dari, sampai).all(),
    db.prepare("SELECT sn, SUM(jumlah) AS n FROM mutasi WHERE jenis NOT IN ('tarik', 'iklan') AND sn IN (SELECT sn FROM pesanan WHERE tgl >= ? AND tgl <= ?) GROUP BY sn").bind(dari, sampai).all()
  ]);
  const riwayat = riwayatModal(s), ppn = s.ppnIklan ?? PPN_IKLAN, harian = {}, pada = (t) => harian[t] ||= kosong();
  // Rata-rata bagian yang diterima dari 30 pesanan terakhir; 72% bila belum ada data sama sekali.
  const contoh = acuan.results.map((b) => ({ bersih: b.bersih, isi: JSON.parse(b.barang) })).filter((b) => b.isi.every((i) => terpilih(pilih, kenali(i)))).slice(0, 30);
  const jual = contoh.reduce((n, b) => n + b.isi.reduce((m, i) => m + i.harga * i.qty, 0), 0), rasio = jual ? contoh.reduce((n, b) => n + b.bersih, 0) / jual : .72;
  const perSn = Object.fromEntries(rt.results.map((x) => [x.sn, x])), saldo = Object.fromEntries(ms.results.map((x) => [x.sn, x.n]));
  const tanpaModal = new Set(), pesanan = p.results.map((b) => pecah(b, riwayat, rasio, perSn[b.sn], saldo[b.sn], pilih)).filter((n) => n.barang.length);
  for (const n of pesanan) {
    const r = pada(n.tgl);
    if (n.retur) {
      if (n.retur.tunggu) r.tunggu++; else r.retur++;
      r.returDana += n.retur.dana; r.returModal += n.retur.modal; r.returKemas += n.retur.kemas;
      if (n.retur.modal === 0 && n.retur.barang === 'hilang' && !n.retur.tunggu) for (const i of n.barang) if (i.tanpaModal) tanpaModal.add(i.jenis.nama);
    }
    if (!n.dihitung) continue;
    r.pesanan++;
    for (const k of ['omzet', 'dipotong', 'modal', 'kemasan']) r[k] += n[k];
    for (const i of n.barang) if (i.tanpaModal) tanpaModal.add(i.jenis.nama);
    if (n.perkiraan) { r.perkiraan++; r.rinci.sisa += n.dipotong; continue; }
    let sisa = n.dipotong;
    const porsi = n.barang.reduce((t, i) => t + i.porsi, 0);
    for (const k in RINCI) if (k !== 'sisa') { const v = Math.round((n.rinci?.[k] || 0) * porsi); r.rinci[k] += v; sisa -= v; }
    r.rinci.sisa += sisa;
    r.isiIklan += Math.round((n.rinci?.isiIklan || 0) * porsi);
  }
  const iklan = a.results.map((b) => ({ ...b, biaya: Math.round(b.biaya), ppn: Math.round(b.biaya * ppn / 100) }));
  // Biaya iklan berlaku untuk seluruh toko, jadi hanya dibebankan bila produk yang diiklankan ikut dipilih.
  if (pakaiIklan) for (const b of iklan) if (b.biaya) { const r = pada(b.tgl); r.iklan += b.biaya; r.ppn += b.ppn; }
  const catatan = c.results.map((b) => {
    const jenis = b.kategori === 'luar' && b.barang ? pilih.daftar.find((x) => x.kode === b.barang) || { kode: b.barang, nama: 'Produk lain' } : null, satuan = jenis ? modalProduk(modalPada(riwayat, b.tgl), jenis) : 0;
    if (jenis && terpilih(pilih, jenis) && satuan === undefined) tanpaModal.add(jenis.nama);
    return { ...b, jenis: jenis || null, modal: (satuan || 0) * (b.pcs || 0) };
  }).filter((b) => !b.jenis || terpilih(pilih, b.jenis));
  for (const b of catatan) {
    const arah = KATEGORI[b.kategori]?.[1] ?? -1, r = pada(b.tgl);
    r[arah > 0 ? 'masuk' : arah < 0 ? 'keluar' : 'bahan'] += b.jumlah;
    r.modalLuar += b.modal;
  }
  // Shopee hanya menyimpan data iklan beberapa bulan. Penjualan sebelum itu labanya belum dikurangi iklan.
  const tanpaIklan = pakaiIklan && awal?.t && pesanan.some((n) => n.dihitung && n.tgl < awal.t) ? awal.t : '';
  return { pilih, pakaiIklan, tanpaIklan, harian, pesanan, iklan, catatan, riwayat, ppn, tanpaModal, mulai, s, lengkap: s.riwayat === VERSI };
}

// Baris tabel Pembukuan: per hari, per bulan, atau per tahun. Hari tanpa transaksi tetap ditulis supaya tidak ada yang terlewat.
export async function buku(db, periode, pilih) {
  const { dari, sampai, lihat } = periode, d = await muat(db, dari, sampai, pilih), panjang = { harian: 10, bulanan: 7, tahunan: 4 }[lihat], baris = {};
  const awal = d.mulai > dari ? d.mulai : dari;
  for (let t = Date.parse(awal); t <= Date.parse(sampai); t += 86400000) baris[new Date(t).toISOString().slice(0, panjang)] ||= kosong();
  for (const t in d.harian) gabung(baris[t.slice(0, panjang)] ||= kosong(), d.harian[t]);
  return { ...d, periode, kini: hari(0), total: jumlah(d.harian), baris: Object.entries(baris).sort((a, b) => (a[0] < b[0] ? 1 : -1)) };
}

// Memeriksa isian catatan. Mengembalikan pesan kesalahan, atau menyimpan lalu mengembalikan tanggalnya.
export async function catat(db, f, daftar) {
  const isi = (k) => String(f.get(k) || '').trim(), uang = (k) => Number(isi(k).replace(/[Rp.\s]/gi, '') || NaN);
  const tgl = isi('tgl'), kategori = isi('kategori'), ket = isi('ket').slice(0, 200), jumlah = uang('jumlah'), waktu = new Date(tgl + 'T00:00:00Z');
  if (!/^20\d\d-\d\d-\d\d$/.test(tgl) || Number.isNaN(+waktu) || waktu.toISOString().slice(0, 10) !== tgl || tgl > hari(0)) return { galat: 'Tanggal tidak benar atau melewati hari ini.' };
  if (!Object.hasOwn(KATEGORI, kategori)) return { galat: 'Pilih jenis transaksinya.' };
  if (!Number.isInteger(jumlah) || jumlah <= 0 || jumlah > 1e10) return { galat: 'Isi jumlah dengan angka rupiah, misalnya 150000.' };
  let barang = null, pcs = null;
  if (kategori === 'luar' && isi('barang')) {
    barang = daftar.find((p) => p.kode === isi('barang'))?.kode;
    pcs = uang('pcs');
    if (!barang || !Number.isInteger(pcs) || pcs <= 0 || pcs > 100000) return { galat: 'Isi jumlah barang (pcs) yang terjual di luar Shopee.' };
  }
  await db.prepare('INSERT INTO catatan (tgl, kategori, ket, jumlah, barang, pcs) VALUES (?, ?, ?, ?, ?, ?)').bind(tgl, kategori, ket, jumlah, barang, pcs).run();
  return { tgl };
}

// Berkas untuk Excel: dipisah titik koma sesuai pengaturan Indonesia. Teks yang mirip rumus dinetralkan.
export function berkas(d) {
  const sel = (v) => typeof v === 'number' ? String(Math.round(v)) : '"' + String(v).replace(/^([=+\-@\t\r])/, "'$1").replace(/"/g, '""') + '"';
  const judul = ['Tanggal', 'Jenis', 'Keterangan', 'No Pesanan', 'Status', 'Penjualan', 'Dipotong Shopee', 'Modal barang', 'Kemasan', 'Iklan', 'PPN iklan', 'Pemasukan lain', 'Pengeluaran lain', 'Laba'];
  const isi = [];
  const tulis = (tgl, jenis, ket, sn, status, a) => {
    const n = ['omzet', 'dipotong', 'modal', 'kemasan', 'iklan', 'ppn', 'masuk', 'keluar'].map((k, i) => (i === 0 || i === 6 ? 1 : -1) * (a[k] || 0) || 0);
    isi.push([tgl, jenis, ket, sn, status, ...n, n.reduce((x, y) => x + y, 0)]);
  };
  for (const n of d.pesanan) if (n.dihitung) tulis(n.tgl, 'Penjualan Shopee', n.barang.map((i) => i.jenis.nama + (i.variasi ? ' ' + i.variasi : '') + ' x' + i.qty).join(', '), n.sn, (n.kelompok === 'selesai' ? 'Selesai' : 'Berjalan') + (n.perkiraan ? ', potongan perkiraan' : ''), n);
  for (const n of d.pesanan) if (n.retur && !n.retur.tunggu) tulis(n.tgl, n.retur.batal ? 'Pesanan batal' : 'Retur', n.barang.map((i) => i.jenis.nama + (i.variasi ? ' ' + i.variasi : '') + ' x' + i.qty).join(', '), n.sn, n.retur.batal ? 'Batal' : 'Retur', { modal: n.retur.modal, kemasan: n.retur.kemas, ...(n.retur.dana < 0 ? { keluar: -n.retur.dana } : { masuk: n.retur.dana }) });
  if (d.pakaiIklan) for (const b of d.iklan) if (b.biaya) tulis(b.tgl, 'Iklan Shopee', '', '', '', { iklan: b.biaya, ppn: b.ppn });
  for (const c of d.catatan) {
    const [nama, arah] = KATEGORI[c.kategori] || ['Pengeluaran lain', -1], ket = [c.ket, c.jenis ? c.jenis.nama + ' x' + c.pcs : '', arah ? '' : 'Rp' + c.jumlah + ' tidak mengurangi laba'].filter(Boolean).join(', ');
    tulis(c.tgl, nama, ket, '', '', arah > 0 ? { masuk: c.jumlah, modal: c.modal } : arah < 0 ? { keluar: c.jumlah } : {});
  }
  isi.sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0));
  const total = isi.reduce((r, b) => r.map((v, i) => v + b[i + 5]), Array(9).fill(0));
  const baris = [judul, ...isi, ['', 'Jumlah', '', '', '', ...total]];
  return new Response('\ufeff' + baris.map((b) => b.map(sel).join(';')).join('\r\n'), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="pembukuan-${d.periode.dari > d.mulai ? d.periode.dari : d.mulai}-sampai-${d.periode.sampai}.csv"` } });
}
