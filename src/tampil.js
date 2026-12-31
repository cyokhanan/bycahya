import { hari } from './tarik.js';
import { KATEGORI, KELOMPOK, RINCI, diterima, labaJual, labaBersih, hasilRetur } from './buku.js';
import { PRODUK } from './produk.js';
import { BINTANG } from './data.js';
import { GAYA, ikon } from './gaya.js';
import { NAMA, LIHAT, tanggal, namaBulan, geser, titik, jumlahkan } from './periode.js';

export const aman = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const angka = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
export const rupiah = (n) => (Math.round(n) < 0 ? '-' : '') + 'Rp' + angka(Math.abs(n));
const koma = (n) => n.toFixed(1).replace('.', ',');
const jam = (ms) => { const [t, j] = new Date(ms + 7 * 3600000).toISOString().split('T'); return (t === hari(0) ? '' : tanggal(t) + ' ') + j.slice(0, 5) + ' WIB'; };
const warna = (n) => (Math.round(n) < 0 ? ' class="rugi"' : '');
const butir = (judul, nilai, ket = '') => `<div><small>${judul}</small><b>${nilai}</b>${ket ? `<small>${ket}</small>` : ''}</div>`;
const info = (isi, jenis = '') => `<p class="pesan-info ${jenis}"${jenis ? ' role="status"' : ''}>${isi}</p>`;
const kosong = (isi) => `<p class="kosong">${isi}</p>`;

const STATUS = { UNPAID: 'Belum dibayar', READY_TO_SHIP: 'Siap dikirim', PROCESSED: 'Diproses', RETRY_SHIP: 'Kirim ulang', SHIPPED: 'Dikirim', TO_CONFIRM_RECEIVE: 'Menunggu diterima', IN_CANCEL: 'Proses batal', CANCELLED: 'Dibatalkan', TO_RETURN: 'Retur', COMPLETED: 'Selesai' };

const HALAMAN = [['/dashboard', 'Dasbor', 'dasbor'], ['/dashboard/pesanan', 'Pesanan', 'pesanan'], ['/dashboard/pembeli', 'Pembeli', 'pembeli'], ['/dashboard/ulasan', 'Ulasan', 'ulasan'], ['/dashboard/iklan', 'Iklan', 'iklan'], ['/dashboard/dana', 'Dana', 'dana'], ['/dashboard/stok', 'Stok', 'stok'], ['/dashboard/pembukuan', 'Pembukuan', 'buku'], ['/dashboard/modal', 'Modal', 'modal']];
const AKUN = [['/dashboard/hubungkan', 'Hubungkan toko', 'tautan'], ['/cdn-cgi/access/logout', 'Keluar', 'keluar']];

// Kerangka semua halaman: menu, judul, tombol utama, lalu isinya.
function kerangka(jalur, { status = '', aksi = '' }, isi, skrip) {
  const judul = HALAMAN.find((h) => h[0] === jalur)[1];
  return halaman(judul, `<a class="lewati" href="#isi">Langsung ke isi</a><div class="samping"><a class="merek" href="/">byCahya</a><nav class="menu" aria-label="Halaman">${HALAMAN.map(([u, n, i]) => `<a href="${u}"${u === jalur ? ' aria-current="page"' : ''}>${ikon(i)}${n}</a>`).join('')}</nav>
<div class="akun">${AKUN.map(([u, n, i]) => `<a href="${u}">${ikon(i)}${n}</a>`).join('')}</div></div>
<main class="isi" id="isi"><div class="kepala"><div><h1>${judul}</h1>${status}</div>${aksi}</div>
${isi}<div class="kaki"><a href="/dashboard/ulasan">Ulasan</a><a href="/dashboard/pembeli">Blokir pembeli</a><a href="/dashboard/modal">Modal</a>${AKUN.map(([u, n]) => `<a href="${u}">${n}</a>`).join('')}</div></main>`, skrip);
}

// Grafik batang per hari atau per bulan. Nilai minus digambar ke bawah garis nol.
function grafik(T, harian, nama) {
  const data = jumlahkan(T, harian), nilai = T.daftar.map((t) => data[t] || 0), n = nilai.length;
  const atas = Math.max(0, ...nilai), bawah = Math.min(0, ...nilai), skala = 100 / ((atas - bawah) || 1), nol = atas * skala;
  const isi = nilai.map((v, i) => {
    const t = Math.abs(v) * skala;
    return `<g><title>${T.nama(T.daftar[i])}: ${rupiah(v)}</title><rect class="sentuh" x="${i}" y="0" width="1" height="100"/><rect class="${v < 0 ? 'minus' : 'plus'}" x="${i + .16}" y="${(v < 0 ? nol : nol - t).toFixed(2)}" width=".68" height="${t.toFixed(2)}"/></g>`;
  }).join('');
  const m = Math.min(n, 6), label = Array.from({ length: m }, (_, k) => T.nama(T.daftar[Math.round(k * (n - 1) / ((m - 1) || 1))]));
  return `<div class="grafik"><div class="baca"><span>Tertinggi ${rupiah(atas)}${bawah < 0 ? ', terendah ' + rupiah(bawah) : ''}</span><output></output></div>
<svg class="batang" viewBox="0 0 ${n} 100" preserveAspectRatio="none" role="img" aria-label="${nama} per ${T.satuan}">${isi}<line x1="0" x2="${n}" y1="${nol.toFixed(2)}" y2="${nol.toFixed(2)}"/></svg><div class="skala" aria-hidden="true">${label.map((l) => `<span>${l}</span>`).join('')}</div></div>`;
}
const GERAK = `document.querySelectorAll('.batang g').forEach(g=>{g.onpointerenter=g.onclick=()=>{const s=g.parentNode;s.querySelector('.pilihan')?.classList.remove('pilihan');g.classList.add('pilihan');s.parentNode.querySelector('output').textContent=g.firstChild.textContent}});`;

// ROAS dari Shopee belum memuat PPN, jadi titik impasnya dinaikkan sebesar PPN supaya bisa dibandingkan langsung.
export const roasImpas = (omzet, laba, ppn) => omzet / laba * (1 + ppn / 100);
function nilaiIklan(h) {
  const T = h.total, laba = labaJual(T);
  if (!T.iklan || !T.omzet) return '';
  if (laba <= 0) return 'Penjualan sudah rugi sebelum iklan. Naikkan harga jual dulu.';
  const roas = h.omzetIklan / T.iklan, impas = roasImpas(T.omzet, laba, h.ppn);
  return `ROAS iklan ${koma(roas)} dan titik impas ${koma(impas)}. ${roas < impas ? 'Iklan masih merugi.' : 'Iklan sudah menguntungkan.'}`;
}

// Pemilih periode: pilihan cepat dulu, lalu rentang tanggal atau bulan.
function pilihPeriode(jalur, p, mulai, lain = {}) {
  if (p.izin.length === 1) return '';
  const ekor = Object.entries(lain).map(([k, v]) => `&${k}=${v}`).join(''), sembunyi = Object.entries(lain).map(([k, v]) => `<input type="hidden" name="${k}" value="${v}">`).join('');
  const kini = hari(0), bebas = p.k === 'tgl' || p.k === 'bln', bulan = [];
  for (let b = kini.slice(0, 7), n = 0; n < 36 && (b >= mulai.slice(0, 7) || b >= p.dari.slice(0, 7)); b = geser(b, -1), n++) bulan.push(b);
  const pilihan = (x) => bulan.map((b) => `<option value="${b}"${b === x ? ' selected' : ''}>${namaBulan(b)}</option>`).join('');
  return `<div class="periode"><nav class="pilih" aria-label="Periode">${p.izin.map((k) => `<a href="${jalur}?p=${k}${ekor}"${k === p.k ? ' class="aktif" aria-current="page"' : ''}>${NAMA[k]}</a>`).join('')}</nav>
<details${bebas ? ' class="aktif"' : ''}><summary>${bebas ? p.label : 'Pilih rentang'}</summary><div class="rentang">
<form action="${jalur}">${sembunyi}<b>Rentang tanggal</b><label class="kolom">Dari<input type="date" name="dari" required max="${kini}" value="${p.dari}"></label><label class="kolom">Sampai<input type="date" name="sampai" required max="${kini}" value="${p.sampai}"></label><button class="tombol">Tampilkan</button></form>
<form action="${jalur}">${sembunyi}<b>Rentang bulan</b><label class="kolom">Dari<select name="bulan1">${pilihan(p.dari.slice(0, 7))}</select></label><label class="kolom">Sampai<select name="bulan2">${pilihan(p.sampai.slice(0, 7))}</select></label><button class="tombol">Tampilkan</button></form></div></details></div>`;
}

// Perkiraan umur saldo memakai rata-rata biaya 7 hari terakhir, tanpa hari ini.
function butirSaldo(s, galat, harian = {}) {
  if (!s) return butir('Sisa saldo iklan', 'Belum ada', galat ? aman(galat) : 'Muncul setelah data diperbarui');
  const biaya = [1, 2, 3, 4, 5, 6, 7].map((n) => harian[hari(n)] || 0).reduce((a, b) => a + b, 0) / 7, umur = biaya ? Math.floor(s.saldo / biaya) : null;
  return butir('Sisa saldo iklan', rupiah(s.saldo), galat ? 'Data ' + jam(s.waktu) + ', pembaruan gagal' : umur === null ? 'Data ' + jam(s.waktu) : umur < 1 ? '<span class="rugi">Habis dalam sehari</span>' : 'Cukup sekitar ' + umur + ' hari');
}

const catatanModal = (set) => (set.size ? info('Modal belum diisi untuk: ' + aman([...set].join(', ')) + '. Sementara dianggap Rp0, jadi labanya terlihat terlalu besar. <a href="/dashboard/modal">Isi modal</a>') : '');
const catatanIklan = (t) => (t ? info(`Data iklan baru tersedia sejak ${tanggal(t)}. Laba sebelum tanggal itu belum dikurangi biaya iklan.`) : '');
const catatanRetur = (n) => (n ? info(`${n} retur masih diproses dan belum dihitung sampai ada keputusan dari Shopee. <a href="/dashboard/dana">Lihat retur</a>`) : '');

export function dasbor(h) {
  const T = h.total, P = h.periode, hasil = labaBersih(T), G = titik(P, h.mulai), banyak = G.daftar.length > 1, tiap = (f) => Object.fromEntries(Object.entries(h.dalam).map(([t, x]) => [t, f(x)]));
  const persen = (n) => (T.omzet ? Math.round(n / T.omzet * 100) + '%' : '-'), balik = hasilRetur(T), lain = T.masuk - T.modalLuar - T.keluar;
  const rincian = [['Dipotong Shopee', T.dipotong], ['Modal barang', T.modal], ['Kemasan', T.kemasan], ['Iklan dan PPN', T.iklan + T.ppn]]
    .map(([n, v]) => `<tr><td>${n}</td><td class="bagian sembunyi"><svg viewBox="0 0 100 1" preserveAspectRatio="none" aria-hidden="true"><rect width="${T.omzet ? Math.max(0, Math.min(100, v / T.omzet * 100)).toFixed(1) : 0}" height="1"/></svg></td><td>${rupiah(-v)}</td><td>${persen(v)}</td></tr>`).join('') +
    (balik ? `<tr><td>Retur dan batal</td><td class="sembunyi"></td><td>${rupiah(balik)}</td><td>${persen(Math.abs(balik))}</td></tr>` : '') +
    (lain ? `<tr><td>Catatan lain</td><td class="sembunyi"></td><td>${rupiah(lain)}</td><td>${persen(Math.abs(lain))}</td></tr>` : '');
  const produk = Object.entries(h.produk).sort((a, b) => b[1].omzet - a[1].omzet).map(([sku, x]) =>
    `<tr><td>${aman(x.variasi || x.jenis)}<small>${aman(x.variasi ? x.jenis : sku)}</small></td><td>${x.qty}</td><td class="sembunyi">${rupiah(x.omzet)}</td><td${warna(x.laba)}>${x.tanpaModal ? 'Isi modal' : rupiah(x.laba)}</td><td class="sembunyi">${x.tanpaModal ? '-' : rupiah(x.laba / x.qty)}</td><td>${!x.tanpaModal && x.laba > 0 ? koma(roasImpas(x.omzet, x.laba, h.ppn)) : '-'}</td></tr>`).join('');
  const catatan = [], K = h.status, tidak = [['batal', 'batal'], ['retur', 'retur'], ['belum', 'belum dibayar']].filter(([k]) => K[k]).map(([k, n]) => K[k] + ' ' + n).join(', ');
  if (!h.s.toko) catatan.push('Toko belum terhubung. <a href="/dashboard/hubungkan">Hubungkan toko</a>');
  if (h.s.galat) catatan.push('Penarikan terakhir gagal, angka memakai data sebelumnya. Pesan: ' + aman(h.s.galat));
  if (h.s.galatIklan) catatan.push('Biaya iklan gagal ditarik, angkanya memakai data sebelumnya. Pesan: ' + aman(h.s.galatIklan));
  else if (!h.adaIklan) catatan.push('Belum ada data biaya iklan untuk periode ini.');
  if (h.ulasan) catatan.push(`${h.ulasan} ulasan bintang 1-3 belum dibalas. <a href="/dashboard/ulasan">Lihat ulasan</a>`);
  return kerangka('/dashboard', {
    status: `<p class="status" id="info" role="status">${h.s.terakhir ? 'Diperbarui ' + jam(h.s.terakhir) : 'Belum ada data'}</p>`,
    aksi: `<button class="tombol" id="baru">${ikon('baru')}Perbarui data</button>`
  }, `${pilihPeriode('/dashboard', P, h.mulai)}${catatan.map((c) => info(c)).join('')}${catatanModal(h.tanpaModal)}${P.dari < h.tanpaIklan ? catatanIklan(h.tanpaIklan) : ''}
<section class="panel utama${banyak ? '' : ' satu'}"><div><h2>Laba bersih ${P.label}</h2><strong${warna(hasil)}>${rupiah(hasil)}</strong><p>${nilaiIklan(h)}</p></div>${banyak ? grafik(G, tiap(labaBersih), 'Laba bersih') : ''}</section>
<div class="angka">${butir('Omzet hari ini', rupiah(h.hariIni.omzet), h.hariIni.pesanan + ' pesanan')}${butir('Iklan terpakai hari ini', hari(0) in h.iklanHarian ? rupiah(h.iklanHarian[hari(0)]) : 'Belum ada', h.s.saldoIklan ? 'Sampai ' + jam(h.s.saldoIklan.waktu) : '')}${butirSaldo(h.s.saldoIklan, h.s.galatSaldo, h.iklanHarian)}</div>
<div class="${banyak ? 'dua sama' : ''}">${banyak ? `<section class="panel"><h2>Omzet per ${G.satuan}</h2>${grafik(G, tiap((x) => x.omzet), 'Omzet')}</section>` : ''}
<section class="panel"><h2>Ke mana uang penjualan pergi</h2><table class="polos"><tr><td>Penjualan</td><td class="sembunyi"></td><td>${rupiah(T.omzet)}</td><td>${persen(T.omzet)}</td></tr>${rincian}<tr class="total"><td>Laba bersih</td><td class="sembunyi"></td><td${warna(hasil)}>${rupiah(hasil)}</td><td>${persen(hasil)}</td></tr></table></section></div>
<div class="angka">${butir('Omzet', rupiah(T.omzet), T.pesanan ? 'Rata-rata ' + rupiah(T.omzet / T.pesanan) + ' per pesanan' : '')}${butir('Pesanan', T.pesanan, tidak ? 'Tidak termasuk ' + tidak : '')}${butir('Biaya iklan', rupiah(T.iklan), T.ppn ? 'Ditambah PPN ' + rupiah(T.ppn) : '')}</div>
<section class="panel"><h2>Laba per variasi</h2>${produk ? `<div class="gulir"><table><tr><th>Variasi</th><th>Terjual</th><th class="sembunyi">Omzet</th><th>Laba sebelum iklan</th><th class="sembunyi">Laba per pcs</th><th>ROAS impas</th></tr>${produk}</table></div>` : kosong('Belum ada penjualan di periode ini.')}${T.perkiraan ? `<p class="k">Potongan Shopee untuk ${T.perkiraan} pesanan masih perkiraan, dan diganti otomatis begitu angka aslinya keluar.</p>` : ''}</section>`,
  GERAK + `const b=document.getElementById('baru'),s=document.getElementById('info');
b.onclick=async()=>{b.disabled=true;s.textContent='Memulai...';
try{for(let i=0;i<60;i++){const r=await fetch('/dashboard/perbarui',{method:'POST'});if(!r.ok||r.redirected)throw Error('Sesi habis. Muat ulang halaman.');const d=await r.json();if(d.galat)throw Error(d.galat);if(d.selesai)return location.reload();s.textContent=d.pesan+'...';if(d.tunggu)await new Promise(f=>setTimeout(f,3000))}
throw Error('Penarikan belum selesai. Coba lagi beberapa menit.')}catch(e){s.textContent='Gagal: '+e.message;b.disabled=false}}`);
}

export function pesanan(d) {
  const P = d.periode, url = (k) => `/dashboard/pesanan?${P.kueri}${k === 'semua' ? '' : '&status=' + k}`;
  const uang = (n, v) => (n.dihitung ? rupiah(v) : '-');
  const lencana = (n) => `<span class="st ${n.kelompok}">${n.kelompok === 'retur' ? 'Retur' : STATUS[n.status] || aman(n.status)}</span>`;
  const baris = d.daftar.map((n) => `<tr><td>${n.barang.map((i) => aman(i.jenis.nama + (i.variasi ? ', ' + i.variasi : '') + (i.qty > 1 ? ' x' + i.qty : ''))).join('<br>')}<small>${tanggal(n.tgl)}, ${aman(n.sn)}</small><span class="hp">${lencana(n).replace('class="st', 'class="st kecil')}</span></td><td class="sembunyi kiri">${lencana(n)}</td><td>${rupiah(n.omzet)}</td><td class="sembunyi">${n.retur && !n.retur.tunggu ? rupiah(n.retur.dana) : uang(n, n.omzet - n.dipotong)}</td><td${n.dihitung ? warna(n.laba) : n.retur ? warna(n.retur.hasil) : ''}>${n.dihitung && n.barang.some((i) => i.tanpaModal) ? 'Isi modal' : n.retur ? (n.retur.tunggu ? 'Menunggu' : rupiah(n.retur.hasil)) : uang(n, n.laba)}${n.dihitung && n.perkiraan ? '<small>perkiraan</small>' : ''}</td></tr>`).join('');
  return kerangka('/dashboard/pesanan', { status: `<p class="status">${P.label}</p>`, aksi: `<a class="tombol" href="/dashboard/pembeli">${ikon('pembeli')}Blokir pembeli</a>` }, `${pilihPeriode('/dashboard/pesanan', P, d.mulai, d.pilih === 'semua' ? {} : { status: d.pilih })}
${catatanModal(d.tanpaModal)}
<nav class="angka saring" aria-label="Status pesanan">${Object.entries(KELOMPOK).filter(([k]) => k !== 'belum' || d.jumlah[k] || d.pilih === k).map(([k, n]) => `<a href="${url(k)}"${k === d.pilih ? ' aria-current="true"' : ''}><small>${n}</small><b>${k === 'semua' ? `<strong>${d.jumlah[k]}</strong>` : d.jumlah[k]}</b></a>`).join('')}</nav>
<section class="panel">${baris ? `<table><tr><th>Barang</th><th class="sembunyi kiri">Status</th><th>Harga jual</th><th class="sembunyi">Diterima</th><th>Laba sebelum iklan</th></tr>${baris}</table>` : kosong('Tidak ada pesanan di periode ini.')}</section>`);
}

const DAFTAR = { cek: 'Perlu dicek', blokir: 'Diblokir', lewati: 'Dilewati' };
export function pembeli(d) {
  const K = d.kelompok, tombol = (x, isi, nama, kelas = '') => `<form method="post"><input type="hidden" name="uid" value="${aman(x.uid)}"><input type="hidden" name="lihat" value="${d.lihat}"><button class="tombol ${kelas}" name="isi" value="${isi}">${nama}</button></form>`;
  const baris = K[d.lihat].map((x) => {
    const terbaca = x.nama && !x.nama.includes('*'), lain = x.kali - x.bayar;
    const alasan = [x.bayar ? x.bayar + ' kali gagal bayar' : '', lain ? lain + ' kali dibatalkan sistem karena hal lain' : ''].filter(Boolean).join(', ');
    return `<li><div><b>${terbaca ? aman(x.nama) : 'Nama disamarkan Shopee'}</b><small>${alasan}. Terakhir ${tanggal(x.terakhir)}, pesanan ${aman(x.sn)}</small></div><div class="deret">${terbaca ? `<button class="tombol garis salin" data-nama="${aman(x.nama)}">Salin nama</button><a class="tombol garis" href="https://shopee.co.id/${encodeURIComponent(x.nama)}" target="_blank" rel="noopener noreferrer">Buka profil</a>` : ''}${d.lihat === 'cek' ? tombol(x, 'blokir', 'Sudah diblokir') + tombol(x, 'lewati', 'Lewati', 'garis') : tombol(x, 'cek', 'Kembalikan ke daftar', 'garis')}</div></li>`;
  }).join('');
  return kerangka('/dashboard/pembeli', { status: `<p class="status">${d.terakhir ? 'Diperbarui ' + jam(d.terakhir) : 'Belum ada data'}</p>` }, `<nav class="lihat" aria-label="Daftar pembeli">${Object.entries(DAFTAR).map(([k, n]) => `<a href="/dashboard/pembeli${k === 'cek' ? '' : '?lihat=' + k}"${k === d.lihat ? ' aria-current="page"' : ''}>${n} (${K[k].length})</a>`).join('')}</nav><div class="atas-jarak"></div>
${d.lengkap ? '' : info('Pesanan lama sedang diperiksa. Daftarnya bertambah sampai selesai, biasanya kurang dari satu jam.')}
${d.lihat === 'cek' ? '<section class="panel"><h2>Cara memblokir</h2><ol class="langkah"><li>Tekan <b>Salin nama</b>.</li><li>Di aplikasi Shopee, buka Live, tekan cari, lalu tempel namanya.</li><li>Buka profilnya, tekan menu di kanan atas, lalu pilih <b>Blokir</b>.</li><li>Kembali ke sini dan tekan <b>Sudah diblokir</b>.</li></ol><p class="k">Tombol Sudah diblokir hanya mencatat. Pemblokirannya tetap terjadi di aplikasi Shopee.</p></section>' : ''}
<section class="panel"><h2>${DAFTAR[d.lihat]}</h2>${baris ? `<ul class="orang">${baris}</ul>` : kosong(d.lihat === 'cek' ? 'Tidak ada pembeli yang perlu dicek.' : 'Belum ada pembeli di daftar ini.')}${d.lihat === 'lewati' && baris ? '<p class="k">Pembeli yang dilewati muncul lagi di Perlu dicek kalau pesanannya gagal lagi.</p>' : ''}</section>`,
  `document.querySelectorAll('.salin').forEach(b=>b.onclick=async()=>{try{await navigator.clipboard.writeText(b.dataset.nama);b.textContent='Tersalin'}catch{b.textContent=b.dataset.nama}setTimeout(()=>b.textContent='Salin nama',2500)})`);
}

const bintang = (n) => `<span class="bintang" role="img" aria-label="Bintang ${n} dari 5">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>`;
export function ulasan(d) {
  const n = d.jumlah.reduce((a, b) => a + b, 0), rata = n ? d.jumlah.reduce((a, b, i) => a + b * (i + 1), 0) / n : 0;
  const sebaran = [5, 4, 3, 2, 1].map((b) => { const v = d.jumlah[b - 1]; return `<tr><td>${bintang(b)}</td><td class="bagian"><svg viewBox="0 0 100 1" preserveAspectRatio="none" aria-hidden="true"><rect width="${n ? (v / n * 100).toFixed(1) : 0}" height="1"/></svg></td><td>${v}</td></tr>`; }).join('');
  const baris = d.daftar.slice(0, 200).map((u) => `<li><div class="kepala-ulasan">${bintang(u.bintang)}${u.balasan ? '' : `<span class="st ${u.bintang <= 3 ? 'batal' : ''}">Belum dibalas</span>`}</div><p>${u.isi ? aman(u.isi) : '<span class="redup">Tanpa komentar</span>'}</p><small>${aman(u.produk + (u.variasi ? ', ' + u.variasi : ''))}. ${tanggal(u.tgl)}${u.sn ? ', pesanan ' + aman(u.sn) : ''}${u.media ? `, ${u.media} foto atau video` : ''}</small>${u.balasan ? `<blockquote><b>Balasan Anda</b><br>${aman(u.balasan)}</blockquote>` : ''}</li>`).join('');
  return kerangka('/dashboard/ulasan', { status: `<p class="status">${d.terakhir ? 'Diperbarui ' + jam(d.terakhir) : 'Belum ada data'}</p>` }, `<div class="atas-jarak"></div>${d.galat ? info('Ulasan gagal ditarik. Pesan: ' + aman(d.galat)) : ''}
<div class="angka">${butir('Nilai rata-rata', n ? koma(rata) : '-', n + ' ulasan')}${butir('Bintang 1-3', d.hitung.rendah, n ? Math.round(d.hitung.rendah / n * 100) + '% dari semua ulasan' : '')}${butir('Belum dibalas', d.belum, 'Dari ulasan bintang 1-3')}</div>
<div class="dua sama"><section class="panel"><h2>Sebaran bintang</h2><table class="polos">${sebaran}</table></section><section class="panel"><h2>Asal ulasan bintang 1-3</h2>${d.variasi.length ? `<table class="polos">${d.variasi.map(([k, v]) => `<tr><td>${aman(k)}</td><td>${v}</td></tr>`).join('')}</table>` : kosong('Belum ada ulasan bintang 1-3.')}</section></div>
<nav class="lihat rapat" aria-label="Pilih ulasan">${Object.entries(BINTANG).map(([k, [nama]]) => `<a href="/dashboard/ulasan${k === 'rendah' ? '' : '?lihat=' + k}"${k === d.lihat ? ' aria-current="page"' : ''}>${nama} (${d.hitung[k]})</a>`).join('')}</nav>
<section class="panel atas-jarak">${baris ? `<ul class="ulasan">${baris}</ul>${d.daftar.length > 200 ? '<p class="k">Hanya 200 ulasan terbaru yang ditampilkan.</p>' : ''}` : kosong(n ? 'Tidak ada ulasan di kelompok ini.' : 'Belum ada ulasan. Tekan Perbarui data di Dasbor untuk mengambilnya.')}</section>
<p class="k">Balas ulasan lewat aplikasi Shopee. Dasbor ini hanya membaca.</p>`);
}

export function iklan(d) {
  const P = d.periode, T = d.total, G = titik(P, d.mulai), data = {}, gabung = {}, banyak = G.daftar.length > 1;
  for (const b of d.harian) {
    data[b.tgl] = b.biaya;
    const x = gabung[G.kunci(b.tgl)] ||= { biaya: 0, dilihat: 0, klik: 0, pesanan: 0, omzet: 0 };
    for (const k in x) x[k] += b[k];
  }
  const roas = (x) => (x.biaya ? koma(x.omzet / x.biaya) : '-'), per = (a, b) => (b ? rupiah(a / b) : '-');
  const baris = Object.entries(gabung).sort((a, b) => (a[0] < b[0] ? 1 : -1)).map(([t, b]) => `<tr><td class="tgl">${t.length === 7 ? namaBulan(t) : tanggal(t)}</td><td>${rupiah(b.biaya)}</td><td class="sembunyi">${angka(b.dilihat)}</td><td>${angka(b.klik)}</td><td>${b.pesanan}</td><td class="sembunyi">${rupiah(b.omzet)}</td><td>${roas(b)}</td></tr>`).join('');
  return kerangka('/dashboard/iklan', { status: `<p class="status">${d.saldo ? 'Diperbarui ' + jam(d.saldo.waktu) : P.label}</p>` }, `${pilihPeriode('/dashboard/iklan', P, d.mulai)}
${d.galatIklan ? info('Biaya iklan gagal ditarik, angkanya memakai data sebelumnya. Pesan: ' + aman(d.galatIklan)) : ''}
<section class="panel utama${banyak ? '' : ' satu'}"><div><h2>Biaya iklan ${P.label}</h2><strong>${rupiah(T.biaya)}</strong><p>Menghasilkan penjualan ${rupiah(T.omzet)}, ROAS&nbsp;${roas(T)}.${T.ppn ? ` Saat isi saldo ada PPN ${koma(d.persenPpn).replace(',0', '')}%, jadi biaya sebenarnya ${rupiah(T.biaya + T.ppn)}.` : ''}</p></div>${banyak ? grafik(G, data, 'Biaya iklan') : ''}</section>
<div class="angka">${butir('Sisa saldo iklan', d.saldo ? rupiah(d.saldo.saldo) : 'Belum ada', aman(d.galatSaldo || ''))}${butir('Dilihat', angka(T.dilihat), T.dilihat ? koma(T.klik / T.dilihat * 100) + '% diklik' : '')}${butir('Klik', angka(T.klik), per(T.biaya, T.klik) + ' per klik')}${butir('Pesanan dari iklan', angka(T.pesanan), per(T.biaya, T.pesanan) + ' per pesanan')}</div>
<section class="panel"><h2>Data per ${G.satuan}</h2>${baris ? `<div class="gulir"><table><tr><th>${G.satuan === 'bulan' ? 'Bulan' : 'Tanggal'}</th><th>Biaya</th><th class="sembunyi">Dilihat</th><th>Klik</th><th>Pesanan</th><th class="sembunyi">Penjualan</th><th>ROAS</th></tr>${baris}</table></div>` : kosong('Belum ada data iklan di periode ini.')}</section>`, GERAK);
}

const ALASAN = {
  NOT_RECEIPT: 'Paket tidak diterima', WRONG_ITEM: 'Barang salah', SELLER_SENT_WRONG_ITEM: 'Barang salah', ITEM_WRONGDAMAGED: 'Barang salah atau rusak', ITEM_DAMAGED: 'Barang rusak', PHYSICAL_DMG: 'Rusak fisik', FUNCTIONAL_DMG: 'Tidak berfungsi', BROKEN_PRODUCTS: 'Barang pecah', DAMAGED_PACKAGE: 'Kemasan rusak', DAMAGED_OTHERS: 'Barang rusak', SCRATCHED: 'Barang tergores',
  DIFFERENT_DESCRIPTION: 'Tidak sesuai deskripsi', EXPECTATION_FAILED: 'Tidak sesuai harapan', ITEM_NOT_FIT: 'Ukuran tidak cocok', SIZE_DEVIATION: 'Ukuran tidak sesuai', ITEM_MISSING: 'Barang kurang', ITEM_FAKE: 'Dianggap tidak asli', CHANGE_MIND: 'Berubah pikiran', CHANGE_OF_MIND: 'Berubah pikiran', MUTUAL_AGREE: 'Kesepakatan bersama', USED: 'Barang bekas pakai', SUSPICIOUS_PARCEL: 'Paket mencurigakan', OTHER: 'Lainnya', NO_REASON: 'Tanpa alasan', NONE: 'Tanpa alasan'
};
const alasan = (a) => ALASAN[a] || (a ? aman(a[0] + a.slice(1).toLowerCase().replace(/_/g, ' ')) : 'Alasan belum tercatat');
const PUTUSAN = { REQUESTED: 'Diajukan pembeli', PROCESSING: 'Sedang diproses', JUDGING: 'Ditinjau Shopee', SELLER_DISPUTE: 'Anda ajukan banding', ACCEPTED: 'Disetujui', REFUND_PAID: 'Dana dikembalikan', CLOSED: 'Ditutup', CANCELLED: 'Dibatalkan pembeli' };
const MUTASI = { pesanan: 'Penghasilan pesanan', retur: 'Retur', sesuai: 'Penyesuaian Shopee', afiliasi: 'Komisi afiliasi', iklan: 'Isi saldo iklan', tarik: 'Penarikan ke rekening' };

export function dana(d, { ok }) {
  const P = d.periode, T = d.total, R = d.retur.filter((n) => !n.retur.tunggu), hasil = R.reduce((a, n) => a + n.retur.hasil, 0), nama = (n) => n.barang.map((i) => aman(i.jenis.nama + (i.variasi ? ', ' + i.variasi : '') + (i.qty > 1 ? ' x' + i.qty : ''))).join('<br>');
  const pilihBarang = (x) => (x.batal || x.tunggu || !x.rsn ? '-' : `<form method="post" class="nasib"><input type="hidden" name="rsn" value="${aman(x.rsn)}"><input type="hidden" name="kembali" value="${aman(P.kueri)}"><select name="barang" aria-label="Kondisi barang"><option value="kembali"${x.barang === 'kembali' ? ' selected' : ''}>Bisa dijual lagi</option><option value="hilang"${x.barang === 'hilang' ? ' selected' : ''}>Hilang atau rusak</option></select><noscript><button>Simpan</button></noscript></form>`);
  const baris = d.retur.map((n) => { const x = n.retur; return `<tr><td>${nama(n)}<small>${x.batal ? 'Pesanan batal' : alasan(x.alasan)}. ${x.batal ? tanggal(n.tgl) : (PUTUSAN[x.status] || 'Sedang diproses') + ' ' + tanggal(n.tglRetur)}</small><small>${aman(n.sn)}</small>${x.status === 'REQUESTED' && x.batas > Date.now() ? `<small class="rugi">Tanggapi sebelum ${jam(x.batas)}</small>` : ''}<div class="hp">${pilihBarang(x) === '-' ? '' : pilihBarang(x)}</div></td><td class="sembunyi">${x.pembeli ? rupiah(x.pembeli) : '-'}</td><td${warna(x.dana)}>${x.tunggu ? 'Menunggu' : rupiah(x.dana)}</td><td class="sembunyi">${pilihBarang(x)}</td><td${warna(x.hasil)}>${x.tunggu ? '-' : rupiah(x.hasil)}</td></tr>`; }).join('');
  const mutasi = d.mutasi.slice(0, 300).map((m) => `<tr><td>${aman(m.nama || (m.sn && m.jenis !== 'tarik' ? 'Produk lain' : m.ket || MUTASI[m.jenis]))}<small>${tanggal(m.tgl)}, ${MUTASI[m.jenis]}${m.sn ? ', ' + aman(m.sn) : ''}</small></td><td${warna(m.jumlah)}>${rupiah(m.jumlah)}</td></tr>`).join('');
  const rangkum = Object.keys(MUTASI).filter((k) => d.jenis[k]).map((k) => `<tr><td>${MUTASI[k]}</td><td${warna(d.jenis[k])}>${rupiah(d.jenis[k])}</td></tr>`).join('');
  return kerangka('/dashboard/dana', { status: `<p class="status">${P.label}</p>` }, `${pilihPeriode('/dashboard/dana', P, d.mulai)}
${ok ? info('Tersimpan. Hasil retur sudah dihitung ulang.', 'beres') : ''}${d.lengkap ? '' : info('Data retur dan mutasi saldo sedang ditarik dari Shopee. Biasanya selesai dalam satu jam.')}${d.s.galatRetur ? info('Data retur gagal ditarik. Pesan: ' + aman(d.s.galatRetur)) : ''}${d.s.galatDana ? info('Mutasi saldo gagal ditarik. Pesan: ' + aman(d.s.galatDana)) : ''}${catatanModal(d.tanpaModal)}
<div class="angka">${butir('Uang masuk', rupiah(T.masuk), 'Ke saldo penjual')}${butir('Uang keluar', rupiah(-T.keluar), 'Dipotong dari saldo')}${butir('Ditarik ke rekening', rupiah(T.tarik), 'Bukan biaya')}${butir('Saldo penjual', d.terakhir ? rupiah(d.terakhir.saldo) : 'Belum ada', d.terakhir ? 'Per ' + jam(d.terakhir.waktu) : '')}</div>
<section class="panel"><h2>Retur dan batal</h2>${baris ? `<div class="gulir"><table class="retur"><tr><th>Pesanan</th><th class="sembunyi">Kembali ke pembeli</th><th>Uang untuk Anda</th><th class="sembunyi">Kondisi barang</th><th>Hasil</th></tr>${R.length ? `<tr class="jumlah"><td>Jumlah</td><td class="sembunyi"></td><td>${rupiah(R.reduce((a, n) => a + n.retur.dana, 0))}</td><td class="sembunyi"></td><td${warna(hasil)}>${rupiah(hasil)}</td></tr>` : ''}${baris}</table></div>
<p class="k">Hasil adalah uang untuk Anda, dikurangi kemasan dan modal barang yang hilang atau rusak. Ubah kondisi barang kalau tidak sesuai kenyataan.</p>` : kosong('Tidak ada retur di periode ini.')}</section>
<div class="dua"><section class="panel"><h2>Mutasi saldo</h2>${mutasi ? `<table class="polos">${mutasi}</table>${d.mutasi.length > 300 ? '<p class="k">Hanya 300 mutasi terbaru yang ditampilkan. Pilih rentang yang lebih pendek untuk melihat sisanya.</p>' : ''}` : kosong('Belum ada mutasi saldo di periode ini.')}</section>
<section class="panel"><h2>Ringkasan mutasi</h2>${rangkum ? `<table class="polos">${rangkum}</table>` : kosong('Belum ada data.')}<p class="k">Halaman ini memakai tanggal uang bergerak, sedangkan Pembukuan memakai tanggal pesanan dibuat. Jadi jumlahnya bisa berbeda. Mutasi mencakup semua produk di toko.</p>${T.lepas ? `<p class="k">Ada ${rupiah(T.lepas)} yang tidak terkait nomor pesanan dan belum masuk laba. Kalau itu biaya usaha, tulis di <a href="/dashboard/pembukuan">Pembukuan</a>.</p>` : ''}</section></div>`,
  `document.querySelectorAll('.nasib select').forEach(s=>s.onchange=()=>s.form.submit())`);
}

export function stok(d) {
  const total = d.produk.map((p) => p.variasi.reduce((a, v) => a + v.stok, 0));
  return kerangka('/dashboard/stok', { status: `<p class="status">${d.waktu ? 'Diperbarui ' + jam(d.waktu) : 'Belum ada data'}</p>` }, d.produk.length ? `<div class="angka atas-jarak">${butir('Total stok', `<strong>${angka(total.reduce((a, b) => a + b, 0))}</strong>`)}${d.produk.map((p, i) => butir(aman(p.nama), angka(total[i]), p.variasi.length + ' variasi')).join('')}</div>
<div class="dua">${d.produk.map((p) => `<section class="panel"><h2>${aman(p.nama)}</h2><table><tr><th>Variasi</th><th>Kode</th><th>Stok</th></tr>${p.variasi.map((v) => `<tr><td>${aman(v.variasi || '-')}</td><td>${aman(v.sku)}</td><td${v.stok ? '' : ' class="rugi"'}>${angka(v.stok)}</td></tr>`).join('')}</table></section>`).join('')}</div>`
    : `<section class="panel atas-jarak">${kosong('Belum ada data stok. Buka <a href="/dashboard">Dasbor</a>, lalu klik Perbarui data.')}</section>`);
}

const ARTI = [
  ['Penjualan', 'Harga barang yang dibayar pembeli, dihitung pada tanggal pesanan dibuat. Pesanan batal, retur, dan belum dibayar tidak ikut.'],
  ['Retur dan batal', 'Uang yang tetap Anda terima atau dipotong Shopee, dikurangi kemasan dan modal barang yang tidak kembali. Dicatat pada tanggal pesanannya.'],
  ['Dipotong Shopee', 'Selisih harga jual dengan uang yang benar-benar masuk ke saldo Anda, termasuk biaya admin, layanan, voucher, dan komisi.'],
  ['Modal barang', 'Jumlah barang terjual dikali modal per pcs yang berlaku pada tanggal itu.'],
  ['Iklan', 'Saldo iklan yang terpakai pada hari itu, bukan saat Anda mengisi saldo. PPN-nya ditulis terpisah.'],
  ['Laba bersih', 'Penjualan dikurangi semua biaya di atas, ditambah pemasukan lain, dikurangi pengeluaran yang Anda catat sendiri.']
];

export function pembukuan(d, { ok, galat }) {
  const T = d.total, P = d.periode, L = P.lihat, laba = labaBersih(T), kembali = `<input type="hidden" name="kembali" value="${aman(P.kueri)}">`;
  const satuan = { harian: 'hari', bulanan: 'bulan', tahunan: 'tahun' }[L], satu = L === 'harian' && P.dari === P.sampai;
  const baris = (n, v, ket = '', kelas = '') => `<tr${kelas ? ` class="${kelas}"` : ''}><td>${n}${ket ? `<small>${ket}</small>` : ''}</td><td${kelas ? warna(v) : ''}>${rupiah(v)}</td></tr>`;
  const potongan = Object.entries(RINCI).filter(([k]) => Math.round(T.rinci[k])).map(([k, n]) => `<tr class="anak"><td>${n}</td><td>${rupiah(-T.rinci[k])}</td></tr>`).join('');
  const labaRugi = baris('Penjualan', T.omzet, T.pesanan + ' pesanan') + baris('Dipotong Shopee', -T.dipotong) + potongan + baris('Diterima dari Shopee', diterima(T), '', 'total') +
    baris('Modal barang', -T.modal) + baris('Kemasan', -T.kemasan) + baris('Laba penjualan', labaJual(T), '', 'total') +
    (T.retur ? baris('Retur dan batal', hasilRetur(T), [T.returDana ? 'Uang ' + rupiah(T.returDana) : '', T.returModal ? 'barang hilang ' + rupiah(-T.returModal) : '', T.returKemas ? 'kemasan ' + rupiah(-T.returKemas) : ''].filter(Boolean).join(', ')) : '') +
    baris('Iklan terpakai', -T.iklan) + (T.ppn ? baris('PPN iklan', -T.ppn) : '') + (T.masuk ? baris('Pemasukan lain', T.masuk) : '') + (T.modalLuar ? baris('Modal barang di luar Shopee', -T.modalLuar) : '') + baris('Pengeluaran lain', -T.keluar) + baris('Laba bersih', laba, '', 'total akhir');
  const pilihan = (arah) => Object.entries(KATEGORI).filter(([, v]) => arah.includes(v[1])).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
  const catatan = d.catatan.map((c) => {
    const [nama, arah] = KATEGORI[c.kategori] || ['Pengeluaran lain', -1], ket = [tanggal(c.tgl), c.ket ? nama : '', c.jenis ? aman(c.jenis.nama) + ' x' + c.pcs : ''].filter(Boolean).join(', ');
    return `<tr><td>${aman(c.ket || nama)}<small>${ket}</small></td><td>${rupiah(arah ? arah * c.jumlah : c.jumlah)}${arah ? '' : '<small>tidak mengurangi laba</small>'}</td><td><form method="post" class="hapus"><input type="hidden" name="aksi" value="hapus"><input type="hidden" name="id" value="${c.id}">${kembali}<button title="Hapus" aria-label="Hapus ${aman(c.ket || nama)}">${ikon('hapus')}</button></form></td></tr>`;
  }).join('');
  const nama = (t) => (L === 'harian' ? tanggal(t) : L === 'bulanan' ? tanggal(t + '-01').slice(2) : t), tuju = (t) => '/dashboard/pembukuan?' + (L === 'harian' ? `lihat=harian&amp;dari=${t}&amp;sampai=${t}` : L === 'bulanan' ? 'lihat=harian&amp;bulan=' + t : `lihat=bulanan&amp;bulan1=${t}-01&amp;bulan2=${t}-12`);
  const kolom = (x) => { const lain = hasilRetur(x) + x.masuk - x.modalLuar - x.keluar; return `<td class="sembunyi">${x.pesanan}</td><td>${rupiah(x.omzet)}</td><td class="sembunyi">${rupiah(-x.dipotong)}</td><td class="sembunyi">${rupiah(-x.modal - x.kemasan)}</td><td class="sembunyi">${rupiah(-x.iklan - x.ppn)}</td><td class="sembunyi">${rupiah(lain)}</td><td${warna(labaBersih(x))}>${rupiah(labaBersih(x))}</td>`; };
  const tabel = d.baris.map(([t, x]) => `<tr${x.pesanan || labaBersih(x) || x.bahan ? '' : ' class="sepi"'}><td class="tgl"><a href="${tuju(t)}">${nama(t)}</a></td>${kolom(x)}</tr>`).join('');
  const isi = d.baris.length, untung = d.baris.filter(([, x]) => labaBersih(x) > 0).length;
  return kerangka('/dashboard/pembukuan', { status: `<p class="status">${P.label[0].toUpperCase() + P.label.slice(1)}</p>`, aksi: `<a class="tombol" href="/dashboard/pembukuan/unduh?${aman(P.kueri)}">${ikon('unduh')}Unduh laporan</a>` }, `<nav class="lihat" aria-label="Cara melihat">${Object.entries(LIHAT).map(([k, v]) => `<a href="/dashboard/pembukuan?lihat=${k}"${k === L ? ' aria-current="page"' : ''}>${v[0]}</a>`).join('')}</nav>${pilihPeriode('/dashboard/pembukuan', P, d.mulai, { lihat: L })}
${ok ? info(ok === 'hapus' ? 'Catatan dihapus.' : 'Catatan tersimpan.', 'beres') : ''}${galat ? info('Belum tersimpan. ' + aman(galat), 'salah') : ''}
${d.lengkap ? '' : info('Data lama sedang ditarik ulang dari Shopee. Angkanya akan pas setelah selesai, biasanya kurang dari satu jam.')}${catatanModal(d.tanpaModal)}${catatanIklan(d.tanpaIklan)}${catatanRetur(T.tunggu)}
<div class="angka">${butir('Laba bersih', `<strong${warna(laba)}>${rupiah(laba)}</strong>`, laba < 0 ? 'Rugi, biaya lebih besar dari penjualan' : 'Yang tersisa untuk Anda')}${butir('Penjualan', rupiah(T.omzet), T.pesanan + ' pesanan')}${butir('Laba per pesanan', T.pesanan ? rupiah(laba / T.pesanan) : '-', 'Sudah dikurangi semua biaya')}${satu ? '' : butir('Rata-rata per ' + satuan, isi ? rupiah(laba / isi) : '-', `Untung ${untung} dari ${isi} ${satuan}`)}</div>
${satu ? '' : `<section class="panel"><h2>Catatan per ${satuan}</h2><div class="gulir"><table class="buku"><tr><th>${satuan[0].toUpperCase() + satuan.slice(1)}</th><th class="sembunyi">Pesanan</th><th>Penjualan</th><th class="sembunyi">Dipotong Shopee</th><th class="sembunyi">Modal dan kemasan</th><th class="sembunyi">Iklan dan PPN</th><th class="sembunyi">Lain-lain</th><th>Laba bersih</th></tr><tr class="jumlah"><td>Jumlah</td>${kolom(T)}</tr>${tabel}</table></div><p class="k">Klik ${L === 'harian' ? 'tanggalnya' : L === 'bulanan' ? 'bulannya' : 'tahunnya'} untuk melihat rinciannya.</p></section>`}
<div class="dua"><section class="panel"><h2>Hitungan laba ${P.label}</h2><table class="polos rugi-laba">${labaRugi}</table>
${T.isiIklan ? `<p class="k">Isi saldo iklan ${rupiah(T.isiIklan)} yang diambil dari penghasilan tidak dihitung sebagai potongan, karena iklannya sudah dihitung saat terpakai.</p>` : ''}${T.bahan ? `<p class="k">Belanja bahan dan kemasan ${rupiah(T.bahan)} tidak dikurangkan lagi, karena sudah terhitung lewat modal per pcs dan kemasan per pesanan.</p>` : ''}${T.perkiraan ? `<p class="k">Potongan Shopee untuk ${T.perkiraan} pesanan masih perkiraan sampai angka aslinya keluar.</p>` : ''}<p class="k"><a href="/dashboard/pesanan?dari=${P.dari > d.mulai ? P.dari : d.mulai}&amp;sampai=${P.sampai}">Lihat daftar pesanannya</a></p></section>
<div><section class="panel"><h2>Tulis catatan</h2><form method="post" class="isian" id="catat"><input type="hidden" name="aksi" value="tambah">${kembali}
<label class="kolom">Jenis<select name="kategori" required><optgroup label="Pengeluaran">${pilihan([-1, 0])}</optgroup><optgroup label="Pemasukan">${pilihan([1])}</optgroup></select></label>
<label class="kolom">Tanggal<input type="date" name="tgl" required max="${d.kini}" value="${P.sampai}"></label>
<label class="kolom luar">Barang yang terjual<select name="barang"><option value="">Bukan barang toko</option>${PRODUK.map((p) => `<option value="${aman(p.kode)}">${aman(p.nama)}</option>`).join('')}</select></label>
<label class="kolom luar">Jumlah barang (pcs)<input name="pcs" inputmode="numeric" placeholder="1" autocomplete="off"></label>
<label class="kolom">Jumlah uang (Rp)<input name="jumlah" inputmode="numeric" required placeholder="150000" autocomplete="off"></label>
<label class="kolom">Keterangan<input name="ket" maxlength="200" placeholder="Misalnya token listrik" autocomplete="off"></label><button class="tombol penuh">Simpan</button></form>
<p class="k">Penjualan dan iklan Shopee tercatat otomatis. Tulis di sini hanya yang di luar itu.</p></section>
<section class="panel"><h2>Catatan Anda</h2>${catatan ? `<table class="polos">${catatan}</table>` : kosong('Belum ada catatan di periode ini.')}</section></div></div>
<section class="panel"><h2>Arti setiap angka</h2><dl class="arti">${ARTI.map(([x, y]) => `<div><dt>${x}</dt><dd>${y}</dd></div>`).join('')}</dl></section>`,
  `document.querySelectorAll('.hapus').forEach(f=>f.onsubmit=()=>confirm('Hapus catatan ini?'));
const f=document.getElementById('catat'),l=()=>f.querySelectorAll('.luar').forEach(e=>e.hidden=f.kategori.value!=='luar');f.kategori.onchange=l;l()`);
}

export function modal({ kemasan, mulai, ppn, produk }, tersimpan) {
  const baris = (id, nama, isi, lain) => `<div class="baris"><label for="${id}">${nama}</label><input id="${id}" value="${isi}" ${lain}></div>`, uang = 'inputmode="numeric" pattern="[0-9.]*" autocomplete="off"';
  return kerangka('/dashboard/modal', { status: `<p class="status">${mulai ? 'Berlaku sejak ' + tanggal(mulai) : 'Berlaku untuk semua pesanan'}</p>` }, `<div class="atas-jarak">${tersimpan ? info('Tersimpan.', 'beres') : ''}<div class="dua">
<section class="panel"><h2>Modal per pcs (Rp)</h2><form method="post">${produk.map((p, i) => baris('m' + i, aman(p.nama), p.modal ?? '', `name="${aman(p.kode)}" placeholder="Belum diisi" ${uang}`)).join('')}${baris('kemasan', 'Kemasan per pesanan', kemasan, `name="kemasan" ${uang}`)}${baris('ppn', 'PPN isi saldo iklan (%)', koma(ppn).replace(',0', ''), 'name="ppn" inputmode="decimal" pattern="[0-9]{1,2}([.,][0-9]+)?" required autocomplete="off"')}
<label class="centang"><input type="checkbox" name="semua" value="1">Ubah juga pesanan yang sudah lewat</label><p class="k">Kalau tidak dicentang, modal baru berlaku untuk pesanan mulai hari ini dan pembukuan lama tidak berubah. PPN selalu berlaku untuk semua tanggal. Isi 0 kalau saldo iklan Anda tidak dikenai PPN.</p><button class="tombol">Simpan</button></form></section>
<section class="panel"><h2>Simulasi harga</h2>${[['h', 'Harga yang dibayar pembeli', 65000], ['c', 'Modal barang', produk[0].modal ?? 0], ['p', 'Kemasan', kemasan], ['f', 'Potongan Shopee (%)', 26], ['t', 'Biaya tetap Shopee per pesanan', 1250]]
    .map((r) => baris('s' + r[0], r[1], r[2], 'class="sim" inputmode="decimal" autocomplete="off"')).join('')}
<div class="baris hasil"><span>Laba sebelum iklan</span><output id="laba"></output></div><div class="baris"><span>ROAS impas</span><output id="impas"></output></div><p class="k">Potongan Shopee di sini perkiraan. Laba di Dasbor memakai penghasilan asli dari Shopee.</p></section></div></div>`,
  `const v=i=>Number(document.getElementById('s'+i).value.replace(/\\./g,'').replace(',','.'))||0,rp=n=>(n<0?'-':'')+'Rp'+Math.abs(Math.round(n)).toLocaleString('id-ID');
const hit=()=>{const h=v('h'),l=h-h*v('f')/100-v('t')-v('c')-v('p'),e=document.getElementById('laba');e.textContent=rp(l);e.className=l<0?'rugi':'';document.getElementById('impas').textContent=l>0?(h/l*${1 + ppn / 100}).toFixed(1).replace('.',','):'Rugi'};
document.querySelectorAll('.sim').forEach(x=>x.oninput=hit);hit()`);
}

export const pesan = (judul, isi) => halaman(judul, `<main class="tengah"><section class="panel"><h1>${aman(judul)}</h1>${isi}</section></main>`);

function halaman(judul, isi, skrip = '') {
  const nonce = crypto.randomUUID();
  return new Response(`<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex"><meta name="theme-color" content="#000000"><title>${aman(judul)} | byCahya</title><link rel="icon" href="/aset/ikon.svg" type="image/svg+xml"><link rel="preload" href="/aset/jakarta.woff2" as="font" type="font/woff2" crossorigin><style nonce="${nonce}">${GAYA}</style></head><body>${isi}${skrip ? `<script nonce="${nonce}">${skrip}</script>` : ''}</body></html>`, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': `default-src 'none'; img-src 'self'; font-src 'self'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`
    }
  });
}
