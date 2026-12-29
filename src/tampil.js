import { hari } from './tarik.js';

export const aman = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const rupiah = (n) => (Math.round(n) < 0 ? '-' : '') + 'Rp' + String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+$)/g, '.');
const koma = (n) => n.toFixed(1).replace('.', ',');
const kartu = (judul, nilai, ket = '') => `<div><small>${judul}</small><b>${nilai}</b><small>${ket}</small></div>`;
const jam = (ms) => { const [t, j] = new Date(ms + 7 * 3600000).toISOString().split('T'); return t.split('-').reverse().map(Number).join('/') + ' ' + j.slice(0, 5) + ' WIB'; };

// Grafik batang harian. Nilai minus digambar ke bawah garis nol.
function grafik(hr, data) {
  const nilai = hr.map((t) => data[t] || 0);
  const atas = Math.max(0, ...nilai), bawah = Math.min(0, ...nilai);
  const skala = 150 / ((atas - bawah) || 1), lebar = 720 / hr.length, nol = 16 + atas * skala;
  const isi = nilai.map((n, i) => {
    const x = i * lebar, t = Math.abs(n) * skala, label = hr[i].slice(8) + '/' + hr[i].slice(5, 7), tengah = x + lebar / 2;
    const [tx, jangkar] = tengah > 680 ? [720, 'end'] : tengah < 40 ? [0, 'start'] : [tengah, 'middle'];
    return `<g><title>${label}: ${rupiah(n)}</title><rect class="sentuh" x="${x.toFixed(1)}" y="0" width="${lebar.toFixed(1)}" height="200"/>` +
      `<rect class="${n < 0 ? 'minus' : 'plus'}" rx="3" x="${(x + lebar * .15).toFixed(1)}" y="${(n < 0 ? nol : nol - t).toFixed(1)}" width="${(lebar * .7).toFixed(1)}" height="${t.toFixed(1)}"/>` +
      ((hr.length - 1 - i) % Math.ceil(hr.length / 8) === 0 ? `<text x="${tx.toFixed(1)}" y="198" text-anchor="${jangkar}">${label}</text>` : '') + '</g>';
  }).join('');
  return `<svg viewBox="0 0 720 204" role="img" aria-label="Grafik harian">${isi}<line x1="0" x2="720" y1="${nol.toFixed(1)}" y2="${nol.toFixed(1)}"/></svg>` +
    `<p class="k">Tertinggi ${rupiah(atas)}${bawah < 0 ? ', terendah ' + rupiah(bawah) : ''} per hari. Tekan batang untuk melihat angkanya.</p>`;
}

function nilaiIklan(h) {
  if (!h.iklan || !h.lengkap.omzet) return '';
  if (h.laba <= 0) return 'Pesanan sudah rugi sebelum iklan. Naikkan harga jual dulu.';
  const impas = h.lengkap.omzet / h.laba, roas = h.omzetIklan / h.iklan;
  return `ROAS iklan ${koma(roas)}, titik impas ${koma(impas)}. ${roas < impas ? 'Iklan masih merugi.' : 'Iklan sudah menguntungkan.'}`;
}

const menu = (aktif) => '<footer>' + [['/dasbor', 'Dasbor'], ['/dasbor/modal', 'Modal dan simulasi harga'], ['/dasbor/hubungkan', 'Hubungkan ulang toko'], ['/cdn-cgi/access/logout', 'Keluar']]
  .filter((m) => m[0] !== aktif).map((m) => `<a href="${m[0]}">${m[1]}</a>`).join('') + '</footer>';

export function dasbor(h) {
  const hasil = h.laba - h.iklan, L = h.lengkap, hr = [], bersih = {};
  for (let i = h.periode - 1; i >= 0; i--) hr.push(hari(i));
  for (const t of hr) bersih[t] = (h.labaHarian[t] || 0) - (h.iklanHarian[t] || 0);
  const pilihan = [7, 14, 30].map((n) => `<a href="/dasbor?hari=${n}"${n === h.periode ? ' class="aktif" aria-current="page"' : ''}>${n} hari</a>`).join('');
  const persen = (n) => L.omzet ? Math.round(n / L.omzet * 100) + '%' : '-';
  const rincian = [['Penjualan', L.omzet], ['Potongan Shopee', -L.potongan], ['Modal barang', -L.modal], ['Kemasan', -L.kemasan], ['Iklan', -h.iklan]]
    .map((r) => `<tr><td>${r[0]}</td><td>${rupiah(r[1])}</td><td>${persen(Math.abs(r[1]))}</td></tr>`).join('') +
    `<tr class="total"><td>Laba bersih</td><td>${rupiah(hasil)}</td><td>${persen(hasil)}</td></tr>`;
  const nama = (x, sku) => `${aman(String(x.nama).slice(0, 60))}<br><small>${aman((sku || '-') + (x.variasi ? ' / ' + x.variasi : ''))}</small>`;
  const produk = Object.entries(h.produk).sort((a, b) => b[1].omzet - a[1].omzet).map(([sku, x]) =>
    `<tr><td>${nama(x, sku)}</td><td>${x.qty}</td><td>${rupiah(x.omzet)}</td><td>${x.lengkap ? rupiah(x.laba) : 'Belum lengkap'}</td><td>${x.lengkap && x.laba > 0 ? koma(x.omzet / x.laba) : '-'}</td></tr>`).join('');
  const stok = h.stok.map((x) => `<tr><td>${nama(x, x.sku)}</td><td>Sisa ${x.stok}</td></tr>`).join('');
  const catatan = [];
  if (!h.terhubung) catatan.push('Toko belum terhubung. <a href="/dasbor/hubungkan">Hubungkan toko</a>');
  if (h.galat) catatan.push('Penarikan terakhir gagal, angka memakai data sebelumnya. Pesan: ' + aman(h.galat));
  if (h.tanpaModal.size) catatan.push('Modal belum diisi untuk: ' + aman([...h.tanpaModal].join(', ')) + '. Labanya belum dihitung. <a href="/dasbor/modal">Isi modal</a>');
  if (h.tanpaPenghasilan) catatan.push(h.tanpaPenghasilan + ' baris pesanan belum punya data penghasilan dari Shopee.');
  if (h.galatIklan) catatan.push('Biaya iklan gagal ditarik, angkanya memakai data sebelumnya. Pesan: ' + aman(h.galatIklan));
  else if (!h.adaIklan) catatan.push('Belum ada data biaya iklan untuk periode ini.');
  return halaman(`<div class="atas"><div class="isi"><header><h1>byCahya</h1><button class="tombol" id="baru">Perbarui data</button></header>
<nav>${pilihan}</nav><p>Laba bersih ${h.periode} hari terakhir</p><strong>${rupiah(hasil)}</strong><p>${nilaiIklan(h)}</p>
<small id="info" role="status">${h.terakhir ? 'Diperbarui ' + jam(h.terakhir) + ', otomatis tiap jam' : 'Belum ada data'}</small></div></div><main>
${catatan.map((c) => `<p class="contoh">${c}</p>`).join('')}
<div class="kpi">${kartu('Omzet hari ini', rupiah(h.harian[hari(0)] || 0))}${kartu('Omzet', rupiah(h.omzet), h.periode + ' hari')}${kartu('Pesanan', h.pesanan, h.batal + ' batal, retur, atau belum dibayar')}${kartu('Biaya iklan', rupiah(h.iklan), 'Otomatis dari Shopee')}</div>
<section><h2>Laba bersih per hari</h2>${grafik(hr, bersih)}</section><section><h2>Omzet per hari</h2>${grafik(hr, h.harian)}</section>
<section><h2>Ke mana uang penjualan pergi</h2><table>${rincian}</table><p class="k">Hanya menghitung pesanan yang modal dan penghasilannya sudah lengkap. Kemasan ${rupiah(h.kemasan)} per pesanan.</p></section>
<section><h2>Laba per variasi</h2><div class="gulir"><table><tr><th>Produk</th><th>Terjual</th><th>Omzet</th><th>Laba sebelum iklan</th><th>ROAS impas</th></tr>${produk}</table></div></section>
<section><h2>Stok 10 atau kurang</h2>${stok ? `<table>${stok}</table>` : '<p>Tidak ada.</p>'}</section>${menu('/dasbor')}</main>`,
  `document.querySelectorAll('svg g').forEach(g=>{g.onpointerenter=g.onclick=()=>{g.parentNode.nextElementSibling.textContent=g.firstChild.textContent}});
const b=document.getElementById('baru'),s=document.getElementById('info');
b.onclick=async()=>{b.disabled=true;s.textContent='Memulai...';
try{for(let i=0;i<60;i++){const r=await fetch('/dasbor/perbarui',{method:'POST'});if(!r.ok||r.redirected)throw Error('Sesi habis. Muat ulang halaman.');const d=await r.json();if(d.galat)throw Error(d.galat);if(d.selesai)return location.reload();s.textContent=d.pesan+'...';if(d.tunggu)await new Promise(f=>setTimeout(f,3000))}
throw Error('Penarikan belum selesai. Coba lagi beberapa menit.')}catch(e){s.textContent='Gagal: '+e.message;b.disabled=false}}`);
}

export function modal({ modal: m, kemasan, semua }, tersimpan) {
  const sku = [...new Set([...Object.keys(semua), ...Object.keys(m)])].sort();
  const baris = sku.map((k, i) => {
    const x = semua[k] || { nama: k, variasi: '' };
    return `<tr><td><label for="m${i}">${aman(String(x.nama).slice(0, 60))}<br><small>${aman(k + (x.variasi ? ' / ' + x.variasi : ''))}</small></label></td><td><input type="hidden" name="sku" value="${aman(k)}"><input id="m${i}" name="modal" inputmode="numeric" pattern="[0-9.]*" value="${Object.hasOwn(m, k) ? m[k] : ''}" placeholder="Kosong"></td></tr>`;
  }).join('');
  return halaman(`<main><h1>Modal dan simulasi harga</h1>${tersimpan ? '<p class="contoh hijau" role="status">Tersimpan.</p>' : ''}
<form method="post"><section><h2>Modal per barang (Rp)</h2>${baris ? `<table>${baris}</table>` : '<p>Daftar barang muncul setelah data pertama ditarik.</p>'}
<table><tr><td><label for="kemasan">Kemasan per pesanan</label></td><td><input id="kemasan" name="kemasan" inputmode="numeric" pattern="[0-9.]*" value="${kemasan}"></td></tr></table><button class="tombol">Simpan</button></section></form>
<section><h2>Simulasi harga</h2><table>${[['h', 'Harga yang dibayar pembeli', 65000], ['c', 'Modal barang', 20000], ['p', 'Kemasan', kemasan || 5000], ['f', 'Potongan Shopee (%)', 26], ['t', 'Biaya tetap Shopee per pesanan', 1250]]
    .map((r) => `<tr><td><label for="s${r[0]}">${r[1]}</label></td><td><input id="s${r[0]}" class="sim" inputmode="decimal" value="${r[2]}"></td></tr>`).join('')}
<tr class="total"><td>Laba sebelum iklan</td><td id="laba"></td></tr><tr><td>ROAS impas</td><td id="impas"></td></tr></table><p class="k">Potongan Shopee adalah perkiraan dari pesanan Anda. Angka di dasbor memakai penghasilan asli.</p></section>${menu('/dasbor/modal')}</main>`,
  `const v=i=>Number(document.getElementById('s'+i).value.replace(/\\./g,'').replace(',','.'))||0,rp=n=>(n<0?'-':'')+'Rp'+Math.abs(Math.round(n)).toLocaleString('id-ID');
const hit=()=>{const h=v('h'),l=h-h*v('f')/100-v('t')-v('c')-v('p');document.getElementById('laba').textContent=rp(l);document.getElementById('impas').textContent=l>0?(h/l).toFixed(1).replace('.',','):'Rugi'};
document.querySelectorAll('.sim').forEach(x=>x.oninput=hit);hit()`);
}

export const pesan = (judul, isi) => halaman(`<main><h1>${aman(judul)}</h1>${isi}</main>`);

const GAYA = `*{box-sizing:border-box}body{margin:0;background:#f3f4f8;color:#1a1b2f;font:16px/1.5 Roboto,system-ui,Arial,sans-serif}main,.isi{max-width:1000px;margin:auto;padding:20px 16px}
.atas{background:#1a1b2f;color:#fff}.atas header{display:flex;justify-content:space-between;align-items:center;margin-bottom:20px}h1{font-size:22px;margin:0 0 12px}.atas h1{margin:0}
h2{font-size:17px;margin:0 0 12px}p{margin:0 0 12px}.atas p{margin:0}.atas strong{display:block;font-size:44px;line-height:1.2;margin:2px 0 6px}.atas small{color:#c3c5da;display:block;margin-top:8px}
nav{display:inline-flex;background:#2a2c47;border-radius:10px;padding:4px;margin-bottom:20px}nav a{color:#fff;text-decoration:none;padding:8px 14px;border-radius:7px;font-size:14px}nav .aktif{background:#fff;color:#1a1b2f}
.k,small{color:#5a5d75;font-size:13px}.contoh{background:#fff3d6;color:#5c4300;padding:10px 12px;border-radius:8px;font-size:14px;overflow-wrap:anywhere}.contoh a{color:inherit;font-weight:700}.hijau{background:#dff5e3;color:#14532d}
.kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:12px}.kpi div,section{background:#fff;border-radius:12px;padding:16px}.kpi small{display:block}.kpi b{display:block;font-size:21px}
section{margin:12px 0}section>:last-child{margin-bottom:0}svg{display:block;width:100%;margin-bottom:8px}svg text{font-size:12px;fill:#5a5d75}svg line{stroke:#9a9cb3}.sentuh{fill:transparent}g:hover .sentuh{fill:#eceef5}.plus{fill:#2a78d6}.minus{fill:#d03b3b}
.gulir{overflow-x:auto}table{width:100%;border-collapse:collapse;font-size:15px;margin-bottom:12px}th{font-size:13px;text-align:left;color:#5a5d75}td,th{padding:9px 0;border-top:1px solid #e4e6ef}tr:first-child>*{border-top:0}
td:not(:first-child),th:not(:first-child){text-align:right;white-space:nowrap;padding-left:14px;font-variant-numeric:tabular-nums}td:first-child{min-width:130px}.total td{font-weight:700;border-top:2px solid #1a1b2f}
input{width:120px;font:inherit;text-align:right;padding:9px 10px;border:1px solid #9a9cb3;border-radius:8px;background:#fff;color:inherit}
.tombol{display:inline-block;background:#ffc107;color:#1a1b2f;font:inherit;font-weight:700;text-decoration:none;padding:10px 16px;border:0;border-radius:8px;cursor:pointer}.tombol:disabled{opacity:.6;cursor:wait}:focus-visible{outline:3px solid #2a78d6;outline-offset:2px}
footer{display:flex;flex-wrap:wrap;gap:8px 24px;padding:12px 0 24px}footer a{color:#1a1b2f;padding:6px 0}@media(max-width:560px){.atas strong{font-size:36px}svg text{font-size:24px}}`;

function halaman(isi, skrip = '') {
  const nonce = crypto.randomUUID();
  return new Response(`<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>byCahya</title><style nonce="${nonce}">${GAYA}</style></head><body>${isi}${skrip ? `<script nonce="${nonce}">${skrip}</script>` : ''}</body></html>`, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': `default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`
    }
  });
}
