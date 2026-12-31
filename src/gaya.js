// Gaya dan ikon dashboard. Ikon dari Lucide (lisensi ISC).
export const GAYA = `@font-face{font-family:Jakarta;src:url(/aset/jakarta.woff2) format("woff2");font-weight:200 800;font-display:swap}
:root{--tinta:#000;--redup:#595959;--garis:#dedede;--latar:#f4f4f4;--rugi:#b3261e;--untung:#0a6b3b;--tepi:clamp(16px,3vw,40px)}
*{box-sizing:border-box;margin:0}[hidden]{display:none!important}
body{background:var(--latar);color:var(--tinta);font:400 15px/1.55 Jakarta,system-ui,sans-serif;-webkit-text-size-adjust:100%}
a{color:inherit;text-underline-offset:.2em}h1,strong{letter-spacing:-.02em}body{word-spacing:.04em}
:focus-visible{outline:3px solid #000;outline-offset:2px}
.ikon{flex:none;width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}
.lewati{position:absolute;left:-999px;z-index:9;background:#000;color:#fff;padding:12px 16px}.lewati:focus{left:0;top:0}
/* Kerangka: menu samping di layar lebar, menu bawah di HP */
.samping{position:fixed;inset:0 auto 0 0;width:224px;display:flex;flex-direction:column;background:#000;color:#fff;padding:26px 14px 18px}
.merek{font-size:19px;font-weight:700;text-decoration:none;padding:0 12px 24px}
.menu{display:grid;gap:2px}.menu a,.akun a{display:flex;align-items:center;gap:12px;min-height:44px;padding:0 12px;color:#bdbdbd;text-decoration:none;font-weight:500}
.menu a:hover,.akun a:hover{color:#fff}.menu [aria-current]{background:#fff;color:#000;font-weight:600}
.akun{margin-top:auto;display:grid;font-size:14px}.samping :focus-visible{outline-color:#fff}
.isi{margin-left:224px;padding:28px var(--tepi) 56px;max-width:1360px}
.kepala{display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:46px}h1{font-size:26px;line-height:1.25;font-weight:600}
.status{color:var(--redup);font-size:14px;margin-top:2px}
.tombol{display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:44px;padding:0 18px;border:1px solid #000;background:#000;color:#fff;font:inherit;font-size:14px;font-weight:600;text-decoration:none;cursor:pointer}.tombol:hover{background:#333}.tombol:disabled{background:#666;border-color:#666;cursor:wait}.tombol:disabled .ikon{animation:putar 1s linear infinite}
@keyframes putar{to{transform:rotate(1turn)}}
/* Periode */
.periode{display:flex;flex-wrap:wrap;gap:8px;margin:20px 0 16px}.pilih{display:flex;background:#fff;border:1px solid var(--garis)}
.pilih a{display:flex;align-items:center;min-height:42px;padding:0 15px;text-decoration:none;font-size:14px;font-weight:500;color:var(--redup)}.pilih a:hover{color:#000}.pilih .aktif{background:#000;color:#fff}
details{max-width:100%}details[open]{flex:1 1 100%}summary{display:inline-flex;align-items:center;gap:10px;min-height:44px;padding:0 15px;background:#fff;border:1px solid var(--garis);font-size:14px;font-weight:500;color:var(--redup);cursor:pointer;list-style:none}summary::-webkit-details-marker{display:none}
summary::after{content:"";width:7px;height:7px;margin-top:-4px;border:solid;border-width:0 1.75px 1.75px 0;transform:rotate(45deg)}details[open]>summary::after{margin-top:4px;transform:rotate(225deg)}details.aktif>summary{background:#000;border-color:#000;color:#fff}
.rentang{display:grid;grid-template-columns:1fr 1fr;background:#fff;border:1px solid var(--garis);margin-top:8px;max-width:860px}.rentang form{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:20px}.rentang form+form{border-left:1px solid var(--garis)}.rentang b,.rentang .tombol{grid-column:1/-1}
label{font-size:14px;font-weight:500}.kolom{display:grid;gap:6px}
input,select{width:100%;min-width:0;min-height:44px;padding:0 10px;border:1px solid #8c8c8c;border-radius:0;background:#fff;color:#000;font:inherit;font-size:15px}input::placeholder{color:#737373}
/* Panel */
.panel{background:#fff;border:1px solid var(--garis);padding:22px 24px;margin-bottom:16px}.panel>:last-child{margin-bottom:0}
h2{font-size:16px;line-height:1.4;font-weight:600;margin-bottom:14px}.k{color:var(--redup);font-size:14px;margin-top:12px}small{font-size:13px;color:var(--redup)}
.utama{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:20px 40px}.utama.satu{grid-template-columns:1fr}
.utama strong{display:block;font-size:clamp(32px,3.6vw,46px);line-height:1.15;font-weight:600;letter-spacing:-.03em;margin:4px 0 12px}.utama p{max-width:32em}
.rugi{color:var(--rugi)}.untung{color:var(--untung)}
.angka{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);background:#fff;border:1px solid var(--garis);margin-bottom:16px}.angka>div{padding:18px 24px}.angka>div+div{border-left:1px solid var(--garis)}
.angka small{display:block}.angka b{display:block;font-size:22px;line-height:1.35;font-weight:600;letter-spacing:-.02em;margin:2px 0}
.dua{display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:start}.dua>*{min-width:0}.dua.sama{align-items:stretch}
.pesan-info{background:#fff4d1;border-left:4px solid #d39a00;padding:12px 16px;margin-bottom:12px;font-size:14px;overflow-wrap:anywhere}.pesan-info a{font-weight:600}.pesan-info.beres{background:#e3f4ea;border-color:var(--untung)}.pesan-info.salah{background:#fdeceb;border-color:var(--rugi)}
/* Grafik */
.grafik{display:grid;gap:6px}.baca{display:flex;justify-content:space-between;gap:12px;font-size:13px;color:var(--redup)}.baca output{color:#000;font-weight:600}
.batang{display:block;width:100%;height:190px}.batang rect{shape-rendering:crispEdges}.sentuh{fill:transparent}.batang g:hover .sentuh,.batang .pilihan .sentuh{fill:#eee}.plus{fill:#000}.minus{fill:var(--rugi)}.batang line{stroke:#8c8c8c;vector-effect:non-scaling-stroke}
.skala{display:flex;justify-content:space-between;font-size:12px;color:var(--redup)}
/* Tabel */
.gulir{overflow-x:auto;margin-inline:-24px;padding-inline:24px}table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
th{font-size:13px;font-weight:500;color:var(--redup);text-align:left;vertical-align:bottom;padding:0 0 10px}td{padding:12px 0;border-top:1px solid var(--garis);vertical-align:top}
td:not(:first-child),th:not(:first-child){text-align:right;white-space:nowrap;padding-left:20px}td.kiri,th.kiri{text-align:left!important}.polos tr:first-child td{border-top:0;padding-top:0}
th:not(:first-child){white-space:normal}.tgl{white-space:nowrap}
.total td{font-weight:600;border-top:1px solid #000}td b{font-weight:600}td small{display:block}
.bagian{width:26%}.bagian svg{display:block;width:100%;height:10px;margin-top:7px;background:#efefef}
.st{display:inline-block;padding:2px 9px;font-size:13px;font-weight:500;background:#efefef;color:#000}.st.selesai{background:#e3f4ea;color:#075430}.st.berjalan{background:#fff4d1;color:#6a4500}.st.batal{background:#fdeceb;color:#8f1d16}
.saring a{padding:18px 24px;text-decoration:none}.saring a+a{border-left:1px solid var(--garis)}.saring a:hover{background:#fafafa}.saring [aria-current]{box-shadow:inset 0 -3px #000}
.angka strong{font:inherit;letter-spacing:inherit}.atas-jarak{margin-top:20px}.hp .st{margin-top:6px}
.lihat{display:flex;gap:24px;border-bottom:1px solid var(--garis);margin-top:14px}.lihat a{padding:10px 0;color:var(--redup);text-decoration:none;font-weight:600;font-size:16px;border-bottom:3px solid transparent;margin-bottom:-1px}.lihat a:hover{color:#000}.lihat [aria-current]{color:#000;border-color:#000}.lihat+:not(.periode){margin-top:16px}
.buku td{padding:10px 0}.jumlah td{font-weight:600;border-top-color:#000;border-bottom:1px solid #000}.jumlah+tr td{border-top:0}.sepi td{color:#8a8a8a}
.anak td{border-top:0;padding:2px 0;font-size:13px;color:var(--redup)}.anak td:first-child{padding-left:16px}.anak+:not(.anak) td{padding-top:12px}.akhir td{font-size:18px}
.arti{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px 32px}dt{font-weight:600}dd{color:var(--redup);font-size:14px}
.nasib select{width:auto;min-height:36px;font-size:14px}.retur .hp{margin-top:8px}.st.retur{background:#e8e8e8}
.deret{display:flex;flex-wrap:wrap;gap:8px}.garis{background:#fff;color:#000}.garis:hover{background:#f0f0f0}.langkah{padding-left:20px;display:grid;gap:6px}
.orang{list-style:none;padding:0}.orang li{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px 24px;padding:16px 0;border-top:1px solid var(--garis)}.orang li:first-child{border-top:0;padding-top:0}.orang small{display:block}.orang b{overflow-wrap:anywhere}.orang .deret .tombol{margin:0;padding:0 14px}
.bintang{letter-spacing:1px;white-space:nowrap}.bintang i{font-style:normal;color:#c4c4c4}.redup{color:var(--redup)}.rapat{margin-top:4px}
.ulasan{list-style:none;padding:0}.ulasan li{padding:16px 0;border-top:1px solid var(--garis)}.ulasan li:first-child{border-top:0;padding-top:0}.ulasan li>p{margin:6px 0 4px;max-width:70ch;overflow-wrap:anywhere}.kepala-ulasan{display:flex;align-items:center;gap:12px}blockquote{margin:10px 0 0;padding-left:14px;border-left:3px solid var(--garis);font-size:14px;max-width:70ch;overflow-wrap:anywhere}
.kosong{padding:28px 0;color:var(--redup);text-align:center}
.isian{display:grid;grid-template-columns:1fr 1fr;gap:16px}.isian .penuh{grid-column:1/-1}.baris{display:grid;grid-template-columns:1fr 150px;gap:6px 20px;align-items:center;padding:10px 0;border-top:1px solid var(--garis)}.baris:first-of-type{border-top:0;padding-top:0}.baris input{text-align:right}.baris output{text-align:right;font-weight:600}.baris.hasil{border-top-color:#000;font-weight:600}.baris.hasil output{font-size:20px}
.centang{display:flex;gap:10px;align-items:center;margin:16px 0 0;min-height:32px}.centang input{width:20px;height:20px;min-height:0;accent-color:#000}form .tombol{justify-self:start}.panel form>.tombol{margin-top:16px}.isian>.tombol{margin-top:0!important}
.hapus button{display:grid;place-items:center;width:40px;height:40px;margin:-8px -10px -8px auto;border:0;background:none;color:var(--redup);cursor:pointer}.hapus button:hover{color:var(--rugi)}
.tengah{max-width:560px;margin:12vh auto 0;padding:0 20px}.tengah p{margin:12px 0}
.kaki{display:none}
@media(max-width:1080px){.dua,.utama{grid-template-columns:minmax(0,1fr)}.dua{gap:0}}
@media(max-width:860px){
 body{padding-bottom:calc(66px + env(safe-area-inset-bottom))}.samping{inset:auto 0 0;width:auto;z-index:5;padding:0 0 env(safe-area-inset-bottom);display:block}.merek,.akun{display:none}
 .menu{grid-template-columns:repeat(6,1fr);gap:0}.menu a[href$=modal],.menu a[href$=pembeli],.menu a[href$=ulasan]{display:none}.menu a{flex-direction:column;justify-content:center;gap:4px;min-height:62px;padding:0;font-size:11px;line-height:1.2}.menu [aria-current]{background:none;color:#fff;box-shadow:inset 0 3px #fff}
 .isi{margin-left:0;padding:16px 16px 24px}h1{font-size:22px}.panel{padding:18px 16px}.gulir{margin-inline:-16px;padding-inline:16px}
 .periode{margin:16px 0 12px}.pilih{flex:1 1 100%}.pilih a{flex:1 1 auto;justify-content:center;padding:0 6px;font-size:13px}.rentang{grid-template-columns:minmax(0,1fr)}.rentang form{padding:16px}.rentang form+form{border-left:0;border-top:1px solid var(--garis)}
 .angka{grid-auto-flow:row;grid-template-columns:1fr 1fr}.angka>div{padding:14px 16px}.angka>div+div{border-left:0}.angka>div:nth-child(even){border-left:1px solid var(--garis)}.angka>div:nth-child(n+3){border-top:1px solid var(--garis)}.angka>div:last-child:nth-child(odd){grid-column:1/-1}.angka b{font-size:19px}.saring a{padding:12px 16px}.saring a+a{border-left:0}.saring a:nth-child(even){border-left:1px solid var(--garis)}.saring a:nth-child(n+3){border-top:1px solid var(--garis)}
 .batang{height:150px}.sembunyi{display:none}th:last-child{max-width:92px}td:not(:first-child),th:not(:first-child){padding-left:14px}.kaki{display:flex;flex-wrap:wrap;gap:0 24px;font-size:14px;padding:8px 0}.kaki a{padding:8px 0}
}
@media(min-width:861px){.hp{display:none!important}}
@media(max-width:480px){.isian{grid-template-columns:minmax(0,1fr)}.baris{grid-template-columns:1fr 120px}.kepala .tombol{padding:0 14px}}
@media(prefers-reduced-motion:reduce){*{animation:none!important}}`;

const GAMBAR = {
  ulasan: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /> <path d="M8 8h8" /> <path d="M8 12h5" />',
  pembeli: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /> <circle cx="9" cy="7" r="4" /> <path d="m17 8 5 5" /> <path d="m22 8-5 5" />',
  dana: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" /> <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />',
  dasbor: '<rect width="7" height="9" x="3" y="3" rx="1" /> <rect width="7" height="5" x="14" y="3" rx="1" /> <rect width="7" height="9" x="14" y="12" rx="1" /> <rect width="7" height="5" x="3" y="16" rx="1" />',
  pesanan: '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z" /> <path d="M12 22V12" /> <polyline points="3.29 7 12 12 20.71 7" /> <path d="m7.5 4.27 9 5.15" />',
  iklan: '<path d="M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" /> <path d="M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14" /> <path d="M8 6v8" />',
  stok: '<path d="M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3z" /> <path d="m7 16.5-4.74-2.85" /> <path d="m7 16.5 5-3" /> <path d="M7 16.5v5.17" /> <path d="M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5z" /> <path d="m17 16.5-5-3" /> <path d="m17 16.5 4.74-2.85" /> <path d="M17 16.5v5.17" /> <path d="M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0z" /> <path d="M12 8 7.26 5.15" /> <path d="m12 8 4.74-2.85" /> <path d="M12 13.5V8" />',
  buku: '<path d="M2 6h4" /> <path d="M2 10h4" /> <path d="M2 14h4" /> <path d="M2 18h4" /> <rect width="16" height="20" x="4" y="2" rx="2" /> <path d="M9.5 8h5" /> <path d="M9.5 12H16" /> <path d="M9.5 16H14" />',
  modal: '<rect width="16" height="20" x="4" y="2" rx="2" /> <line x1="8" x2="16" y1="6" y2="6" /> <line x1="16" x2="16" y1="14" y2="18" /> <path d="M16 10h.01" /> <path d="M12 10h.01" /> <path d="M8 10h.01" /> <path d="M12 14h.01" /> <path d="M8 14h.01" /> <path d="M12 18h.01" /> <path d="M8 18h.01" />',
  baru: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" /> <path d="M21 3v5h-5" /> <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" /> <path d="M8 16H3v5" />',
  unduh: '<path d="M12 15V3" /> <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /> <path d="m7 10 5 5 5-5" />',
  tautan: '<path d="m11 6 1.5-1.5a5 5 0 0 1 8.415 3.51A5 5 0 0 1 19.5 11.5L18 13" /> <path d="m13 18-1.5 1.5a5 5 0 0 1-8.415-3.51A5 5 0 0 1 4.5 12.5L6 11" /> <path d="m9 15 6-6" />',
  keluar: '<path d="m16 17 5-5-5-5" /> <path d="M21 12H9" /> <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />',
  hapus: '<path d="M10 11v6" /> <path d="M14 11v6" /> <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /> <path d="M3 6h18" /> <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />'
};
export const ikon = (n) => `<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true">${GAMBAR[n]}</svg>`;
