import { ambil, taruh, kunci, lepas } from './simpan.js';
import { sambung } from './shopee.js';
import { kenali } from './produk.js';

const BATAL = /CANCEL|UNPAID|RETURN/;
const JATAH = 26; // panggilan Shopee per putaran; paket gratis membatasi 50 permintaan keluar termasuk database

export const tgl = (ms) => new Date(ms + 7 * 3600000).toISOString().slice(0, 10); // WIB
export const hari = (mundur) => tgl(Date.now() - mundur * 86400000);
const balik = (t) => t.split('-').reverse().join('-');

function tugasBaru() {
  const s = Math.floor(Date.now() / 1000);
  return { mulai: Date.now(), tahap: 'daftar', jendela: [[s - 30 * 86400, s - 15 * 86400], [s - 15 * 86400, s]], cursor: '', sn: [], offset: 0, item: [], model: [], stok: [], gagal: 0 };
}

const TAHAP = {
  async daftar(t, api) {
    if (!t.jendela.length) { t.sn = [...new Set(t.sn)]; t.tahap = 'rincian'; return 0; }
    const [dari, sampai] = t.jendela[0];
    const r = await api('/api/v2/order/get_order_list', { time_range_field: 'create_time', time_from: dari, time_to: sampai, page_size: 100, cursor: t.cursor });
    t.sn.push(...(r.order_list || []).map((o) => o.order_sn));
    t.cursor = r.more ? r.next_cursor : '';
    if (!r.more) t.jendela.shift();
    return 1;
  },

  async rincian(t, api, db) {
    if (!t.sn.length) { t.tahap = 'penghasilan'; return 0; }
    const r = await api('/api/v2/order/get_order_detail', { order_sn_list: t.sn.slice(0, 50).join(','), response_optional_fields: 'item_list' });
    const milik = (o) => o.item_list.some((i) => kenali(i.model_sku || i.item_sku));
    const baris = r.order_list.filter(milik).map((o) => {
      const total = o.item_list.reduce((a, i) => a + i.model_discounted_price * i.model_quantity_purchased, 0);
      // Penghasilan dan kemasan dibagi ke tiap barang menurut porsi harganya.
      const barang = o.item_list.map((i) => ({
        sku: String(i.model_sku || i.item_sku || '').trim(), nama: i.item_name, variasi: i.model_name || '', qty: i.model_quantity_purchased, harga: i.model_discounted_price,
        porsi: total ? i.model_discounted_price * i.model_quantity_purchased / total : 1 / o.item_list.length
      }));
      return db.prepare('INSERT INTO pesanan (sn, tgl, status, barang) VALUES (?, ?, ?, ?) ON CONFLICT (sn) DO UPDATE SET status = excluded.status, barang = excluded.barang')
        .bind(o.order_sn, tgl(o.create_time * 1000), o.order_status, JSON.stringify(barang));
    });
    if (baris.length) await db.batch(baris);
    t.sn = t.sn.slice(50);
    return 1;
  },

  // Penghasilan ditarik kalau belum ada, statusnya berubah, atau pesanan belum selesai dan angkanya sudah lewat 20 jam.
  async penghasilan(t, api, db, sisa) {
    const r = await db.prepare(`SELECT sn, status FROM pesanan WHERE tgl >= ? AND cek < ? AND status NOT LIKE '%CANCEL%' AND status NOT LIKE '%UNPAID%' AND status NOT LIKE '%RETURN%'
      AND (bersih IS NULL OR cekStatus IS NOT status OR (status <> 'COMPLETED' AND cek < ?)) LIMIT ?`)
      .bind(hari(30), t.mulai, Date.now() - 72000000, Math.min(5, sisa)).all();
    if (!r.results.length) { t.tahap = 'item'; return 0; }
    const hasil = await Promise.all(r.results.map(async ({ sn }) => {
      try { return (await api('/api/v2/payment/get_escrow_detail', { order_sn: sn })).order_income.escrow_amount; } catch (e) { console.log(sn + ': ' + e.message); return null; }
    }));
    await db.batch(r.results.map((o, i) => db.prepare('UPDATE pesanan SET bersih = COALESCE(?, bersih), cek = ?, cekStatus = CASE WHEN ? IS NULL THEN cekStatus ELSE ? END WHERE sn = ?')
      .bind(hasil[i], Date.now(), hasil[i], o.status, o.sn)));
    return hasil.length;
  },

  async item(t, api) {
    const r = await api('/api/v2/product/get_item_list', { offset: t.offset, page_size: 100, item_status: 'NORMAL' });
    t.item.push(...(r.item || []).map((i) => i.item_id));
    t.offset = r.next_offset;
    if (!r.has_next_page) t.tahap = 'info';
    return 1;
  },

  async info(t, api) {
    if (!t.item.length) { t.tahap = 'model'; return 0; }
    const r = await api('/api/v2/product/get_item_base_info', { item_id_list: t.item.slice(0, 50).join(',') });
    for (const i of r.item_list) {
      if (i.has_model) t.model.push([i.item_id, i.item_name]);
      else if (kenali(i.item_sku)) t.stok.push({ sku: String(i.item_sku || '').trim(), nama: i.item_name, variasi: '', stok: i.stock_info_v2.summary_info.total_available_stock });
    }
    t.item = t.item.slice(50);
    return 1;
  },

  async model(t, api, db) {
    if (!t.model.length) { await taruh(db, { stok: t.stok }); t.tahap = 'iklan'; return 0; }
    const [id, nama] = t.model[0];
    const r = await api('/api/v2/product/get_model_list', { item_id: id });
    t.stok.push(...r.model.filter((m) => kenali(m.model_sku)).map((m) => ({ sku: String(m.model_sku || '').trim(), nama, variasi: m.model_name || '', stok: m.stock_info_v2.summary_info.total_available_stock })));
    t.model.shift();
    return 1;
  },

  // Gagal menarik iklan tidak boleh menggagalkan pesanan dan stok. Data iklan lama dibiarkan.
  async iklan(t, api, db) {
    let galatIklan = '';
    try {
      const r = await api('/api/v2/ads/get_all_cpc_ads_daily_performance', { start_date: balik(hari(29)), end_date: balik(hari(0)) });
      const daftar = Array.isArray(r) ? r : (r && r.ads_performance_list) || [];
      if (!daftar.length) throw new Error('Shopee tidak mengirim data iklan.');
      await db.batch(daftar.map((d) => {
        if (d.expense === undefined || !/^\d\d-\d\d-\d{4}$/.test(d.date)) throw new Error('Format data iklan tidak dikenal.');
        return db.prepare('INSERT INTO iklan VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (tgl) DO UPDATE SET biaya = excluded.biaya, dilihat = excluded.dilihat, klik = excluded.klik, pesanan = excluded.pesanan, omzet = excluded.omzet')
          .bind(balik(d.date), Number(d.expense), d.impression || 0, d.clicks || 0, d.broad_order || 0, d.broad_gmv || 0);
      }));
    } catch (e) { galatIklan = e.message; }
    await taruh(db, { galatIklan, terakhir: Date.now(), galat: '' });
    t.tahap = 'selesai';
    return 1;
  }
};

const PESAN = { daftar: 'Membaca daftar pesanan', rincian: 'Membaca rincian pesanan', penghasilan: 'Membaca penghasilan', item: 'Membaca produk', info: 'Membaca produk', model: 'Membaca stok', iklan: 'Membaca iklan', selesai: 'Selesai' };

// Satu putaran penarikan. Bila belum selesai, posisi terakhir disimpan dan dilanjutkan pada putaran berikutnya.
export async function putaran(env, { otomatis = false } = {}) {
  const db = env.DB;
  if (!await kunci(db)) return { selesai: false, pesan: 'Penarikan lain sedang berjalan', tunggu: true };
  let t;
  try {
    const s = await ambil(db, 'tugas', 'terakhir', 'toko');
    if (!s.toko && otomatis) return { selesai: true, pesan: 'Toko belum terhubung' };
    t = s.tugas;
    if (!t || t.tahap === 'selesai' || Date.now() - t.mulai > 7200000) {
      if (otomatis && s.terakhir && Date.now() - s.terakhir < 3300000) return { selesai: true, pesan: 'Data masih baru' };
      t = tugasBaru();
    }
    const api = await sambung(env);
    let sisa = JATAH, langkah = 0;
    while (t.tahap !== 'selesai' && sisa > 0 && langkah++ < 40) sisa -= await TAHAP[t.tahap](t, api, db, sisa);
    t.gagal = 0;
    return { selesai: t.tahap === 'selesai', pesan: PESAN[t.tahap] };
  } catch (e) {
    if (t && ++t.gagal >= 3) t = undefined;
    await taruh(db, { galat: e.message, ...(t ? {} : { tugas: null }) });
    return { selesai: false, galat: e.message };
  } finally {
    if (t) await taruh(db, { tugas: t });
    await lepas(db);
  }
}

export { BATAL };
