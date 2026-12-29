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
const ph=k=>k.startsWith('X');let ads='ok',calls=0,esc=0,mati=false,segar=0;
http.createServer((q,r)=>{const u=new URL(q.url,HOST),g=u.searchParams,p=u.pathname,j=(o)=>r.end(JSON.stringify(o));
 if(p==='/cdn-cgi/access/certs')return j({keys:[jwk]});calls++;
 const t=g.get('access_token')||'',s=t?g.get('shop_id'):'';
 if(g.get('sign')!==crypto.createHmac('sha256',KEY).update('2062408'+p+g.get('timestamp')+t+s).digest('hex'))return j({error:'error_sign',message:'salah'});
 if(mati)return j({error:'error_server',message:'sibuk <x>'});let R;
 if(p.endsWith('/token/get')||p.endsWith('/access_token/get')){segar++;return j({error:'',access_token:'t'+segar,refresh_token:'r'+segar,expire_in:segar===1?100:14400})}
 if(p.endsWith('get_order_list')){assert(g.get('time_to')-g.get('time_from')<=15*86400);const a=Object.keys(O).filter(k=>O[k].create_time>=+g.get('time_from')&&O[k].create_time<=+g.get('time_to')),c=+(g.get('cursor')||0);R={more:a.length>c+20,next_cursor:String(c+20),order_list:a.slice(c,c+20).map(k=>({order_sn:k}))}}
 else if(p.endsWith('get_order_detail'))R={order_list:g.get('order_sn_list').split(',').map(k=>({order_sn:k,...O[k]}))};
 else if(p.endsWith('get_escrow_detail')){esc++;R={order_income:{escrow_amount:E[g.get('order_sn')]}}}
 else if(p.endsWith('get_item_list'))R={item:[{item_id:1},{item_id:2}],has_next_page:false};
 else if(p.endsWith('get_item_base_info'))R={item_list:[{item_id:1,has_model:true,item_name:'Holder'},{item_id:2,has_model:false,item_sku:'KC-08p',item_name:'Klik',stock_info_v2:{summary_info:{total_available_stock:4}}}]};
 else if(p.includes('/ads/')){if(ads==='gagal')return j({error:'error_permission',message:'no'});R=[...Array(30)].map((_,i)=>({date:wib(Date.now()-i*864e5).split('-').reverse().join('-'),expense:20000+i*900,impression:9,clicks:4,broad_order:1,broad_gmv:48000}))}
 else R={model:[{model_sku:'',model_name:'Pokemon',stock_info_v2:{summary_info:{total_available_stock:0}}},{model_sku:'PH-01a',model_name:'Putih',stock_info_v2:{summary_info:{total_available_stock:991}}}]};
 j({error:'',response:R})}).listen(9100);
fs.rmSync('/home/claude/cf/.wrangler/uji',{recursive:true,force:true});
fs.writeFileSync('.uji.jsonc',fs.readFileSync('wrangler.jsonc','utf8').replace(/\s*"routes".*/,''));
const dev=spawn('npx',['wrangler','dev','--config','.uji.jsonc','--port','9101','--test-scheduled','--persist-to','.wrangler/uji','--var','HOST:'+HOST,'PARTNER_KEY:'+KEY,'TIM:'+HOST+'/','AUD:aud1','EMAIL:saya@x.com'],{detached:true,env:{...process.env,HTTP_PROXY:'',HTTPS_PROXY:'',http_proxy:'',https_proxy:'',WRANGLER_SEND_METRICS:'false'}});
let log='';dev.stdout.on('data',d=>log+=d);dev.stderr.on('data',d=>log+=d);
const f=(p,o={},tok=jwt())=>fetch(W+p,{redirect:'manual',...o,headers:{...(tok?{'Cf-Access-Jwt-Assertion':tok}:{}),...o.headers}}),post=(p,body)=>f(p,{method:'POST',body,headers:{Origin:W}});
const semua=async()=>{let n=0,r;do{const c=calls;r=await(await post('/dashboard/perbarui')).json();assert(calls-c<=31,'panggilan '+(calls-c));if(r.galat)return r;n++}while(!r.selesai&&n<30);return{...r,n}};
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
 r=await semua();assert(r.selesai,JSON.stringify(r)+log);console.log('putaran',r.n,'token',segar);assert.equal(segar,2);
 h=await(await f('/dashboard')).text();assert(h.includes('Modal belum diisi untuk: Fidget toy clicker')&&!h.includes('POKE')&&!h.includes('Pokemon')&&h.includes('KC-08p')&&!h.includes('Holder <b>'));
 // modal
 h=await(await f('/dashboard/modal')).text();assert(h.includes('name="PH-01"')&&h.includes('value="20000"')&&h.includes('value="5000"'));
 assert.equal((await post('/dashboard/modal',new URLSearchParams([['PH-01','20.000'],['KC-','6000'],['kemasan','5000']]))).status,303);assert((await(await post('/dashboard/modal',new URLSearchParams([['PH-01','abc'],['kemasan','1']]))).text()).includes('Belum tersimpan'));
 h=await(await f('/dashboard/modal?ok=1')).text();assert(h.includes('value="6000"')&&h.includes('Tersimpan'));fs.writeFileSync('uji/modal.html',h);
 for(const[a,b]of[['/dasbor','/dashboard'],['/dasbor/modal?x=1','/dashboard/modal?x=1']]){const r=await f(a,{},'');assert.equal(r.status,303);assert.equal(r.headers.get('location'),b)}
 // angka dibanding hitungan mandiri
 for(const d of[7,14,30]){const aw=wib(Date.now()-(d-1)*864e5);let l=0,om=0,n=0;if(d>1){n=1;om=40000;l=70000*.4-5000*.4-12000}for(const k in O){if(!ph(k))continue;const o=O[k];if(o.order_status==='CANCELLED'||wib(o.create_time*1e3)<aw)continue;n++;om+=o.item_list.reduce((a,x)=>a+x.model_quantity_purchased*x.model_discounted_price,0);l+=E[k]-5000-20000*o.item_list.reduce((a,x)=>a+x.model_quantity_purchased,0)}
  let ik=0;for(let i=0;i<d;i++)ik+=20000+i*900;const rp=x=>(Math.round(x)<0?'-':'')+'Rp'+String(Math.abs(Math.round(x))).replace(/\B(?=(\d{3})+$)/g,'.');
  h=await(await f('/dashboard?hari='+d)).text();assert(h.includes('<strong>'+rp(l-ik)+'</strong>'),d+' '+rp(l-ik)+h.match(/<strong>.*?<\/strong>/));assert(h.includes('<b>'+rp(om)+'</b>')&&h.includes('<b>'+n+'</b>'))}
 fs.writeFileSync('uji/dasbor.html',h);
 // tarikan kedua hemat, status berubah ditarik ulang
 esc=0;O.X0.order_status='COMPLETED';r=await semua();assert(r.selesai);assert.equal(esc,1);
 // iklan gagal, data lama tetap
 ads='gagal';await semua();h=await(await f('/dashboard')).text();assert(h.includes('Biaya iklan gagal')&&h.includes('Rp991.500'));ads='ok';
 // shopee mati, lalu pulih
 mati=true;r=await semua();assert(r.galat);h=await(await f('/dashboard')).text();assert(h.includes('Penarikan terakhir gagal')&&h.includes('sibuk &lt;x&gt;'));mati=false;r=await semua();assert(r.selesai);assert(!(await(await f('/dashboard')).text()).includes('gagal'));
 // bersamaan
 const dua=await Promise.all([post('/dashboard/perbarui'),post('/dashboard/perbarui')].map(async x=>(await x).json()));assert(dua.some(x=>x.tunggu)||dua.every(x=>x.selesai!==undefined));await semua();
 // jadwal: data baru -> tidak memanggil shopee
 const c=calls;await fetch(W+'/__scheduled?cron=*');assert.equal(calls,c);
 const t0=Date.now();for(let i=0;i<10;i++)await(await f('/dashboard')).text();console.log('buka dasbor lokal',(Date.now()-t0)/10,'ms');
 console.log('LULUS');
}catch(e){console.log('GAGAL',e.message,log.slice(-1500))}finally{process.kill(-dev.pid);process.exit()}
