import { ambil, taruh } from './simpan.js';

const teks = new TextEncoder();

async function tandaTangan(env, isi) {
  const k = await crypto.subtle.importKey('raw', teks.encode(env.PARTNER_KEY.trim()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, teks.encode(isi)))].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function buatUrl(env, path, params = {}, token = '', shopId = '') {
  if (!env.PARTNER_KEY) throw new Error('PARTNER_KEY belum diisi di Cloudflare.');
  const waktu = Math.floor(Date.now() / 1000);
  const q = { partner_id: env.PARTNER_ID, timestamp: waktu, sign: await tandaTangan(env, env.PARTNER_ID + path + waktu + token + shopId) };
  if (token) Object.assign(q, { access_token: token, shop_id: shopId });
  Object.assign(q, params);
  return env.HOST.replace(/\/+$/, '') + path + '?' + Object.entries(q).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
}

async function panggil(url, opsi) {
  const res = await fetch(url, { ...opsi, signal: AbortSignal.timeout(20000) });
  const isi = await res.text();
  let d;
  try { d = JSON.parse(isi); } catch { throw new Error('Balasan Shopee tidak terbaca (HTTP ' + res.status + ').'); }
  if (d.error) throw new Error('Shopee: ' + d.error + ' - ' + (d.message || ''));
  return d;
}

async function mintaToken(env, path, isi) {
  const d = await panggil(await buatUrl(env, path), {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...isi, partner_id: Number(env.PARTNER_ID) })
  });
  const toko = { id: String(isi.shop_id), token: d.access_token, segar: d.refresh_token, habis: Date.now() + d.expire_in * 1000 };
  await taruh(env.DB, { toko });
  return toko;
}

export async function hubungkan(env, code, shopId) {
  const { toko } = await ambil(env.DB, 'toko');
  if (toko && toko.id !== shopId) throw new Error('Dasbor ini sudah terhubung ke toko lain.');
  await mintaToken(env, '/api/v2/auth/token/get', { code, shop_id: Number(shopId) });
}

// Satu sambungan untuk satu kali penarikan. Token diperbarui 5 menit sebelum habis; dipanggil hanya saat kunci dipegang.
export async function sambung(env) {
  let { toko } = await ambil(env.DB, 'toko');
  if (!toko) throw new Error('Toko belum terhubung.');
  if (toko.habis - Date.now() < 300000) toko = await mintaToken(env, '/api/v2/auth/access_token/get', { refresh_token: toko.segar, shop_id: Number(toko.id) });
  return async (path, params) => (await panggil(await buatUrl(env, path, params, toko.token, toko.id))).response;
}
