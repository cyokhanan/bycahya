// Hanya produk di daftar ini yang ditarik dan dihitung. Dikenali dari awalan kode variasi (SKU) di Shopee.
// "modal" adalah nilai awal; yang disimpan lewat halaman Modal selalu diutamakan.
export const PRODUK = [
  { kode: 'PH-01', nama: 'Holder HP jaring tenis', modal: 20000 },
  { kode: 'KC-', nama: 'Fidget toy clicker' }
];
export const KEMASAN = 5000;
export const PPN_IKLAN = 11; // persen, dipungut Shopee saat isi saldo iklan

export const kenali = (sku) => PRODUK.find((p) => String(sku || '').trim().toUpperCase().startsWith(p.kode));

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
  const akhir = lama.at(-1), sama = akhir && akhir.kemasan === baru.kemasan && PRODUK.every((p) => modalProduk(akhir, p) === modalProduk(baru, p));
  return sama ? lama : [...lama, { ...baru, mulai: lama.length ? hariIni : '' }];
}
