import { hari } from './tarik.js';
import { KATEGORI, labaBersih } from './buku.js';
import { KELOMPOK } from './data.js';
import { NAMA, tanggal, namaBulan, geser, titik, jumlahkan } from './periode.js';

export const aman = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const rupiah = (n) => (Math.round(n) < 0 ? '-' : '') + 'Rp' + String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+$)/g, '.');
const koma = (n) => n.toFixed(1).replace('.', ',');
const kartu = (judul, nilai, ket = '') => `<div><small>${judul}</small><b>${nilai}</b><small>${ket}</small></div>`;
const jam = (ms) => { const [t, j] = new Date(ms + 7 * 3600000).toISOString().split('T'); return t.split('-').reverse().map(Number).join('/') + ' ' + j.slice(0, 5) + ' WIB'; };

// Grafik batang per hari atau per bulan. Nilai minus digambar ke bawah garis nol.
function grafik(T, harian) {
  const hr = T.daftar, data = jumlahkan(T, harian);
  const nilai = hr.map((t) => data[t] || 0);
  const atas = Math.max(0, ...nilai), bawah = Math.min(0, ...nilai);
  const skala = 150 / ((atas - bawah) || 1), lebar = 720 / hr.length, nol = 16 + atas * skala;
  const isi = nilai.map((n, i) => {
    const x = i * lebar, t = Math.abs(n) * skala, label = T.nama(hr[i]), tengah = x + lebar / 2;
    const [tx, jangkar] = tengah > 680 ? [720, 'end'] : tengah < 40 ? [0, 'start'] : [tengah, 'middle'];
    return `<g><title>${label}: ${rupiah(n)}</title><rect class="sentuh" x="${x.toFixed(1)}" y="0" width="${lebar.toFixed(1)}" height="200"/>` +
      `<rect class="${n < 0 ? 'minus' : 'plus'}" rx="3" x="${(x + lebar * .15).toFixed(1)}" y="${(n < 0 ? nol : nol - t).toFixed(1)}" width="${(lebar * .7).toFixed(1)}" height="${t.toFixed(1)}"/>` +
      ((hr.length - 1 - i) % Math.ceil(hr.length / 8) === 0 ? `<text x="${tx.toFixed(1)}" y="198" text-anchor="${jangkar}">${label}</text>` : '') + '</g>';
  }).join('');
  return `<svg viewBox="0 0 720 204" role="img" aria-label="Grafik per ${T.satuan}">${isi}<line x1="0" x2="720" y1="${nol.toFixed(1)}" y2="${nol.toFixed(1)}"/></svg>` +
    `<p class="k">Tertinggi ${rupiah(atas)}${bawah < 0 ? ', terendah ' + rupiah(bawah) : ''} per ${T.satuan}. Tekan batang untuk melihat angkanya.</p>`;
}

function nilaiIklan(h) {
  if (!h.iklan || !h.lengkap.omzet) return '';
  if (h.laba <= 0) return 'Pesanan sudah rugi sebelum iklan. Naikkan harga jual dulu.';
  const impas = h.lengkap.omzet / h.laba, roas = h.omzetIklan / h.iklan;
  return `ROAS iklan ${koma(roas)} dan titik impas ${koma(impas)}. ${roas < impas ? 'Iklan masih merugi.' : 'Iklan sudah menguntungkan.'}`;
}

const GERAK = `document.querySelectorAll('svg g').forEach(g=>{g.onpointerenter=g.onclick=()=>{g.parentNode.nextElementSibling.textContent=g.firstChild.textContent}});`;
const HALAMAN = [['/dashboard', 'Dasbor'], ['/dashboard/pesanan', 'Pesanan'], ['/dashboard/iklan', 'Iklan'], ['/dashboard/stok', 'Stok'], ['/dashboard/pembukuan', 'Pembukuan'], ['/dashboard/modal', 'Modal']];
const atas = (aktif, kanan = '') => `<header><h1>byCahya</h1>${kanan}</header><nav class="utama" aria-label="Halaman">${HALAMAN.map(([u, n]) => `<a href="${u}"${u === aktif ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav>`;
const KAKI = '<footer><a href="/dashboard/hubungkan">Hubungkan ulang toko</a><a href="/cdn-cgi/access/logout">Keluar</a></footer>';

// Pemilih periode: pilihan cepat dulu, lalu rentang tanggal atau bulan.
function pilihPeriode(jalur, p, mulai, lain = {}) {
  const ekor = Object.entries(lain).map(([k, v]) => `&${k}=${v}`).join(''), sembunyi = Object.entries(lain).map(([k, v]) => `<input type="hidden" name="${k}" value="${v}">`).join('');
  const kini = hari(0), bebas = p.k === 'tgl' || p.k === 'bln', bulan = [];
  for (let b = kini.slice(0, 7), n = 0; n < 36 && (b >= mulai.slice(0, 7) || b >= p.dari.slice(0, 7)); b = geser(b, -1), n++) bulan.push(b);
  const pilihan = (x) => bulan.map((b) => `<option value="${b}"${b === x ? ' selected' : ''}>${namaBulan(b)}</option>`).join('');
  return `<div class="periode"><nav class="pilih" aria-label="Periode">${p.izin.map((k) => `<a href="${jalur}?p=${k}${ekor}"${k === p.k ? ' class="aktif" aria-current="page"' : ''}>${NAMA[k]}</a>`).join('')}</nav>
<details${bebas ? ' class="aktif"' : ''}><summary>${bebas ? p.label : 'Pilih rentang'}</summary><div>
<form action="${jalur}">${sembunyi}<b>Rentang tanggal</b><label>Dari<input type="date" name="dari" required max="${kini}" value="${p.dari}"></label><label>Sampai<input type="date" name="sampai" required max="${kini}" value="${p.sampai}"></label><button class="tombol">Tampilkan</button></form>
<form action="${jalur}">${sembunyi}<b>Rentang bulan</b><label>Dari<select name="bulan1">${pilihan(p.dari.slice(0, 7))}</select></label><label>Sampai<select name="bulan2">${pilihan(p.sampai.slice(0, 7))}</select></label><button class="tombol">Tampilkan</button></form></div></details></div>`;
}

// Perkiraan umur saldo memakai rata-rata biaya 7 hari terakhir, tanpa hari ini.
function kartuSaldo(s, galat, harian = {}) {
  if (!s) return kartu('Sisa saldo iklan', 'Belum ada', galat ? aman(galat) : 'Muncul setelah data diperbarui');
  const biaya = [1, 2, 3, 4, 5, 6, 7].map((n) => harian[hari(n)] || 0).reduce((a, b) => a + b, 0) / 7, umur = biaya ? Math.floor(s.saldo / biaya) : null;
  return kartu('Sisa saldo iklan', rupiah(s.saldo), galat ? 'Data ' + jam(s.waktu) + ', pembaruan gagal' : umur === null ? '' : umur < 1 ? 'Habis dalam sehari' : 'Cukup sekitar ' + umur + ' hari');
}

export function dasbor(h) {
  const hasil = h.laba - h.iklan, L = h.lengkap, P = h.periode, T = titik(P, h.mulai), bersih = {};
  for (const t of new Set([...Object.keys(h.labaHarian), ...Object.keys(h.iklanHarian)])) bersih[t] = (h.labaHarian[t] || 0) - (h.iklanHarian[t] || 0);
  const persen = (n) => L.omzet ? Math.round(n / L.omzet * 100) + '%' : '-';
  const rincian = [['Penjualan', L.omzet], ['Potongan Shopee', -L.potongan], ['Modal barang', -L.modal], ['Kemasan', -L.kemasan], ['Iklan', -h.iklan]]
    .map((r) => `<tr><td>${r[0]}</td><td>${rupiah(r[1])}</td><td>${persen(Math.abs(r[1]))}</td></tr>`).join('') +
    `<tr class="total"><td>Laba bersih</td><td>${rupiah(hasil)}</td><td>${persen(hasil)}</td></tr>`;
  const nama = (x, sku) => `${aman(String(x.nama).slice(0, 60))}<br><small>${aman((sku || '-') + (x.variasi ? ' / ' + x.variasi : ''))}</small>`;
  const produk = Object.entries(h.produk).sort((a, b) => b[1].omzet - a[1].omzet).map(([sku, x]) =>
    `<tr><td>${nama(x, sku)}</td><td>${x.qty}</td><td>${rupiah(x.omzet)}</td><td>${x.lengkap ? rupiah(x.laba) : 'Belum lengkap'}</td><td>${x.lengkap && x.laba > 0 ? koma(x.omzet / x.laba) : '-'}</td></tr>`).join('');
  const catatan = [];
  if (!h.terhubung) catatan.push('Toko belum terhubung. <a href="/dashboard/hubungkan">Hubungkan toko</a>');
  if (h.galat) catatan.push('Penarikan terakhir gagal, angka memakai data sebelumnya. Pesan: ' + aman(h.galat));
  if (h.tanpaModal.size) catatan.push('Modal belum diisi untuk: ' + aman([...h.tanpaModal].join(', ')) + '. Labanya belum dihitung. <a href="/dashboard/modal">Isi modal</a>');
  if (h.tanpaPenghasilan) catatan.push(h.tanpaPenghasilan + ' baris pesanan belum punya data penghasilan dari Shopee.');
  if (h.galatIklan) catatan.push('Biaya iklan gagal ditarik, angkanya memakai data sebelumnya. Pesan: ' + aman(h.galatIklan));
  else if (!h.adaIklan) catatan.push('Belum ada data biaya iklan untuk periode ini.');
  return halaman(`<div class="atas"><div class="isi">${atas('/dashboard', '<button class="tombol" id="baru">Perbarui data</button>')}
${pilihPeriode('/dashboard', P, h.mulai)}<p>Laba bersih ${P.label}</p><strong>${rupiah(hasil)}</strong><p>${nilaiIklan(h)}</p>
<small id="info" role="status">${h.terakhir ? 'Diperbarui ' + jam(h.terakhir) + ', otomatis tiap jam' : 'Belum ada data'}</small></div></div><main>
${catatan.map((c) => `<p class="contoh">${c}</p>`).join('')}
<div class="kpi enam">${kartu('Omzet hari ini', rupiah(h.omzetHariIni))}${kartu('Iklan terpakai hari ini', hari(0) in h.iklanDekat ? rupiah(h.iklanDekat[hari(0)]) : 'Belum ada', h.saldo ? 'Sampai ' + jam(h.saldo.waktu).split(' ').slice(1).join(' ') : '')}${kartuSaldo(h.saldo, h.galatSaldo, h.iklanDekat)}${kartu('Omzet', rupiah(h.omzet), P.label)}${kartu('Pesanan', h.pesanan, h.batal + ' batal, retur, atau belum dibayar')}${kartu('Biaya iklan', rupiah(h.iklan), P.label)}</div>
${T.daftar.length > 1 ? `<section><h2>Laba bersih per ${T.satuan}</h2>${grafik(T, bersih)}</section><section><h2>Omzet per ${T.satuan}</h2>${grafik(T, h.harian)}</section>` : ''}
<section><h2>Ke mana uang penjualan pergi</h2><table>${rincian}</table><p class="k">Hanya menghitung pesanan yang modal dan penghasilannya sudah lengkap. Kemasan ${rupiah(h.kemasan)} per pesanan.</p></section>
<section><h2>Laba per variasi</h2><div class="gulir"><table><tr><th>Produk</th><th>Terjual</th><th>Omzet</th><th>Laba sebelum iklan</th><th>ROAS impas</th></tr>${produk}</table></div></section>
${KAKI}</main>`,
  GERAK + `const b=document.getElementById('baru'),s=document.getElementById('info');
b.onclick=async()=>{b.disabled=true;s.textContent='Memulai...';
try{for(let i=0;i<60;i++){const r=await fetch('/dashboard/perbarui',{method:'POST'});if(!r.ok||r.redirected)throw Error('Sesi habis. Muat ulang halaman.');const d=await r.json();if(d.galat)throw Error(d.galat);if(d.selesai)return location.reload();s.textContent=d.pesan+'...';if(d.tunggu)await new Promise(f=>setTimeout(f,3000))}
throw Error('Penarikan belum selesai. Coba lagi beberapa menit.')}catch(e){s.textContent='Gagal: '+e.message;b.disabled=false}}`);
}

export function modal({ kemasan, mulai, produk }, tersimpan) {
  const baris = produk.map((p, i) => `<tr><td><label for="m${i}">${aman(p.nama)}<br><small>Berlaku untuk semua variasi</small></label></td><td><input id="m${i}" name="${aman(p.kode)}" inputmode="numeric" pattern="[0-9.]*" value="${p.modal ?? ''}" placeholder="Kosong"></td></tr>`).join('');
  return halaman(`<div class="atas tipis"><div class="isi">${atas('/dashboard/modal')}</div></div><main>${tersimpan ? '<p class="contoh hijau" role="status">Tersimpan.</p>' : ''}
<form method="post"><section><h2>Modal per pcs (Rp)</h2><table>${baris}<tr><td><label for="kemasan">Kemasan per pesanan</label></td><td><input id="kemasan" name="kemasan" inputmode="numeric" pattern="[0-9.]*" value="${kemasan}"></td></tr></table><label class="centang"><input type="checkbox" name="semua" value="1"> Ubah juga pesanan yang sudah lewat</label><p class="k">Kalau tidak dicentang, modal baru berlaku untuk pesanan mulai hari ini dan pembukuan lama tidak berubah.${mulai ? ' Modal sekarang berlaku sejak ' + tanggal(mulai) + '.' : ''}</p><button class="tombol">Simpan</button></section></form>
<section><h2>Simulasi harga</h2><table>${[['h', 'Harga yang dibayar pembeli', 65000], ['c', 'Modal barang', produk[0].modal ?? 0], ['p', 'Kemasan', kemasan], ['f', 'Potongan Shopee (%)', 26], ['t', 'Biaya tetap Shopee per pesanan', 1250]]
    .map((r) => `<tr><td><label for="s${r[0]}">${r[1]}</label></td><td><input id="s${r[0]}" class="sim" inputmode="decimal" value="${r[2]}"></td></tr>`).join('')}
<tr class="total"><td>Laba sebelum iklan</td><td id="laba"></td></tr><tr><td>ROAS impas</td><td id="impas"></td></tr></table><p class="k">Potongan Shopee adalah perkiraan dari pesanan Anda. Angka di dasbor memakai penghasilan asli.</p></section>${KAKI}</main>`,
  `const v=i=>Number(document.getElementById('s'+i).value.replace(/\\./g,'').replace(',','.'))||0,rp=n=>(n<0?'-':'')+'Rp'+Math.abs(Math.round(n)).toLocaleString('id-ID');
const hit=()=>{const h=v('h'),l=h-h*v('f')/100-v('t')-v('c')-v('p');document.getElementById('laba').textContent=rp(l);document.getElementById('impas').textContent=l>0?(h/l).toFixed(1).replace('.',','):'Rugi'};
document.querySelectorAll('.sim').forEach(x=>x.oninput=hit);hit()`);
}

const STATUS = { UNPAID: 'Belum dibayar', READY_TO_SHIP: 'Siap dikirim', PROCESSED: 'Diproses', RETRY_SHIP: 'Kirim ulang', SHIPPED: 'Dikirim', TO_CONFIRM_RECEIVE: 'Menunggu diterima', IN_CANCEL: 'Proses batal', CANCELLED: 'Dibatalkan', TO_RETURN: 'Retur', COMPLETED: 'Selesai' };
const angka = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');

export function pesanan(d) {
  const P = d.periode, url = (k) => `/dashboard/pesanan?${P.kueri}${k === 'semua' ? '' : '&status=' + k}`;
  const baris = d.daftar.map((n) => `<tr><td>${n.barang.map((i) => aman(i.jenis.nama + (i.variasi ? ', ' + i.variasi : '') + (i.qty > 1 ? ' x' + i.qty : ''))).join('<br>')}<br><small>${tanggal(n.tgl)}, ${aman(n.sn)}<span class="hp">, ${STATUS[n.status] || aman(n.status)}</span></small></td><td><span class="st ${n.kelompok}">${STATUS[n.status] || aman(n.status)}</span></td><td>${rupiah(n.omzet)}</td><td>${n.diterima === null ? '-' : rupiah(n.diterima)}</td><td>${n.laba === null ? (n.kelompok === 'batal' ? '-' : 'Belum lengkap') : rupiah(n.laba)}</td></tr>`).join('');
  return halaman(`<div class="atas"><div class="isi">${atas('/dashboard/pesanan')}${pilihPeriode('/dashboard/pesanan', P, d.mulai, d.pilih === 'semua' ? {} : { status: d.pilih })}<p>Pesanan ${P.label}</p><strong>${d.jumlah.semua}</strong><p>${d.jumlah.selesai} selesai, ${d.jumlah.berjalan} berjalan, ${d.jumlah.batal} batal atau retur</p></div></div><main>
<div class="saring" role="group" aria-label="Status">${Object.entries(KELOMPOK).map(([k, n]) => `<a href="${url(k)}"${k === d.pilih ? ' aria-current="true"' : ''}>${n} (${d.jumlah[k]})</a>`).join('')}</div>
<section>${baris ? `<div class="gulir"><table class="pesan"><tr><th>Barang</th><th>Status</th><th>Harga jual</th><th>Diterima</th><th>Laba<br>sebelum iklan</th></tr>${baris}</table></div>` : '<p>Tidak ada pesanan di periode ini.</p>'}</section>${KAKI}</main>`);
}

export function iklan(d) {
  const P = d.periode, T = d.total, G = titik(P, d.mulai), data = {}, gabung = {};
  for (const b of d.harian) {
    data[b.tgl] = b.biaya;
    const x = gabung[G.kunci(b.tgl)] ||= { biaya: 0, dilihat: 0, klik: 0, pesanan: 0, omzet: 0 };
    for (const k in x) x[k] += b[k];
  }
  const roas = (x) => (x.biaya ? koma(x.omzet / x.biaya) : '-'), per = (a, b) => (b ? rupiah(a / b) : '-');
  const baris = Object.entries(gabung).sort((a, b) => (a[0] < b[0] ? 1 : -1)).map(([t, b]) => `<tr><td>${t.length === 7 ? namaBulan(t) : tanggal(t)}</td><td>${rupiah(b.biaya)}</td><td>${angka(b.dilihat)}</td><td>${angka(b.klik)}</td><td>${b.pesanan}</td><td>${rupiah(b.omzet)}</td><td>${roas(b)}</td></tr>`).join('');
  return halaman(`<div class="atas"><div class="isi">${atas('/dashboard/iklan')}${pilihPeriode('/dashboard/iklan', P, d.mulai)}<p>Biaya iklan ${P.label}</p><strong>${rupiah(T.biaya)}</strong><p>Menghasilkan penjualan ${rupiah(T.omzet)}, ROAS ${roas(T)}</p></div></div><main>
${d.galatIklan ? `<p class="contoh">Biaya iklan gagal ditarik, angkanya memakai data sebelumnya. Pesan: ${aman(d.galatIklan)}</p>` : ''}
<div class="kpi">${kartu('Sisa saldo iklan', d.saldo ? rupiah(d.saldo.saldo) : 'Belum ada', d.saldo ? 'Data ' + jam(d.saldo.waktu) : aman(d.galatSaldo || ''))}${kartu('Klik', angka(T.klik), per(T.biaya, T.klik) + ' per klik')}${kartu('Pesanan dari iklan', angka(T.pesanan), per(T.biaya, T.pesanan) + ' per pesanan')}${kartu('Dilihat', angka(T.dilihat), T.dilihat ? koma(T.klik / T.dilihat * 100) + '% diklik' : '')}</div>
${G.daftar.length > 1 ? `<section><h2>Biaya per ${G.satuan}</h2>${grafik(G, data)}</section>` : ''}
<section><h2>Data per ${G.satuan}</h2>${baris ? `<div class="gulir"><table><tr><th>${G.satuan === 'bulan' ? 'Bulan' : 'Tanggal'}</th><th>Biaya</th><th>Dilihat</th><th>Klik</th><th>Pesanan</th><th>Penjualan</th><th>ROAS</th></tr>${baris}</table></div>` : '<p>Belum ada data iklan di periode ini.</p>'}</section>${KAKI}</main>`, GERAK);
}

export function stok(d) {
  const total = d.produk.map((p) => p.variasi.reduce((a, v) => a + v.stok, 0));
  return halaman(`<div class="atas"><div class="isi">${atas('/dashboard/stok')}<p>Total stok</p><strong>${angka(total.reduce((a, b) => a + b, 0))}</strong><p>${d.produk.map((p, i) => aman(p.nama) + ' ' + angka(total[i])).join(', ')}</p><small>${d.waktu ? 'Diperbarui ' + jam(d.waktu) + ', otomatis tiap jam' : 'Muncul setelah data diperbarui dari Dasbor'}</small></div></div><main>
${d.produk.map((p) => `<section><h2>${aman(p.nama)}</h2><table><tr><th>Variasi</th><th>Kode</th><th>Stok</th></tr>${p.variasi.map((v) => `<tr><td>${aman(v.variasi || '-')}</td><td>${aman(v.sku)}</td><td>${angka(v.stok)}</td></tr>`).join('')}</table></section>`).join('') || '<section><p>Belum ada data stok. Buka Dasbor, lalu klik Perbarui data.</p></section>'}${KAKI}</main>`);
}

export function pembukuan(d, { ok, galat }) {
  const r = d.total, P = d.periode, laba = labaBersih(r), url = (b) => '/dashboard/pembukuan?bulan=' + b, kembali = `<input type="hidden" name="kembali" value="${aman(P.kueri)}">`;
  const baris = (n, v, k = '') => `<tr${k}><td>${n}</td><td>${rupiah(v)}</td></tr>`;
  const kotor = r.omzet - r.potongan - r.modal - r.kemasan;
  const labaRugi = baris('Penjualan Shopee', r.omzet) + baris('Potongan Shopee', -r.potongan) + baris('Modal barang', -r.modal) + baris('Kemasan', -r.kemasan) + baris('Laba kotor', kotor, ' class="total"') +
    baris('Iklan Shopee', -r.iklan) + baris('Pengeluaran lain', -r.kurang) + baris('Pemasukan lain', r.tambah) + baris('Laba bersih', laba, ' class="total"');
  const pilihan = (arah) => Object.entries(KATEGORI).filter(([, v]) => arah.includes(v[1])).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
  const catatan = d.catatan.map((c) => {
    const [nama, arah] = KATEGORI[c.kategori] || ['Pengeluaran lain', -1];
    return `<tr><td>${aman(c.ket || nama)}<br><small>${tanggal(c.tgl)}, ${nama}</small></td><td>${rupiah(arah ? arah * c.jumlah : c.jumlah)}${arah ? '' : '<br><small>tidak mengurangi laba</small>'}</td><td><form method="post" class="hapus"><input type="hidden" name="aksi" value="hapus"><input type="hidden" name="id" value="${c.id}">${kembali}<button aria-label="Hapus ${aman(c.ket || nama)}">Hapus</button></form></td></tr>`;
  }).join('');
  const bulan = Object.keys(d.rekap).filter((b) => b <= d.kini.slice(0, 7)).sort(), J = {};
  for (const b of bulan) for (const k in d.rekap[b]) J[k] = (J[k] || 0) + d.rekap[b][k];
  const kolom = (x) => `<td>${x.pesanan}</td><td>${rupiah(x.omzet)}</td><td>${rupiah(x.iklan)}</td><td>${rupiah(labaBersih(x))}</td>`;
  const setahun = bulan.map((b) => `<tr><td><a href="${url(b)}">${namaBulan(b)}</a></td>${kolom(d.rekap[b])}</tr>`).join('') + `<tr class="total"><td>Jumlah</td>${kolom(J)}</tr>`;
  const th = [P.dari.slice(0, 4), P.sampai.slice(0, 4)], lalu = String(th[0] - 1);
  return halaman(`<div class="atas"><div class="isi">${atas('/dashboard/pembukuan', `<a class="tombol" href="/dashboard/pembukuan/unduh?${aman(P.kueri)}">Unduh laporan</a>`)}
${pilihPeriode('/dashboard/pembukuan', P, d.mulai)}<p>Laba bersih ${P.label}</p><strong>${rupiah(laba)}</strong><p>${r.pesanan} pesanan, penjualan ${rupiah(r.omzet)}</p></div></div><main>
${ok ? `<p class="contoh hijau" role="status">${ok === 'hapus' ? 'Catatan dihapus.' : 'Catatan tersimpan.'}</p>` : ''}${galat ? `<p class="contoh" role="alert">Belum tersimpan. ${aman(galat)}</p>` : ''}
${d.riwayat ? '' : '<p class="contoh">Pesanan lama sedang ditarik dari Shopee. Angka bulan sebelumnya akan lengkap setelah selesai.</p>'}
${r.belum ? `<p class="contoh">${r.belum} pesanan belum dihitung karena modal atau penghasilannya belum ada. <a href="/dashboard/modal">Cek modal</a></p>` : ''}
<section><h2>Laba rugi</h2><table>${labaRugi}</table>${r.bahan ? `<p class="k">Belanja bahan dan kemasan di periode ini ${rupiah(r.bahan)}. Tidak dikurangkan lagi karena sudah terhitung lewat modal per pcs dan kemasan per pesanan.</p>` : ''}</section>
<section><h2>Catat transaksi</h2><form method="post" class="catat"><input type="hidden" name="aksi" value="tambah">${kembali}
<label>Jenis<select name="kategori" required><optgroup label="Pengeluaran">${pilihan([-1, 0])}</optgroup><optgroup label="Pemasukan">${pilihan([1])}</optgroup></select></label>
<label>Tanggal<input type="date" name="tgl" required max="${d.kini}" value="${P.sampai}"></label>
<label>Jumlah (Rp)<input name="jumlah" inputmode="numeric" required placeholder="150000" autocomplete="off"></label>
<label>Keterangan<input name="ket" maxlength="200" placeholder="Misalnya token listrik" autocomplete="off"></label><button class="tombol">Simpan</button></form>
<p class="k">Penjualan dan iklan Shopee tercatat otomatis, jadi tidak perlu ditulis lagi.</p></section>
<section><h2>Catatan ${P.label}</h2>${catatan ? `<table>${catatan}</table>` : '<p>Belum ada catatan di periode ini.</p>'}</section>
<section><h2>Rekap ${th[0] === th[1] ? th[0] : th.join(' sampai ')}</h2><div class="gulir"><table><tr><th>Bulan</th><th>Pesanan</th><th>Penjualan</th><th>Iklan</th><th>Laba bersih</th></tr>${setahun}</table></div>${lalu >= d.mulai.slice(0, 4) ? `<p><a href="/dashboard/pembukuan?bulan1=${lalu}-01&amp;bulan2=${lalu}-12">Lihat rekap ${lalu}</a></p>` : ''}</section>
<p><a class="lanjut" href="/dashboard/pesanan?${aman(P.k === 'lalu' ? 'bulan=' + P.dari.slice(0, 7) : P.kueri)}">Lihat pesanan ${P.label}</a></p>${KAKI}</main>`,
  `document.querySelectorAll('.hapus').forEach(f=>f.onsubmit=()=>confirm('Hapus catatan ini?'))`);
}

export const pesan = (judul, isi) => halaman(`<main><h1>${aman(judul)}</h1>${isi}</main>`);

const GAYA = `*{box-sizing:border-box}body{margin:0;background:#f3f4f8;color:#1a1b2f;font:16px/1.5 Roboto,system-ui,Arial,sans-serif}main,.isi{max-width:1000px;margin:auto;padding:20px 16px}
.atas{background:#1a1b2f;color:#fff}.atas header{display:flex;justify-content:space-between;align-items:center;margin-bottom:20px}h1{font-size:22px;margin:0 0 12px}.atas h1{margin:0}
h2{font-size:17px;margin:0 0 12px}p{margin:0 0 12px}.atas p{margin:0}.atas strong{display:block;font-size:44px;line-height:1.2;margin:2px 0 6px}.atas small{color:#c3c5da;display:block;margin-top:8px}
.utama{display:flex;gap:22px;overflow-x:auto;scrollbar-width:none;margin:-8px 0 20px;border-bottom:1px solid #3b3d5c}.utama a{flex:none;color:#c3c5da;text-decoration:none;padding:10px 0;border-bottom:3px solid transparent}.utama [aria-current]{color:#fff;font-weight:700;border-color:#ffc107}.tipis .isi{padding-bottom:0}.tipis .utama{margin-bottom:0;border:0}
.pilih{display:inline-flex;background:#2a2c47;border-radius:10px;padding:4px}.pilih a{flex:none;color:#fff;text-decoration:none;padding:8px 14px;border-radius:7px;font-size:14px}.pilih .aktif{background:#fff;color:#1a1b2f}
.periode{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:20px}details{flex:none;max-width:100%}details[open]{flex:1 1 100%}summary{display:inline-block;list-style:none;cursor:pointer;background:#2a2c47;border-radius:10px;padding:12px 14px;font-size:14px;line-height:21px}summary::-webkit-details-marker{display:none}summary::after{content:"";display:inline-block;width:7px;height:7px;margin:0 2px 3px 10px;border:solid;border-width:0 2px 2px 0;transform:rotate(45deg)}details.aktif summary{background:#fff;color:#1a1b2f}
details>div{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:20px 32px;background:#2a2c47;border-radius:10px;padding:16px;margin-top:8px}details form{display:grid;grid-template-columns:1fr 1fr;gap:10px 12px}details form>b,details .tombol{grid-column:1/-1}details label{display:grid;gap:4px;font-size:14px;color:#c3c5da}details input,details select{width:100%;min-width:0;min-height:44px;text-align:left;color:#1a1b2f}
.catat{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;align-items:end;margin-bottom:12px}.catat label{display:grid;gap:4px;font-size:14px;color:#5a5d75}.catat input,.catat select{width:100%;min-height:46px;text-align:left}.catat .tombol{min-height:46px}
.saring{display:flex;flex-wrap:wrap;gap:8px}.saring a{color:#1a1b2f;text-decoration:none;background:#fff;border:1px solid #c9cbdb;border-radius:8px;padding:8px 12px;font-size:14px}.saring [aria-current]{background:#1a1b2f;border-color:#1a1b2f;color:#fff}
.st{font-size:14px}.selesai{color:#14532d}.berjalan{color:#7a4b00}.batal{color:#b3261e}.lanjut{color:#1a1b2f;font-weight:700}
.hp{display:none}.kpi.enam{grid-template-columns:repeat(3,1fr)}
.centang{display:flex;gap:10px;align-items:center;margin:0 0 6px}.centang input{width:20px;height:20px;margin:0}.hapus button{background:none;border:0;font:inherit;font-size:14px;color:#b3261e;text-decoration:underline;cursor:pointer;padding:10px 0}
.k,small{color:#5a5d75;font-size:13px}.contoh{background:#fff3d6;color:#5c4300;padding:10px 12px;border-radius:8px;font-size:14px;overflow-wrap:anywhere}.contoh a{color:inherit;font-weight:700}.hijau{background:#dff5e3;color:#14532d}
.kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:12px}.kpi div,section{background:#fff;border-radius:12px;padding:16px}.kpi small{display:block}.kpi b{display:block;font-size:21px}
section{margin:12px 0}section>:last-child{margin-bottom:0}svg{display:block;width:100%;margin-bottom:8px}svg text{font-size:12px;fill:#5a5d75}svg line{stroke:#9a9cb3}.sentuh{fill:transparent}g:hover .sentuh{fill:#eceef5}.plus{fill:#2a78d6}.minus{fill:#d03b3b}
.gulir{overflow-x:auto}table{width:100%;border-collapse:collapse;font-size:15px;margin-bottom:12px}th{font-size:13px;text-align:left;color:#5a5d75}td,th{padding:9px 0;border-top:1px solid #e4e6ef}tr:first-child>*{border-top:0}
td:not(:first-child),th:not(:first-child){text-align:right;white-space:nowrap;padding-left:14px;font-variant-numeric:tabular-nums}td:first-child{min-width:130px}.total td{font-weight:700;border-top:2px solid #1a1b2f}
input,select{width:120px;font:inherit;text-align:right;padding:9px 10px;border:1px solid #9a9cb3;border-radius:8px;background:#fff;color:inherit}
.tombol{display:inline-block;background:#ffc107;color:#1a1b2f;font:inherit;font-weight:700;text-decoration:none;padding:10px 16px;border:0;border-radius:8px;cursor:pointer}.tombol:disabled{opacity:.6;cursor:wait}:focus-visible{outline:3px solid #2a78d6;outline-offset:2px}
footer{display:flex;flex-wrap:wrap;gap:8px 24px;padding:12px 0 24px}footer a{color:#1a1b2f;padding:6px 0}@media(max-width:560px){.pilih{display:flex;justify-content:space-between;flex:1 1 100%}.pilih a{padding:8px 9px;font-size:13px}details>div{grid-template-columns:minmax(0,1fr)}.kpi.enam{grid-template-columns:1fr 1fr}.atas strong{font-size:36px}svg text{font-size:24px}.pesan tr>:nth-child(2),.pesan tr>:nth-child(4){display:none}.hp{display:inline}.utama{gap:0;justify-content:space-between}.utama a{font-size:14px}}`;

function halaman(isi, skrip = '') {
  const nonce = crypto.randomUUID();
  return new Response(`<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>byCahya</title><style nonce="${nonce}">${GAYA}</style></head><body>${isi}${skrip ? `<script nonce="${nonce}">${skrip}</script>` : ''}</body></html>`, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': `default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`
    }
  });
}
