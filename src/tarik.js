import { ambil, taruh, kunci, lepas } from './simpan.js';
import { sambung } from './shopee.js';
import { kenali } from './produk.js';

const JATAH = 26; // panggilan Shopee per putaran; paket gratis membatasi 50 permintaan keluar termasuk database

export const tgl = (ms) => new Date(ms + 7 * 3600000).toISOString().slice(0, 10); // WIB
export const hari = (mundur) => tgl(Date.now() - mundur * 86400000);
const balik = (t) => t.split('-').reverse().join('-');

export const VERSI = 6; // naikkan bila riwayat perlu ditarik ulang
const RUTIN = 45, RIWAYAT = 180; // hari. Riwayat ditarik sekali saja, untuk mengisi pembukuan bulan-bulan sebelumnya.

function tugasBaru(riwayat) {
  const s = Math.floor(Date.now() / 1000), panjang = riwayat ? RIWAYAT : RUTIN, jendela = [], iklan = [];
  for (let h = 0; h < panjang; h += 15) jendela.push([s - (h + 15) * 86400, s - h * 86400]);
  for (let h = 0; h < (riwayat ? RIWAYAT : 30); h += 30) iklan.push([h + 29, h]);
  return { versi: VERSI, jendelaRetur: [...jendela], jendelaDana: [...jendela], mulai: Date.now(), tahap: 'daftar', panjang, jendela, iklan, offset: 0, item: [], model: [], stok: [], cursor: '', sn: [], gagal: 0 };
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

// Satu baris mutasi saldo. "Penarikan selesai" dilewati karena uangnya sudah berkurang saat penarikan dibuat.
export function mutasi(x) {
  const tipe = String(x.transaction_type || ''), teks = [x.txn_title, x.reason, x.description].filter(Boolean).map(String), nilai = Number(x.amount);
  if ((x.status && x.status !== 'COMPLETED' && !/WITHDRAW/.test(tipe)) || /WITHDRAWAL_COMPLETED/.test(tipe) || !Number.isFinite(nilai) || !x.create_time) return null;
  const jenis = /WITHDRAW/.test(tipe) ? 'tarik' : /AFFILIATE/.test(tipe) ? 'afiliasi' : /PAID_ADS/.test(tipe) || /iklan|\bads\b/i.test(teks[0] || '') ? 'iklan'
    : x.refund_sn || /_RR_|REFUND|RETURN/.test(tipe) ? 'retur' : /ESCROW/.test(tipe) ? 'pesanan' : 'sesuai';
  const jumlah = x.money_flow === 'MONEY_OUT' ? -Math.abs(nilai) : x.money_flow === 'MONEY_IN' ? Math.abs(nilai) : /MINUS|DEDUCT|CHARGE|CREATED/.test(tipe) ? -Math.abs(nilai) : nilai, sn = String(x.order_sn || '');
  return { id: String(x.transaction_id || [x.create_time, tipe, sn, x.refund_sn || '', nilai, x.current_balance].join('|')), waktu: x.create_time * 1000, jenis, ket: (teks[0] || '').slice(0, 200), jumlah, sn, saldo: Number.isFinite(Number(x.current_balance)) ? Number(x.current_balance) : null };
}

// Batas rentang waktu Shopee tidak selalu sama dengan dokumennya. Bila ditolak, jendelanya dibelah dua lalu dicoba lagi.
function belah(jendela, e) {
  const [dari, sampai] = jendela[0];
  if (!/time_invalid|time period|time range|too large/i.test(e.message) || sampai - dari <= 86400) return false;
  const batas = Math.ceil((sampai - dari) / 2), baru = [];
  for (const [a, z] of jendela) for (let x = z; x > a; x -= batas) baru.push([Math.max(a, x - batas), x]);
  jendela.splice(0, jendela.length, ...baru);
  return true;
}

// Hanya pembatalan oleh sistem yang dicatat. Pesanan COD memang belum dibayar saat dikirim, jadi batalnya bukan gagal bayar.
export function sebabGagal(o) {
  if (o.order_status !== 'CANCELLED' || String(o.cancel_by || '').toLowerCase() !== 'system') return '';
  return !o.cod && !o.pay_time ? 'bayar' : 'sistem';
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
    if (!t.sn.length) { t.tahap = 'retur'; return 0; }
    const r = await api('/api/v2/order/get_order_detail', { order_sn_list: t.sn.slice(0, 50).join(','), response_optional_fields: 'item_list,buyer_user_id,buyer_username,cancel_by,cancel_reason,pay_time' });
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
    for (const o of r.order_list.filter(milik)) {
      const sebab = sebabGagal(o), uid = String(o.buyer_user_id || o.buyer_username || '');
      if (sebab && uid) baris.push(db.prepare('INSERT INTO gagal (sn, uid, nama, tgl, sebab) VALUES (?, ?, ?, ?, ?) ON CONFLICT (sn) DO UPDATE SET uid = excluded.uid, nama = excluded.nama, sebab = excluded.sebab')
        .bind(o.order_sn, uid, String(o.buyer_username || ''), tgl(o.create_time * 1000), sebab));
    }
    if (baris.length) await db.batch(baris);
    t.sn = t.sn.slice(50);
    return 1;
  },

  // Permintaan retur yang berubah pada tiap jendela waktu. Gagal di sini tidak menggagalkan penarikan lain.
  async retur(t, api, db) {
    if (!t.jendelaRetur.length) { await taruh(db, { galatRetur: '' }); t.tahap = 'dana'; return 1; }
    const [dari, sampai] = t.jendelaRetur[0], hal = t.hal || 0;
    let r;
    try {
      r = await api('/api/v2/returns/get_return_list', { page_no: hal, page_size: 100, update_time_from: dari, update_time_to: sampai });
    } catch (e) {
      if (belah(t.jendelaRetur, e)) { t.hal = 0; return 1; }
      if (dari * 1000 > Date.now() - (RUTIN + 1) * 86400000) { await taruh(db, { galatRetur: e.message }); t.jendelaRetur = []; t.hal = 0; t.tahap = 'dana'; return 2; }
      r = {};
    }
    const daftar = r.return || r.return_list || [];
    if (daftar.length) await db.batch(daftar.map((x) => {
      const nilai = x.reassessed_request_reason && x.reassessed_request_reason !== 'NONE' ? x.reassessed_request_reason : x.reason;
      return db.prepare(`INSERT INTO retur (rsn, sn, tgl, status, alasan, dana, solusi, batas, diubah) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT (rsn) DO UPDATE SET status = excluded.status, alasan = excluded.alasan, dana = excluded.dana, solusi = excluded.solusi, batas = excluded.batas, diubah = excluded.diubah`)
        .bind(String(x.return_sn), String(x.order_sn), tgl(x.create_time * 1000), String(x.status || ''), String(nilai || ''), Number(x.refund_amount) || 0, Number(x.return_solution) || 0, (Number(x.due_date) || 0) * 1000, (Number(x.update_time) || x.create_time) * 1000);
    }));
    if (r.more && daftar.length) t.hal = hal + 1; else { t.hal = 0; t.jendelaRetur.shift(); }
    return daftar.length ? 2 : 1;
  },

  // Mutasi saldo penjual: uang yang benar-benar masuk dan keluar.
  // Nomor halaman pertama di dokumen Shopee tidak konsisten (0 atau 1), jadi keduanya dibaca; data ganda tertimpa sendiri.
  async dana(t, api, db) {
    if (!t.jendelaDana.length) { await taruh(db, { galatDana: '' }); t.tahap = 'penghasilan'; return 1; }
    const [dari, sampai] = t.jendelaDana[0], hal = t.hal || 0;
    let r;
    try {
      r = await api('/api/v2/payment/get_wallet_transaction_list', { page_no: hal, page_size: 100, create_time_from: dari, create_time_to: sampai });
    } catch (e) {
      if (belah(t.jendelaDana, e)) { t.hal = 0; return 1; }
      if (!hal) { t.hal = 1; return 1; }
      if (dari * 1000 > Date.now() - (RUTIN + 1) * 86400000) { await taruh(db, { galatDana: e.message }); t.jendelaDana = []; t.hal = 0; t.tahap = 'penghasilan'; return 2; }
      r = {};
    }
    const daftar = (r.transaction_list || []).map(mutasi).filter(Boolean);
    if (daftar.length) await db.batch(daftar.map((m) => db.prepare('INSERT OR REPLACE INTO mutasi (id, tgl, waktu, jenis, ket, jumlah, sn, saldo) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(m.id, tgl(m.waktu), m.waktu, m.jenis, m.ket, m.jumlah, m.sn, m.saldo)));
    if (!hal || (r.more && r.transaction_list?.length)) t.hal = hal + 1; else { t.hal = 0; t.jendelaDana.shift(); }
    return daftar.length ? 2 : 1;
  },

  // Penghasilan ditarik kalau belum ada, statusnya berubah, pesanan masih berjalan (tiap 20 jam),
  // atau sudah selesai lebih dari seminggu (Shopee kadang menyesuaikan setelahnya).
  async penghasilan(t, api, db, sisa) {
    const jam = (n) => Date.now() - n * 3600000;
    const r = await db.prepare(`SELECT sn, status FROM pesanan WHERE cek < ? AND status NOT LIKE '%UNPAID%' AND (status NOT LIKE '%CANCEL%' OR sn IN (SELECT sn FROM retur))
      AND (cekStatus IS NOT status OR sn IN (SELECT sn FROM retur WHERE diubah > pesanan.cek) OR (tgl >= ? AND (bersih IS NULL OR rinci IS NULL OR (status <> 'COMPLETED' AND cek < ?) OR cek < ?))) LIMIT ?`)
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
      else if (kenali(i.item_sku)) (t.ulas ||= []).push([i.item_id, kenali(i.item_sku).kode]) && t.stok.push({ sku: String(i.item_sku || '').trim(), nama: i.item_name, variasi: '', stok: i.stock_info_v2.summary_info.total_available_stock });
    }
    t.item = t.item.slice(50);
    return 1;
  },

  async model(t, api, db) {
    if (!t.model.length) { await taruh(db, { stok: { waktu: Date.now(), isi: t.stok } }); t.tahap = 'ulasan'; return 1; }
    const [id, nama] = t.model[0];
    const r = await api('/api/v2/product/get_model_list', { item_id: id });
    t.stok.push(...r.model.filter((m) => kenali(m.model_sku)).map((m) => ({ sku: String(m.model_sku || '').trim(), nama, variasi: m.model_name || '', stok: m.stock_info_v2.summary_info.total_available_stock })));
    const punya = r.model.map((m) => kenali(m.model_sku)).find(Boolean);
    if (punya) (t.ulas ||= []).push([id, punya.kode]);
    t.model.shift();
    return 1;
  },

  // Ulasan semua produk milik dasbor. Gagal di sini tidak menggagalkan penarikan lain.
  async ulasan(t, api, db) {
    if (!t.ulas?.length) { await taruh(db, { galatUlasan: t.galatUlasan || '' }); t.tahap = 'iklan'; return 1; }
    const [id, kode] = t.ulas[0];
    let r;
    try {
      r = await api('/api/v2/product/get_comment', { item_id: id, cursor: t.lanjut || '', page_size: 100 });
    } catch (e) { t.galatUlasan = e.message; t.ulas = []; return 1; }
    const daftar = (r.item_comment_list || []).filter((x) => x.comment_id && !x.hidden);
    if (daftar.length) await db.batch(daftar.map((x) => db.prepare('INSERT OR REPLACE INTO ulasan (id, sku, tgl, bintang, isi, balasan, media, sn) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(String(x.comment_id), kode, tgl(x.create_time * 1000), Number(x.rating_star) || 0, String(x.comment || '').slice(0, 2000), String(x.comment_reply?.reply || '').slice(0, 2000), (x.media?.image_url_list?.length || 0) + (x.media?.video_url_list?.length || 0), String(x.order_sn || ''))));
    // Shopee hanya memberi paling banyak 1.000 ulasan per produk.
    t.halaman = (t.halaman || 0) + 1;
    if (r.more && r.next_cursor && t.halaman < 10) t.lanjut = r.next_cursor; else { t.ulas.shift(); t.lanjut = ''; t.halaman = 0; }
    return daftar.length ? 2 : 1;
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

const PESAN = { daftar: 'Membaca daftar pesanan', rincian: 'Membaca rincian pesanan', penghasilan: 'Membaca penghasilan', retur: 'Membaca retur', dana: 'Membaca mutasi saldo', item: 'Membaca produk', info: 'Membaca produk', model: 'Membaca stok', ulasan: 'Membaca ulasan', iklan: 'Membaca iklan', selesai: 'Selesai' };

// Satu putaran penarikan. Bila belum selesai, posisi terakhir disimpan dan dilanjutkan pada putaran berikutnya.
export async function putaran(env, { otomatis = false } = {}) {
  const db = env.DB;
  if (!await kunci(db)) return { selesai: false, pesan: 'Penarikan lain sedang berjalan', tunggu: true };
  let t;
  try {
    const s = await ambil(db, 'tugas', 'terakhir', 'toko', 'riwayat');
    if (!s.toko && otomatis) return { selesai: true, pesan: 'Toko belum terhubung' };
    t = s.tugas;
    if (!t || !TAHAP[t.tahap] || t.versi !== VERSI || Date.now() - t.mulai > 7200000) {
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
