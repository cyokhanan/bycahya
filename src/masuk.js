// Memeriksa tanda masuk dari Cloudflare Access. Kalau pengaturan belum lengkap, semua ditolak.
let kunciTim = { sampai: 0, daftar: [] };

const bita = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const baca = (t) => JSON.parse(new TextDecoder().decode(bita(t)));

async function ambilKunci(tim, kid) {
  const ada = () => kunciTim.daftar.find((k) => k.kid === kid);
  if (kunciTim.sampai > Date.now() && ada()) return ada();
  const r = await fetch(tim + '/cdn-cgi/access/certs');
  if (!r.ok) return null;
  kunciTim = { sampai: Date.now() + 3600000, daftar: (await r.json()).keys || [] };
  return ada();
}

export async function pemilik(req, env) {
  try {
    if (!env.TIM || !env.AUD || !env.EMAIL) return false;
    const tim = env.TIM.trim().replace(/\/+$/, '');
    const bagian = (req.headers.get('Cf-Access-Jwt-Assertion') || '').split('.');
    if (bagian.length !== 3) return false;
    const kepala = baca(bagian[0]), isi = baca(bagian[1]);
    if (kepala.alg !== 'RS256') return false;
    const jwk = await ambilKunci(tim, kepala.kid);
    if (!jwk) return false;
    const algo = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
    const kunci = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e }, algo, false, ['verify']);
    if (!await crypto.subtle.verify(algo, kunci, bita(bagian[2]), new TextEncoder().encode(bagian[0] + '.' + bagian[1]))) return false;
    const kini = Date.now() / 1000;
    return isi.iss === tim && [].concat(isi.aud).includes(env.AUD.trim()) && isi.exp > kini && !(isi.nbf > kini + 60) &&
      String(isi.email).toLowerCase() === env.EMAIL.trim().toLowerCase();
  } catch {
    return false;
  }
}
