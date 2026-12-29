// Hanya produk di daftar ini yang ditarik dan dihitung. Dikenali dari awalan kode variasi (SKU) di Shopee.
// "modal" adalah nilai awal; yang disimpan lewat halaman Modal selalu diutamakan.
export const PRODUK = [
  { kode: 'PH-01', nama: 'Holder HP jaring tenis', modal: 20000 },
  { kode: 'KC-', nama: 'Fidget toy clicker' }
];
export const KEMASAN = 5000;

export const kenali = (sku) => PRODUK.find((p) => String(sku || '').trim().toUpperCase().startsWith(p.kode));

export function modalProduk(simpanan, p) {
  return simpanan && Object.hasOwn(simpanan, p.kode) ? simpanan[p.kode] : p.modal;
}
