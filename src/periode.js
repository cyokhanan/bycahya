// Periode laporan dari alamat halaman: pilihan cepat (?p=), rentang tanggal (?dari=&sampai=), atau rentang bulan (?bulan1=&bulan2=).
import { hari } from './tarik.js';
import { IKLAN_UNTUK, syarat, terpilih } from './produk.js';

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export const tanggal = (t) => Number(t.slice(8)) + ' ' + BULAN[t.slice(5, 7) - 1].slice(0, 3) + ' ' + t.slice(0, 4);
export const namaBulan = (b) => BULAN[b.slice(5, 7) - 1] + ' ' + b.slice(0, 4);
export const geser = (b, n) => { const d = new Date(b + '-15T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
const akhirBulan = (b) => new Date(Date.UTC(b.slice(0, 4), b.slice(5), 0)).toISOString().slice(0, 10);

export const NAMA = { hari: 'Hari ini', h7: '7 hari', h30: '30 hari', bulan: 'Bulan ini', lalu: 'Bulan lalu', tahun: 'Tahun ini', tahunLalu: 'Tahun lalu', semua: 'Semua tahun' };
export const HARIAN = ['hari', 'h7', 'h30', 'bulan', 'tahun'];
// Pilihan periode untuk tiap cara melihat Pembukuan; yang kedua adalah bawaannya.
export const LIHAT = { harian: ['Harian', ['hari', 'h7', 'bulan', 'lalu'], 'bulan'], bulanan: ['Bulanan', ['tahun', 'tahunLalu'], 'tahun'], tahunan: ['Tahunan', ['semua'], 'semua'] };

const tglBenar = (t) => /^20\d\d-\d\d-\d\d$/.test(t || '') && !Number.isNaN(Date.parse(t)) && new Date(t).toISOString().slice(0, 10) === t;
const blnBenar = (b) => /^20\d\d-(0[1-9]|1[0-2])$/.test(b || '');
const urut = (a, b, batas) => [a, b].map((x) => (x > batas ? batas : x)).sort();

export function bacaLihat(q) {
  const lihat = Object.hasOwn(LIHAT, q.get('lihat') || '') ? q.get('lihat') : 'harian', p = bacaPeriode(q, LIHAT[lihat][1], LIHAT[lihat][2]);
  // Satu tahun penuh dibaca sebagai "tahun 2026", bukan "Januari sampai Desember 2026".
  const th = p.dari.slice(0, 4), penuh = lihat === 'bulanan' && p.k === 'bln' && p.dari === th + '-01-01' && (p.sampai === th + '-12-31' || p.sampai === hari(0) && th === p.sampai.slice(0, 4) && q.get('bulan2') === th + '-12');
  return { ...p, ...(penuh ? { label: 'tahun ' + th, k: { [hari(0).slice(0, 4)]: 'tahun', [hari(0).slice(0, 4) - 1]: 'tahunLalu' }[th] || p.k } : {}), lihat, kueri: 'lihat=' + lihat + '&' + p.kueri };
}

export function bacaPeriode(q, izin, bawaan) {
  const kini = hari(0), bln = kini.slice(0, 7), dasar = { izin };
  const d1 = q.get('dari'), d2 = q.get('sampai'), b1 = q.get('bulan1') || q.get('bulan'), b2 = q.get('bulan2') || b1;
  if (tglBenar(d1) && tglBenar(d2)) {
    const [dari, sampai] = urut(d1, d2, kini);
    return { ...dasar, k: 'tgl', dari, sampai, label: dari === sampai ? tanggal(dari) : tanggal(dari) + ' sampai ' + tanggal(sampai), kueri: `dari=${dari}&sampai=${sampai}` };
  }
  if (blnBenar(b1) && blnBenar(b2)) {
    const [x, y] = urut(b1, b2, bln), ujung = akhirBulan(y), cepat = x !== y ? '' : x === bln ? 'bulan' : x === geser(bln, -1) ? 'lalu' : '';
    return { ...dasar, k: izin.includes(cepat) ? cepat : 'bln', dari: x + '-01', sampai: ujung > kini ? kini : ujung, label: x === y ? namaBulan(x) : namaBulan(x) + ' sampai ' + namaBulan(y), kueri: x === y ? 'bulan=' + x : `bulan1=${x}&bulan2=${y}` };
  }
  const p = q.get('p'), k = izin.includes(p) ? p : bawaan, lalu = geser(bln, -1), th = Number(kini.slice(0, 4));
  const [dari, sampai, label] = {
    hari: [kini, kini, 'hari ini'], h7: [hari(6), kini, '7 hari terakhir'], h30: [hari(29), kini, '30 hari terakhir'], bulan: [bln + '-01', kini, namaBulan(bln)],
    lalu: [lalu + '-01', akhirBulan(lalu), namaBulan(lalu)], tahun: [th + '-01-01', kini, 'tahun ' + th + ' sampai hari ini'],
    tahunLalu: [(th - 1) + '-01-01', (th - 1) + '-12-31', 'tahun ' + (th - 1)], semua: ['2020-01-01', kini, 'semua tahun']
  }[k];
  return { ...dasar, k, dari, sampai, label, kueri: 'p=' + k };
}

// Titik grafik: per hari, atau per bulan bila rentangnya lebih dari 62 hari.
export function titik(p, mulai) {
  const awal = mulai && mulai > p.dari ? mulai : p.dari, lama = Math.round((Date.parse(p.sampai) - Date.parse(awal)) / 86400000) + 1, daftar = [];
  if (lama > 62) {
    for (let b = awal.slice(0, 7); b <= p.sampai.slice(0, 7); b = geser(b, 1)) daftar.push(b);
    return { daftar, satuan: 'bulan', kunci: (t) => t.slice(0, 7), nama: (b) => BULAN[b.slice(5) - 1].slice(0, 3) + ' ' + b.slice(2, 4) };
  }
  for (let i = 0; i < lama; i++) daftar.push(new Date(Date.parse(awal) + i * 86400000).toISOString().slice(0, 10));
  return { daftar, satuan: 'hari', kunci: (t) => t, nama: (t) => t.slice(8) + '/' + t.slice(5, 7) };
}
export function jumlahkan(T, data) {
  const isi = {};
  for (const t in data) isi[T.kunci(t)] = (isi[T.kunci(t)] || 0) + data[t];
  return isi;
}

export async function dataPertama(db, pilih) {
  const [mana, isi] = syarat(pilih), iklan = terpilih(pilih, { kode: IKLAN_UNTUK }) ? '' : ' AND 0';
  const r = await db.prepare('SELECT MIN(tgl) AS t FROM (SELECT MIN(tgl) AS tgl FROM pesanan WHERE ' + mana + ' UNION ALL SELECT MIN(tgl) FROM iklan WHERE biaya > 0' + iklan + ' UNION ALL SELECT MIN(tgl) FROM catatan)').bind(...isi).first();
  return r?.t || hari(0);
}
