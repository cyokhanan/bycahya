import { ambil, taruh, kunci, lepas } from './simpan.js';
import { sambung } from './shopee.js';
import { kenali } from './produk.js';

const JATAH = 26; // panggilan Shopee per putaran; paket gratis membatasi 50 permintaan keluar termasuk database

export const tgl = (ms) => new Date(ms + 7 * 3600000).toISOString().slice(0, 10); // WIB
export const hari = (mundur) => tgl(Date.now() - mundur * 86400000);
const balik = (t) => t.split('-').reverse().join('-');

export const VERSI = 2; // naikkan bila riwayat perlu ditarik ulang
const RUTIN = 45, RIWAYAT = 180; // hari. Riwayat ditarik sekali saja, untuk mengisi pembukuan bulan-bulan sebelumnya.

function tugasBaru(riwayat) {
  const s = Math.floor(Date.now() / 1000), panjang = riwayat ? RIWAYAT : RUTIN, jendela = [], iklan = [];
  for (let h = 0; h < panjang; h += 15) jendela.push([s - (h + 15) * 86400, s - h * 86400]);
  for (let h = 0; h < (riwayat ? RIWAYAT : 30); h += 30) iklan.push([h + 29, h]);
  return { mulai: Date.now(), tahap: 'daftar', panjang, jendela, iklan, offset: 0, item: [], model: [], stok: [], cursor: '', sn: [], gagal: 0 };
}

async function tarikIklan(api, db, dari, sampai) {
  const r = await api('/api/v2/ads/get_all_cpc_ads_daily_performance', { start_date: balik(hari(dari)), end_date: balik(hari(sampai)) });
  const daftar = Array.isArray(r) ? r : (r && r.ads_performance_list) || [];
  if (!daftar.length) throw new Error('Shopee tidak mengirim data iklan.');
  await db.batch(daftar.map((d) => {
    if (d.expense === undefined || !/^\d\d-\d\d-\d{4}$/.test(d.date)) throw new Error('Format data iklan tidak dikenal.');
    return db.prepare('INSERT INTO iklan VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (tgl) DO UPDATE SET biaya = excluded.biaya, dilihat = excluded.dilihat, klik = excluded.klik, pesanan = excluded.pesanan, omzet = excluded.omzet')
      .bind(balik(d.date), Number(d.expense), d.impression || 0, d.clicks || 0, d.broad_order || 0, d.broad_gmv || 0);
  }));
}

// Saldo iklan hanya pelengkap: bila gagal, saldo terakhir tetap ditampilkan beserta pesannya.
async function tarikSaldo(api, db) {
  try {
    const saldo = Number((await api('/api/v2/ads/get_total_balance')).total_balance);
    if (!Number.isFinite(saldo)) throw new Error('Format saldo iklan tidak dikenal.');
    await taruh(db, { saldoIklan: { saldo, waktu: Date.now() }, galatSaldo: '' });
  } catch (e) { await taruh(db, { galatSaldo: e.message }); }
}

// Uang yang diterima dari satu pesanan. Dua hal yang mudah salah:
// - nilai setelah penyesuaian (adjustment) didahulukan, karena itulah yang benar-benar dibayar;
// - isi saldo iklan yang dipotong dari penghasilan dikembalikan, karena biaya iklan sudah dihitung saat terpakai.
export function penghasilan(o) {
  const n = (k) => Number(o[k]) || 0, isiIklan = n('ads_escrow_top_up_fee_or_technical_support_fee');
  const dasar = [o.escrow_amount_after_adjustment, o.escrow_amount].find((v) => v !== undefined && v !== null && v !== '' && Number.isFinite(Number(v)));
  if (dasar === undefined) throw new Error('Penghasilan pesanan tidak terbaca.');
  return {
    bersih: Number(dasar) + isiIklan,
    rinci: { admin: n('commission_fee'), layanan: n('service_fee'), proses: n('seller_order_processing_fee'), bayar: n('seller_transaction_fee'), voucher: n('voucher_from_seller') + n('seller_coin_cash_back'), afiliasi: n('order_ams_commission_fee'), isiIklan }
  };
}

const TAHAP = {
  async daftar(t, api, db) {
    if (!t.jendela.length) {
      // Pesanan lama yang belum tuntas tetap diperiksa, walau sudah di luar rentang rutin.
      const r = await db.prepare("SELECT sn FROM pesanan WHERE status NOT IN ('COMPLETED', 'CANCELLED') AND tgl < ? LIMIT 50").bind(hari(t.panjang || RUTIN)).all();
      t.sn = [...new Set([...t.sn, ...r.results.map((b) => b.sn)])];
      t.tahap = 'rincian';
      return 0;
    }
    const [dari, sampai] = t.jendela[0];
    let r;
    try {
      r = await api('/api/v2/order/get_order_list', { time_range_field: 'create_time', time_from: dari, time_to: sampai, page_size: 100, cursor: t.cursor });
    } catch (e) {
      // Data lama boleh tidak tersedia; yang rutin tidak boleh gagal diam-diam.
      if (dari * 1000 > Date.now() - (RUTIN + 1) * 86400000) throw e;
      r = {};
    }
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

  // Penghasilan ditarik kalau belum ada, statusnya berubah, pesanan masih berjalan (tiap 20 jam),
  // atau sudah selesai lebih dari seminggu (Shopee kadang menyesuaikan setelahnya).
  async penghasilan(t, api, db, sisa) {
    const jam = (n) => Date.now() - n * 3600000;
    const r = await db.prepare(`SELECT sn, status FROM pesanan WHERE cek < ? AND status NOT LIKE '%CANCEL%' AND status NOT LIKE '%UNPAID%' AND status NOT LIKE '%RETURN%'
      AND (cekStatus IS NOT status OR (tgl >= ? AND (bersih IS NULL OR rinci IS NULL OR (status <> 'COMPLETED' AND cek < ?) OR cek < ?))) LIMIT ?`)
      .bind(t.mulai, hari(t.panjang || RUTIN), jam(20), jam(168), Math.min(5, sisa)).all();
    if (!r.results.length) { t.offset ||= 0; t.item ||= []; t.model ||= []; t.stok ||= []; t.tahap = 'item'; return 0; }
    const hasil = await Promise.all(r.results.map(async ({ sn }) => {
      try { return penghasilan((await api('/api/v2/payment/get_escrow_detail', { order_sn: sn })).order_income); } catch (e) { console.log(sn + ': ' + e.message); return null; }
    }));
    await db.batch(r.results.map((o, i) => hasil[i]
      ? db.prepare('UPDATE pesanan SET bersih = ?, rinci = ?, cek = ?, cekStatus = ? WHERE sn = ?').bind(hasil[i].bersih, JSON.stringify(hasil[i].rinci), Date.now(), o.status, o.sn)
      : db.prepare('UPDATE pesanan SET cek = ? WHERE sn = ?').bind(Date.now(), o.sn)));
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
    if (!t.model.length) { await taruh(db, { stok: { waktu: Date.now(), isi: t.stok } }); t.tahap = 'iklan'; return 0; }
    const [id, nama] = t.model[0];
    const r = await api('/api/v2/product/get_model_list', { item_id: id });
    t.stok.push(...r.model.filter((m) => kenali(m.model_sku)).map((m) => ({ sku: String(m.model_sku || '').trim(), nama, variasi: m.model_name || '', stok: m.stock_info_v2.summary_info.total_available_stock })));
    t.model.shift();
    return 1;
  },

  // Gagal menarik iklan tidak boleh menggagalkan pesanan dan stok. Data iklan lama dibiarkan.
  async iklan(t, api, db) {
    const [dari, sampai] = t.iklan?.shift() || [29, 0];
    let galatIklan = '';
    try {
      await tarikIklan(api, db, dari, sampai);
    } catch (e) { galatIklan = e.message; }
    if (sampai === 0) t.galatIklan = galatIklan;
    if (t.iklan?.length) return 1;
    await tarikSaldo(api, db);
    await taruh(db, { galatIklan: t.galatIklan || '', terakhir: Date.now(), galat: '', ...(t.panjang === RIWAYAT ? { riwayat: VERSI } : {}) });
    t.tahap = 'selesai';
    return 2;
  }
};

const PESAN = { daftar: 'Membaca daftar pesanan', rincian: 'Membaca rincian pesanan', penghasilan: 'Membaca penghasilan', item: 'Membaca produk', info: 'Membaca produk', model: 'Membaca stok', iklan: 'Membaca iklan', selesai: 'Selesai' };

// Satu putaran penarikan. Bila belum selesai, posisi terakhir disimpan dan dilanjutkan pada putaran berikutnya.
export async function putaran(env, { otomatis = false } = {}) {
  const db = env.DB;
  if (!await kunci(db)) return { selesai: false, pesan: 'Penarikan lain sedang berjalan', tunggu: true };
  let t;
  try {
    const s = await ambil(db, 'tugas', 'terakhir', 'toko', 'riwayat');
    if (!s.toko && otomatis) return { selesai: true, pesan: 'Toko belum terhubung' };
    t = s.tugas;
    if (!t || !TAHAP[t.tahap] || Date.now() - t.mulai > 7200000) {
      if (otomatis && s.riwayat === VERSI && s.terakhir && Date.now() - s.terakhir < 3300000) {
        // Di antara penarikan penuh, cukup iklan hari ini dan saldonya.
        t = undefined;
        const api = await sambung(env);
        try { await tarikIklan(api, db, 1, 0); } catch (e) { console.log('Iklan hari ini: ' + e.message); }
        await tarikSaldo(api, db);
        return { selesai: true, pesan: 'Iklan hari ini diperbarui' };
      }
      t = tugasBaru(s.riwayat !== VERSI);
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
