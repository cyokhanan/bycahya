import http from 'node:http';import crypto from 'node:crypto';import assert from 'node:assert';import {spawn} from 'node:child_process';import fs from 'node:fs';
const KEY='rahasiauji',HOST='http://localhost:9100',W='http://localhost:9101';
const {publicKey,privateKey}=crypto.generateKeyPairSync('rsa',{modulusLength:2048});const lain=crypto.generateKeyPairSync('rsa',{modulusLength:2048}).privateKey;
const jwk={...publicKey.export({format:'jwk'}),kid:'k1',alg:'RS256'};
const b=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt=(o={},k=privateKey,alg='RS256')=>{const s=b({alg,kid:'k1'})+'.'+b({iss:HOST,aud:['aud1'],email:'Saya@x.com',exp:Date.now()/1000+600,...o});return s+'.'+crypto.sign('sha256',Buffer.from(s),k).toString('base64url')};
const now=Math.floor(Date.now()/1000),wib=ms=>new Date(ms+7*36e5).toISOString().slice(0,10);
const it=(sku,q,p)=>({item_name:'Holder <b>',model_sku:sku,model_name:'V',item_sku:'',model_quantity_purchased:q,model_discounted_price:p});
const O={},E={};for(let i=0;i<70;i++){O['X'+i]={order_status:i%9===8?'CANCELLED':i%3?'COMPLETED':'SHIPPED',create_time:now-Math.floor(i*.4*86400)-60,item_list:i%7===3?[it('PH-01a',1,60000),it('PH-01b',1,30000)]:[it(i%2?'PH-01a':'PH-01b',i%3+1,60000)]};E['X'+i]=O['X'+i].item_list.reduce((a,x)=>a+x.model_quantity_purchased*x.model_discounted_price,0)*.72}
for(let i=0;i<6;i++){O['Z'+i]={order_status:'COMPLETED',create_time:now-i*86400-90,item_list:[it(i%2?'':'POKE',1,99000)]};E['Z'+i]=80000}
O.M={order_status:'COMPLETED',create_time:now-86400,item_list:[it('KC-01h',2,20000),it('',1,60000)]};E.M=70000;
for(let i=0;i<20;i++){O['L'+i]={order_status:'COMPLETED',create_time:now-(50+i*5)*86400,item_list:[it('PH-01c',1,50000)]};E['L'+i]=36000}
O.A={order_status:'COMPLETED',create_time:now-2*86400,item_list:[it('PH-01d',1,60000)]};E.A=43000;
O.U={order_status:'UNPAID',create_time:now-120,item_list:[it('PH-01d',1,60000)]};O.R={order_status:'TO_RETURN',create_time:now-86400,item_list:[it('PH-01d',1,60000)]};
// R menunggu; R1 retur penuh + ongkir; R2 dana saja + kompensasi; R3 retur dibatalkan pembeli; R4 batal tapi ada potongan
const HR={R1:-8000,R2:5000,R4:-2000};E.R=43200;
for(const[k,st,h]of[['R1','COMPLETED',3],['R2','TO_RETURN',4],['R4','CANCELLED',5]]){O[k]={order_status:st,create_time:now-h*86400,item_list:[it('PH-01d',1,60000)]};E[k]=43200}
O.L3={order_status:'COMPLETED',create_time:now-6*86400,item_list:[it('PH-01d',1,60000)]};E.L3=43200;
const RT=[['R','JUDGING',60000,0,'ITEM_DAMAGED'],['R1','ACCEPTED',60000,0,'CHANGE_MIND'],['R2','ACCEPTED',60000,1,'NOT_RECEIPT'],['L3','CANCELLED',60000,0,'OTHER']].map(([k,st,d,so,a],i)=>({return_sn:'RT'+i,order_sn:k,status:st,refund_amount:d,return_solution:so,reason:a,create_time:now-86400,update_time:now-3600,due_date:now+86400,user:{username:'rahasia_pembeli'}}));
const W0=[['ESCROW_VERIFIED_ADD',43200,'R1'],['ADJUSTMENT_FOR_RR_AFTER_ESCROW_VERIFIED',-43200,'R1'],['ADJUSTMENT_MINUS',-3000,'R1'],['ADJUSTMENT_ADD',30000,'R2'],['ADJUSTMENT_MINUS',-2000,'R4'],['ESCROW_VERIFIED_ADD',43200,'L3'],['PAID_ADS_CHARGE',-27750,''],['WITHDRAWAL_CREATED',-20000,''],['WITHDRAWAL_COMPLETED',-20000,''],['ADJUSTMENT_CENTER_DEDUCT',-1500,'']].map(([y,a,k],i)=>({status:'COMPLETED',transaction_type:y,amount:a,order_sn:k,create_time:now-7200+i,current_balance:100000+i,money_flow:a<0?'MONEY_OUT':'MONEY_IN',buyer_name:'rahasia_pembeli',txn_title:''}));let ulasGagal=false,danaGagal=false,danaDari=now;
// Pembeli: 11 gagal bayar 2x; 12 COD gagal; 13 batal sendiri; 14 nama disamarkan
for(const[k,u,n,by,cod,h]of[['YB1',11,'budi.<b>','system',false,3],['YB2',11,'budi.<b>','system',false,9],['YB3',12,'siti_cod','system',true,4],['YB4',13,'pembeli_batal','buyer',false,2],['YB5',14,'a***z','system',false,20]])O[k]={order_status:'CANCELLED',create_time:now-h*86400,buyer_user_id:u,buyer_username:n,cancel_by:by,cod,item_list:[it('PH-01d',1,60000)]};
O.L3&&(O.L3.buyer_username='pembeli_baik',O.L3.buyer_user_id=15);
const IK=i=>20000+i*900+Math.round((20000+i*900)*.11),tak=k=>/CANCEL|UNPAID|RETURN/.test(O[k].order_status)||k[0]==='Z'||k in HR;
const ph=k=>'XAL'.includes(k[0]);let saldo=123456,ads='ok',calls=0,esc=0,mati=false,segar=0;
http.createServer((q,r)=>{const u=new URL(q.url,HOST),g=u.searchParams,p=u.pathname,j=(o)=>r.end(JSON.stringify(o));
 if(p==='/cdn-cgi/access/certs')return j({keys:[jwk]});calls++;
 const t=g.get('access_token')||'',s=t?g.get('shop_id'):'';
 if(g.get('sign')!==crypto.createHmac('sha256',KEY).update('2062408'+p+g.get('timestamp')+t+s).digest('hex'))return j({error:'error_sign',message:'salah'});
 if(mati)return j({error:'error_server',message:'sibuk <x>'});let R;
 if(p.endsWith('/token/get')||p.endsWith('/access_token/get')){segar++;return j({error:'',access_token:'t'+segar,refresh_token:'r'+segar,expire_in:segar===1?100:14400})}
 if(p.endsWith('get_order_list')){assert(g.get('time_to')-g.get('time_from')<=15*86400);const a=Object.keys(O).filter(k=>O[k].create_time>=+g.get('time_from')&&O[k].create_time<=+g.get('time_to')),c=+(g.get('cursor')||0);R={more:a.length>c+20,next_cursor:String(c+20),order_list:a.slice(c,c+20).map(k=>({order_sn:k}))}}
 else if(p.endsWith('get_order_detail'))R={order_list:g.get('order_sn_list').split(',').map(k=>({order_sn:k,...O[k]}))};
 else if(p.endsWith('get_escrow_detail')){esc++;const k=g.get('order_sn');if(!(k in E))return j({error:'error_x',message:'belum ada'});R={order_income:k==='A'?{escrow_amount:42000,escrow_amount_after_adjustment:40000,ads_escrow_top_up_fee_or_technical_support_fee:3000,commission_fee:5000,service_fee:4000}:{escrow_amount:E[k]}}}
 else if(p.endsWith('get_return_list')){assert(g.get('update_time_to')-g.get('update_time_from')<=15*86400);const a=RT.filter(x=>x.update_time>=+g.get('update_time_from')&&x.update_time<=+g.get('update_time_to'));R={more:g.get('page_no')==='0'&&a.length>3,return:a.slice(g.get('page_no')*3,g.get('page_no')*3+3)}}
 else if(p.endsWith('get_wallet_transaction_list')){if(danaGagal)return j({error:'error_auth',message:'tidak boleh'});if(g.get('create_time_to')-g.get('create_time_from')>=7.5*86400)return j({error:'wallet.time_invalid',message:'The param error: time period too large.'});danaDari=Math.min(danaDari,+g.get('create_time_from'));if(g.get('page_no')==='0')return j({error:'error_param',message:'page_no'});const a=W0.filter(x=>x.create_time>=+g.get('create_time_from')&&x.create_time<=+g.get('create_time_to')),c=(g.get('page_no')-1)*6;R={more:a.length>c+6,transaction_list:a.slice(c,c+6)}}
 else if(p.endsWith('get_comment')){if(ulasGagal)return j({error:'error_auth',message:'tidak boleh'});const u=(id,n,isi,o={})=>({comment_id:id,rating_star:n,comment:isi,create_time:now-id*3600,item_id:1,order_sn:'',buyer_username:'rahasia_pengulas',...o});
  const a=g.get('item_id')==='1'?(g.get('cursor')?[u(5,5,'Mantap'),u(6,1,'disembunyikan',{hidden:true})]:[u(1,1,'Jaring <b>lepas',{order_sn:'L3',media:{image_url_list:['x','y']}}),u(2,3,'',{comment_reply:{reply:'Maaf <i>Kak'}}),u(3,5,'Bagus'),u(4,4,'Oke')]):[];R={item_comment_list:a,more:g.get('item_id')==='1'&&!g.get('cursor'),next_cursor:g.get('item_id')==='1'&&!g.get('cursor')?'c2':''}}
 else if(p.endsWith('get_item_list'))R={item:[{item_id:1},{item_id:2}],has_next_page:false};
 else if(p.endsWith('get_item_base_info'))R={item_list:[{item_id:1,has_model:true,item_name:'Holder'},{item_id:2,has_model:false,item_sku:'KC-08p',item_name:'Klik',stock_info_v2:{summary_info:{total_available_stock:4}}}]};
 else if(p.endsWith('get_total_balance')){if(saldo===null)return j({error:'error_x',message:'saldo gagal'});R={data_timestamp:now,total_balance:saldo}}
 else if(p.includes('/ads/')){if(ads==='gagal')return j({error:'error_permission',message:'no'});const bl=x=>x.split('-').reverse().join('-'),sd=bl(g.get('start_date')),ed=bl(g.get('end_date'));assert((new Date(ed)-new Date(sd))/864e5<=30);if(ed<wib(Date.now()-100*864e5))return j({error:'error_param',message:'terlalu lama'});R=[...Array(100)].map((_,i)=>i).filter(i=>{const x=wib(Date.now()-i*864e5);return x>=sd&&x<=ed}).map(i=>({date:wib(Date.now()-i*864e5).split('-').reverse().join('-'),expense:20000+i*900,impression:9,clicks:4,broad_order:1,broad_gmv:48000}))}
 else R={model:[{model_sku:'',model_name:'Pokemon',stock_info_v2:{summary_info:{total_available_stock:0}}},{model_sku:'PH-01a',model_name:'Putih',stock_info_v2:{summary_info:{total_available_stock:991}}}]};
 j({error:'',response:R})}).listen(9100);
fs.rmSync('/home/claude/cf/.wrangler/uji',{recursive:true,force:true});
fs.writeFileSync('.uji.jsonc',fs.readFileSync('wrangler.jsonc','utf8').replace(/\s*"routes".*/,''));
const dev=spawn('npx',['wrangler','dev','--config','.uji.jsonc','--port','9101','--test-scheduled','--persist-to','.wrangler/uji','--var','HOST:'+HOST,'PARTNER_KEY:'+KEY,'TIM:'+HOST+'/','AUD:aud1','EMAIL:saya@x.com'],{detached:true,env:{...process.env,HTTP_PROXY:'',HTTPS_PROXY:'',http_proxy:'',https_proxy:'',WRANGLER_SEND_METRICS:'false'}});
let log='';dev.stdout.on('data',d=>log+=d);dev.stderr.on('data',d=>log+=d);
const f=(p,o={},tok=jwt())=>fetch(W+p,{redirect:'manual',...o,headers:{...(tok?{'Cf-Access-Jwt-Assertion':tok}:{}),...o.headers}}),post=(p,body)=>f(p,{method:'POST',body,headers:{Origin:W}});
const uji_buku=async()=>{
 const kini=wib(Date.now()),bln=kini.slice(0,7),th=kini.slice(0,4),rp=x=>(Math.round(x)<0?'-':'')+'Rp'+String(Math.abs(Math.round(x))).replace(/\B(?=(\d{3})+$)/g,'.');
 const harap=(b,ekstra=0)=>{let l=ekstra;for(const k in O){const o=O[k],t=wib(o.create_time*1e3);if(tak(k)||!t.startsWith(b))continue;if(k==='M'){l+=70000*.4-2000-12000;continue}l+=E[k]-5000-20000*o.item_list.reduce((a,x)=>a+x.model_quantity_purchased,0)}for(let i=0;i<100;i++)if(wib(Date.now()-i*864e5).startsWith(b))l-=IK(i);for(const k in HR){const t=wib(O[k].create_time*1e3);if(t.startsWith(b))l+=HR[k]}return l};
 const rentang=(a,z)=>{let l=0;for(const k in O){const o=O[k],t=wib(o.create_time*1e3);if(tak(k)||t<a||t>z)continue;if(k==='M'){l+=70000*.4-14000;continue}l+=E[k]-5000-20000*o.item_list.reduce((q,x)=>q+x.model_quantity_purchased,0)}for(let i=0;i<100;i++){const t=wib(Date.now()-i*864e5);if(t>=a&&t<=z)l-=IK(i)}for(const k in HR){const t=wib(O[k].create_time*1e3);if(t>=a&&t<=z)l+=HR[k]}return l};
 {const H=n=>wib(Date.now()-n*864e5),L=x=>x.match(/<strong[^>]*>(.*?)<\/strong>/)[1],G=async p=>(await f(p)).text();
 for(const[a,z]of[[H(80),H(20)],[H(3),H(3)],[H(95),H(0)]]){for(const p of['/dashboard','/dashboard/pembukuan']){const u=p+'?lihat=harian&dari='+a+'&sampai='+z;assert.equal(L(await G(u)),rp(rentang(a,z)),u)}}
 assert.equal(L(await G('/dashboard?dari='+H(20)+'&sampai='+H(80))),rp(rentang(H(80),H(20)))); // terbalik
 const m2=H(65).slice(0,7);assert.equal(L(await G('/dashboard/pembukuan?lihat=bulanan&bulan1='+m2+'&bulan2='+bln)),rp(rentang(m2+'-01',kini)));
 for(const p of['/dashboard','/dashboard/pembukuan'])assert.equal(L(await G(p+'?lihat=bulanan&p=tahun')),rp(rentang(th+'-01-01',kini)),p);
 let x=await G('/dashboard?p=tahun');assert(x.includes('aria-label="Laba bersih per bulan"'));x=await G('/dashboard?p=hari');assert(!x.includes('role="img"')&&x.includes('Rp'));
 for(const q of['p=x','dari=2026-02-30&sampai=2026-03-01','dari=%3Cscript%3E&sampai=1','bulan1=2026-13&bulan2=2026-01','dari=2099-01-01&sampai=2099-02-01'])for(const p of['','/pesanan','/iklan','/pembukuan']){const r=await f('/dashboard'+p+'?'+q),y=await r.text();assert.equal(r.status,200);assert(!/undefined|NaN|<h1>Gagal|<script>/.test(y),p+q)}
 for(const p of['pesanan','iklan']){x=await G('/dashboard/'+p+'?p=tahun');assert(!/undefined|NaN/.test(x)&&x.includes('Pilih rentang'));fs.writeFileSync('uji/'+p+'-tahun.html',x)}
 fs.writeFileSync('uji/rentang.html',(await G('/dashboard?dari='+H(80)+'&sampai='+H(20))).replace('<details','<details open'))}
 const buka=async b=>(await f('/dashboard/pembukuan?bulan='+b)).text(),laba=h=>h.match(/<strong[^>]*>(.*?)<\/strong>/)[1];
 let h=await buka(bln);assert.equal(laba(h),rp(harap(bln)));assert(!h.includes('sedang ditarik')&&!h.includes('Sebelumnya')&&h.includes('Belum ada catatan'));
 const lalu=wib(Date.now()-60*864e5).slice(0,7);assert.equal(laba(await buka(lalu)),rp(harap(lalu)));
 const isi=(o)=>post('/dashboard/pembukuan',new URLSearchParams({aksi:'tambah',kembali:'lihat=harian&bulan='+bln,...o}));
 for(const o of[{tgl:kini,kategori:'listrik',jumlah:'150.000',ket:'Token <b>'},{tgl:kini,kategori:'bahan',jumlah:'Rp 300.000',ket:'=1+1'},{tgl:kini,kategori:'luar',jumlah:'50000',ket:''}]){const r=await isi(o);assert.equal(r.status,303);assert(r.headers.get('location').endsWith('ok=tambah'))}
 for(const o of[{tgl:'2026-02-30',kategori:'lain',jumlah:'1'},{tgl:'2099-01-01',kategori:'lain',jumlah:'1'},{tgl:kini,kategori:'x',jumlah:'1'},{tgl:kini,kategori:'lain',jumlah:'-5'},{tgl:kini,kategori:'lain',jumlah:'abc'}])assert((await isi(o)).headers.get('location').includes('galat='),JSON.stringify(o));
 h=await buka(bln);assert.equal(laba(h),rp(harap(bln,-100000)));assert(h.includes('Token &lt;b&gt;')&&!h.includes('Token <b>'));fs.writeFileSync('uji/buku.html',h);
 const jml=x=>Number(x.replace(/<[^>]+>/g,'').replace('Rp','').replaceAll('.',''));
 for(const q of['lihat=harian&bulan='+bln,'lihat=bulanan&bulan1='+th+'-01&bulan2='+th+'-12','lihat=tahunan']){const y=await(await f('/dashboard/pembukuan?'+q)).text(),t=y.match(/<table class="buku">([\s\S]*?)<\/table>/)[1].split('<tr').slice(2).map(x=>[...x.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].slice(1).map(m=>jml(m[1])));assert(t.length>1);assert.equal(y.includes('Data iklan baru tersedia'),!q.startsWith('lihat=harian'));for(let k=0;k<7;k++)assert.equal(t.slice(1).reduce((a,x)=>a+x[k],0),t[0][k],q+' kolom '+k);for(const x of t)assert.equal(x[1]+x[2]+x[3]+x[4]+x[5],x[6],q);assert.equal(jml(laba(y)),t[0][6]);assert(!/undefined|NaN/.test(y));fs.writeFileSync('uji/buku-'+q.split(/[=&]/)[1]+'.html',y)}
 const csv=await(await f('/dashboard/pembukuan/unduh?bulan='+bln)).text();assert(csv.includes("\"'=1+1")&&csv.trim().endsWith(';'+Math.round(harap(bln,-100000))));
 {const r=await isi({tgl:kini,kategori:'luar',jumlah:'50000',barang:'PH-01',pcs:''});assert(r.headers.get('location').includes('galat='));await isi({tgl:kini,kategori:'luar',jumlah:'50000',barang:'PH-01',pcs:'2',ket:'COD'});h=await buka(bln);assert.equal(laba(h),rp(harap(bln,-90000)));assert(h.includes('Modal barang di luar Shopee'));assert.equal((await(await f('/dashboard')).text()).match(/<strong[^>]*>(.*?)<\/strong>/)[1],rp(rentang(wib(Date.now()-29*864e5),kini)-90000))}
 const id=h.match(/name="id" value="(\d+)"/g).map(x=>x.match(/\d+/)[0]);assert.equal(id.length,4);
 for(const i of id)await post('/dashboard/pembukuan',new URLSearchParams({aksi:'hapus',id:i,kembali:'lihat=harian&bulan='+bln}));assert.equal(laba(await buka(bln)),rp(harap(bln)));
 assert.equal((await f('/dashboard/pembukuan',{method:'POST',headers:{Origin:'https://jahat.com'}})).status,403);assert.equal((await f('/dashboard/pembukuan',{},'')).status,403);assert.equal((await f('/dashboard/pembukuan/unduh',{},'')).status,403);
 {const G=async()=>(await f('/dashboard/dana')).text();let y=await G();for(const x of['Rp116.400','-Rp77.450','Rp20.000','Rp100.009','Berubah pikiran','Paket tidak diterima','Pesanan batal','-Rp1.500 yang tidak terkait','Tanggapi'].slice(0,8))assert(y.includes(x),'dana '+x);assert(!/rahasia_pembeli|undefined|NaN|gagal/.test(y));assert.equal((y.match(/>Menunggu</g)||[]).length,1);assert(y.includes('<td>Rp25.000</td>')&&y.includes('-Rp5.000'));fs.writeFileSync('uji/dana.html',y);const e=laba(await buka(bln)),J=x=>Number(x.replace('Rp','').replaceAll('.',''));const q=await post('/dashboard/dana',new URLSearchParams({rsn:'RT1',barang:'hilang',kembali:'p=h30'}));assert.equal(q.status,303);if(wib(O.R1.create_time*1e3).startsWith(bln))assert.equal(J(laba(await buka(bln)))-J(e),-20000);await post('/dashboard/dana',new URLSearchParams({rsn:'RT1',barang:'kembali',kembali:'p=h30'}));assert.equal(laba(await buka(bln)),e);assert.equal((await f('/dashboard/dana',{},'')).status,403);assert((await(await f('/dashboard/pembukuan')).text()).includes('1 retur masih diproses'))}
 // modal naik: hanya pesanan mulai hari ini yang berubah
 const m=(o)=>post('/dashboard/modal',new URLSearchParams({'KC-':'6000',kemasan:'5000',ppn:'11',...o}));
 const n=Object.keys(O).filter(k=>!tak(k)&&wib(O[k].create_time*1e3)===kini).reduce((a,k)=>a+O[k].item_list.reduce((q,x)=>q+(x.model_sku.startsWith('PH')?x.model_quantity_purchased:0),0),0);
 await m({'PH-01':'30000'});assert.equal(laba(await buka(bln)),rp(harap(bln)-10000*n));assert.equal(laba(await buka(lalu)),rp(harap(lalu)));
 await m({'PH-01':'30000',semua:'1'});assert.notEqual(laba(await buka(lalu)),rp(harap(lalu)));await m({'PH-01':'20000',semua:'1'});assert.equal(laba(await buka(bln)),rp(harap(bln)));
};
const semua=async()=>{let n=0,r;do{const c=calls;r=await(await post('/dashboard/perbarui')).json();assert(calls-c<=31,'panggilan '+(calls-c));if(r.galat)return r;n++}while(!r.selesai&&n<40);return{...r,n}};
try{
 for(let i=0;;i++){try{await fetch(W);break}catch{if(i>80)throw Error('dev tidak jalan '+log);await new Promise(r=>setTimeout(r,500))}}
 let r=await fetch(W);{const h=await r.text();assert(h.includes('href="/dashboard"')&&!h.includes('Hanya akun pemilik'));for(const m of h.matchAll(/(?:src|href|srcset)="(\/aset[^"]+)"/g))assert.equal((await fetch(W+m[1])).status,200,m[1]);assert(r.headers.get('content-security-policy').includes("default-src 'none'"));for(const p of['/portofolio','/portofolio/','/portofolio/index.html']){const q=await fetch(W+p,{redirect:'manual'});assert.equal(q.status,301,p);assert.equal(q.headers.get('location'),'/')}assert.notEqual((await fetch(W+'/portofolio/assets/profile.jpeg')).headers.get('content-type'),'image/jpeg')}
 // akses ditolak
 const H=await(async()=>jwt())();
 for(const[n,t]of Object.entries({tanpa:'',kunciLain:jwt({},lain),kedaluwarsa:jwt({exp:1}),email:jwt({email:'lain@x.com'}),aud:jwt({aud:['z']}),iss:jwt({iss:'https://jahat'}),none:jwt({},privateKey,'none'),rusak:'a.b.c'}))for(const p of['/dashboard','/dashboard/','/dashboard/modal','/dashboard/hubungkan'])assert.equal((await f(p,{},t)).status,403,n+p);
 assert.equal((await f('/dashboard/perbarui',{method:'POST'},'')).status,403);assert.equal((await f('/dashboard/perbarui',{method:'POST',headers:{Origin:'https://jahat.com'}})).status,403);
 // kosong
 r=await f('/dashboard');let h=await r.text();assert(h.includes('Toko belum terhubung')&&r.headers.get('cache-control')==='no-store');
 // hubungkan
 r=await f('/dashboard/hubungkan');h=await r.text();assert(h.includes('auth_partner')&&h.includes(encodeURIComponent(W+'/dashboard/terhubung')));
 assert((await(await f('/dashboard/terhubung?code=a&shop_id=9')).text()).includes('tidak berlaku'));
 const ck={headers:{Cookie:'hubung=1'}};assert.equal((await f('/dashboard/terhubung?code=a&shop_id=9',ck)).status,303);
 assert((await(await f('/dashboard/terhubung?code=a&shop_id=8',ck)).text()).includes('toko lain'));
 // tarik (token pertama hampir habis -> diperbarui)
 r=await semua();assert(r.selesai,JSON.stringify(r)+log);assert(danaDari<=now-179*86400,'riwayat dana tidak lengkap');console.log('putaran',r.n,'token',segar);assert.equal(segar,2);
 h=await(await f('/dashboard')).text();assert(h.includes('Modal belum diisi untuk: Fidget toy clicker')&&!h.includes('POKE')&&!h.includes('Pokemon')&&!h.includes('Holder <b>'));
 // modal
 h=await(await f('/dashboard/modal')).text();assert(h.includes('name="PH-01"')&&h.includes('value="20000"')&&h.includes('value="5000"'));
 assert.equal((await post('/dashboard/modal',new URLSearchParams([['PH-01','20.000'],['KC-','6000'],['kemasan','5000'],['ppn','11']]))).status,303);assert((await(await post('/dashboard/modal',new URLSearchParams([['PH-01','abc'],['kemasan','1']]))).text()).includes('Belum tersimpan'));
 h=await(await f('/dashboard/modal?ok=1')).text();assert(h.includes('value="6000"')&&h.includes('Tersimpan'));fs.writeFileSync('uji/modal.html',h);
 for(const[a,b]of[['/dasbor','/dashboard'],['/dasbor/modal?x=1','/dashboard/modal?x=1']]){const r=await f(a,{},'');assert.equal(r.status,303);assert.equal(r.headers.get('location'),b)}
 // angka dibanding hitungan mandiri
 for(const d of[1,7,30]){const aw=wib(Date.now()-(d-1)*864e5);let l=0,om=0,n=0;if(d>1){n=1;om=40000;l=70000*.4-5000*.4-12000}for(const k in O){if(!ph(k))continue;const o=O[k];if(tak(k)||wib(o.create_time*1e3)<aw)continue;n++;om+=o.item_list.reduce((a,x)=>a+x.model_quantity_purchased*x.model_discounted_price,0);l+=E[k]-5000-20000*o.item_list.reduce((a,x)=>a+x.model_quantity_purchased,0)}
  for(const k in HR)if(wib(O[k].create_time*1e3)>=aw)l+=HR[k];let ik=0;for(let i=0;i<d;i++)ik+=IK(i);const rp=x=>(Math.round(x)<0?'-':'')+'Rp'+String(Math.abs(Math.round(x))).replace(/\B(?=(\d{3})+$)/g,'.');
  h=await(await f('/dashboard?p='+({1:'hari',7:'h7',30:'h30'})[d])).text();assert(h.includes(rp(l-ik)+'</strong>'),d+' '+rp(l-ik)+h.match(/<strong.*?<\/strong>/));assert(h.includes('<b>'+rp(om)+'</b>')&&h.includes('<b>'+n+'</b>'))}
 fs.writeFileSync('uji/dasbor.html',h);
 await uji_buku();
 {const G=async(q='')=>(await f('/dashboard/pembeli'+q)).text(),K=(uid,isi,lihat='cek')=>post('/dashboard/pembeli',new URLSearchParams({uid,isi,lihat})),jm=y=>[...y.matchAll(/(?:dicek|Diblokir|Dilewati) \((\d+)\)/g)].map(m=>+m[1]).join();
 let y=await G();assert.equal(jm(y),'3,0,0');assert(y.includes('budi.&lt;b&gt;')&&y.includes('shopee.co.id/budi.%3Cb%3E')&&y.includes('2 kali gagal bayar')&&y.includes('1 kali dibatalkan sistem karena hal lain')&&y.includes('Nama disamarkan'));assert(!/pembeli_batal|pembeli_baik|budi\.<b>|undefined/.test(y));fs.writeFileSync('uji/pembeli.html',y);
 assert.equal((await K('11','blokir')).status,303);await K('12','lewati');await K('999','blokir');assert.equal(jm(await G()),'1,1,1');assert((await G('?lihat=blokir')).includes('budi.'));
 O.YB6={...O.YB3,create_time:now-60};await semua();assert.equal(jm(await G()),'2,1,0');await K('11','cek','blokir');assert.equal(jm(await G()),'3,0,0');assert.equal((await f('/dashboard/pembeli',{},'')).status,403);assert.equal((await f('/dashboard/pembeli',{method:'POST',body:new URLSearchParams({uid:'11',isi:'blokir'}),headers:{Origin:'https://jahat.com'}})).status,403)}
 {const G=async(q='')=>(await f('/dashboard/ulasan'+q)).text();let y=await G();for(const x of['<b>3,6</b>','5 ulasan','Jaring &lt;b&gt;lepas','Maaf &lt;i&gt;Kak','Tanpa komentar','2 foto atau video','Bintang 1-3 (2)','Bintang 4-5 (3)','Semua (5)','Holder HP jaring tenis, V'])assert(y.includes(x),'ulasan '+x);assert(!/rahasia_pengulas|disembunyikan|undefined|NaN|<b>lepas/.test(y));assert((await G('?lihat=tinggi')).includes('Mantap'));assert((await(await f('/dashboard')).text()).includes('1 ulasan bintang 1-3 belum dibalas'));fs.writeFileSync('uji/ulasan.html',y);assert.equal((await f('/dashboard/ulasan',{},'')).status,403);ulasGagal=true;assert((await semua()).selesai);y=await G();assert(y.includes('Ulasan gagal ditarik')&&y.includes('lepas'));ulasGagal=false;await semua();assert(!(await G()).includes('gagal ditarik'))}
 // tarikan kedua hemat, status berubah ditarik ulang
 esc=0;O.X0.order_status='COMPLETED';r=await semua();assert(r.selesai);assert.equal(esc,1);
 {const L=x=>Number(x.match(/<strong[^>]*>(.*?)<\/strong>/)[1].replace('Rp','').replaceAll('.','')),a=L(await(await f('/dashboard?p=hari')).text());O.N={order_status:'READY_TO_SHIP',create_time:now-30,item_list:[it('PH-01a',1,100000)]};await semua();const y=await(await f('/dashboard?p=hari')).text(),n=L(y)-a;assert(n>44000&&n<50000,'perkiraan '+n);assert(y.includes('1 pesanan masih perkiraan')&&y.includes('1 belum dibayar'))}
 // iklan gagal, data lama tetap
 ads='gagal';await semua();h=await(await f('/dashboard')).text();assert(h.includes('Biaya iklan gagal')&&h.includes('Rp991.500'));ads='ok';
 // shopee mati, lalu pulih
 mati=true;r=await semua();assert(r.galat);h=await(await f('/dashboard')).text();assert(h.includes('Penarikan terakhir gagal')&&h.includes('sibuk &lt;x&gt;'));mati=false;r=await semua();assert(r.selesai);assert(!(await(await f('/dashboard')).text()).includes('gagal'));
 danaGagal=true;r=await semua();assert(r.selesai);h=await(await f('/dashboard/dana')).text();assert(h.includes('Mutasi saldo gagal')&&h.includes('Rp116.400'));danaGagal=false;await semua();assert(!(await(await f('/dashboard/dana')).text()).includes('gagal'));
 // bersamaan
 const dua=await Promise.all([post('/dashboard/perbarui'),post('/dashboard/perbarui')].map(async x=>(await x).json()));assert(dua.some(x=>x.tunggu)||dua.every(x=>x.selesai!==undefined));await semua();
 // jadwal: data baru -> tidak memanggil shopee
 saldo=77000;let c=calls;await fetch(W+'/__scheduled?cron=*');assert.equal(calls,c+2);h=await(await f('/dashboard')).text();assert(h.includes('Rp77.000')&&h.includes('Cukup sekitar 3 hari')&&/Iklan terpakai hari ini<\/small><b>Rp20\.000/.test(h));fs.writeFileSync('uji/dasbor.html',h);
 for(const[p,k]of[['pesanan',['Dikirim','Dibatalkan','<small>Selesai</small>']],['iklan',['Rp77.000','Data per hari']],['stok',['KC-08p','991','PH-01a']]]){h=await(await f('/dashboard/'+p)).text();for(const x of k)assert(h.includes(x),p+' '+x);assert(!h.includes('Pokemon')&&!h.includes('POKE')&&!h.includes('undefined')&&!h.includes('NaN'));fs.writeFileSync('uji/'+p+'.html',h);assert.equal((await f('/dashboard/'+p,{},'')).status,403)}
 {const kini=wib(Date.now()).slice(0,7),mb=Object.keys(O).filter(k=>k[0]!=='Z'&&wib(O[k].create_time*1e3).startsWith(kini)),bt=mb.filter(k=>O[k].order_status==='CANCELLED').length;h=await(await f('/dashboard/pesanan?status=batal')).text();assert(h.includes('<strong>'+mb.length+'</strong>')&&h.includes('<small>Batal</small><b>'+bt+'</b>')&&(h.match(/class="st batal"/g)||[]).length===bt&&!h.includes('class="st selesai"'))}
 saldo=null;await fetch(W+'/__scheduled?cron=*');h=await(await f('/dashboard')).text();assert(h.includes('Rp77.000')&&h.includes('pembaruan gagal'));saldo=77000;
 const t0=Date.now();for(let i=0;i<10;i++)await(await f('/dashboard')).text();console.log('buka dasbor lokal',(Date.now()-t0)/10,'ms');
 console.log('LULUS');
}catch(e){console.log('GAGAL',e.message,log.slice(-1500))}finally{process.kill(-dev.pid);process.exit()}
