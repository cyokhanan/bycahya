// Produk utama, dikenali dari awalan kode variasi (SKU) di Shopee. Produk lain di katalog dikenali dari nomor produknya.
// "modal" adalah nilai awal; yang disimpan lewat halaman Modal selalu diutamakan.
export const PRODUK = [
  { kode: 'PH-01', nama: 'Holder HP jaring tenis', modal: 20000 },
  { kode: 'KC-', nama: 'Fidget toy clicker' }
];
export const KEMASAN = 5000;
export const PPN_IKLAN = 11; // persen, dipungut Shopee saat isi saldo iklan

// Yang dihitung bila tidak ada pilihan, dan produk yang menanggung biaya iklan toko.
export const BAWAAN = 'PH-01', IKLAN_UNTUK = 'PH-01';

const ringkas = (t) => { const n = String(t || '').trim(); return n.length > 60 ? n.slice(0, 59).trimEnd() + '…' : n; };
export function kenali({ sku, id, nama }) {
  return PRODUK.find((p) => String(sku || '').trim().toUpperCase().startsWith(p.kode)) || (id ? { kode: 'i' + id, nama: ringkas(nama) || 'Produk ' + id } : { kode: 'lain', nama: 'Produk lain' });
}
export const daftarProduk = (katalog) => [...PRODUK, ...Object.entries(katalog || {}).filter(([k]) => !PRODUK.some((p) => p.kode === k)).map(([kode, nama]) => ({ kode, nama })).sort((a, b) => a.nama.localeCompare(b.nama))];

// Pilihan produk dari cookie: "semua", atau kode yang dipisah "~". Kode yang tidak dikenal diabaikan.
export function bacaPilihan(cookie, katalog) {
  const isi = /(?:^|;\s*)produk=([\w~-]*)/.exec(cookie || '')?.[1] || '', daftar = daftarProduk(katalog);
  if (isi === 'semua') return { semua: true, kode: daftar.map((p) => p.kode), daftar, label: 'Semua produk' };
  const diminta = isi.split('~'), ada = daftar.filter((p) => diminta.includes(p.kode)).slice(0, 40), dipilih = ada.length ? ada : daftar.filter((p) => p.kode === BAWAAN);
  return { semua: false, kode: dipilih.map((p) => p.kode), daftar, label: dipilih.length > 2 ? dipilih.length + ' produk' : dipilih.map((p) => p.nama).join(' dan ') };
}
export const terpilih = (pilih, jenis) => pilih.semua || pilih.kode.includes(jenis.kode);
// Potongan syarat SQL untuk kolom "kode" berikut isiannya.
export const syarat = (pilih, kolom = 'kode') => (pilih.semua ? ['1', []] : ['(' + pilih.kode.map(() => `instr(${kolom}, ?) > 0`).join(' OR ') + ')', pilih.kode.map((k) => '|' + k + '|')]);

const isi = (o, k) => (o && Object.hasOwn(o, k) ? o[k] : undefined);

// Riwayat modal: [{ mulai, modal, kemasan }], urut tanggal. Pesanan memakai modal yang berlaku pada tanggalnya,
// supaya pembukuan lama tidak berubah saat harga bahan berubah.
export function riwayatModal(s) {
  return s.modalRiwayat || [{ mulai: '', modal: s.modal || {}, kemasan: s.kemasan ?? KEMASAN }];
}
export function modalPada(riwayat, tgl) {
  return riwayat.findLast((r) => r.mulai <= tgl) || riwayat[0];
}
export const modalProduk = (berlaku, p) => isi(berlaku.modal, p.kode) ?? p.modal;

export function ubahModal(riwayat, baru, hariIni, semua) {
  if (semua) return [{ ...baru, mulai: '' }];
  // Produk yang sebelumnya kosong ikut diisi ke belakang, karena memang belum pernah punya modal.
  const lama = riwayat.filter((r) => r.mulai !== hariIni).map((r) => ({ ...r, modal: { ...baru.modal, ...r.modal } }));
  const akhir = lama.at(-1), sama = akhir && akhir.kemasan === baru.kemasan && [...PRODUK, ...Object.keys({ ...akhir.modal, ...baru.modal }).filter((k) => !PRODUK.some((p) => p.kode === k)).map((kode) => ({ kode }))].every((p) => modalProduk(akhir, p) === modalProduk(baru, p));
  return sama ? lama : [...lama, { ...baru, mulai: lama.length ? hariIni : '' }];
}
