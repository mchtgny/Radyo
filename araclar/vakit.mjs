// Fetches the Diyanet prayer times of every district in Turkey from the open services and writes namaz/vakit.json
import {writeFileSync,mkdirSync} from 'node:fs';
const E1='https://ezanvakti.emushaf.net/',E2='https://ezanvakti.imsakiyem.com/api/',wait=ms=>new Promise(r=>setTimeout(r,ms)),t0=Date.now(),say={};
const get=async(u,n=6)=>{const h=new URL(u).host;for(let i=0;i<n;i++){try{const r=await fetch(u,{headers:{accept:'application/json','user-agent':'takip-namaz/1.0'},signal:AbortSignal.timeout(20000)});if(r.ok)return await r.json();say[h+' '+r.status]=(say[h+' '+r.status]||0)+1;await wait(r.status===429?Math.min(120,+r.headers.get('retry-after')||40)*1000:3000)}catch(e){say[h+' hata']=(say[h+' hata']||0)+1;await wait(3000)}}return null};
const sade=t=>t.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i'),ok=a=>a.length===6&&a.every(x=>/^\d\d:\d\d$/.test(x));
const S=(await get(E2+'locations/states?countryId=2')).data,out={kaynak:'Diyanet İşleri Başkanlığı',alindi:new Date().toISOString(),il:{},v:{},h:{}},eksik=[],ids=new Set();
for(const s of S){const D=(await get(E2+'locations/districts?stateId='+s._id))?.data||[],L=D.map(x=>[x.name,(/\/(\d+)\//.exec(x.url||'')||[,x._id])[1]]);if(!L.length)eksik.push(s.name);L.forEach(x=>ids.add(x[1]));out.il[s._id]={ad:s.name,ilce:L};await wait(700)}
console.log('ilce',Object.values(out.il).reduce((a,x)=>a+x.ilce.length,0),'tablo',ids.size,say);
const al1=async id=>{const g={};(await get(E1+'vakitler/'+id,3)||[]).forEach(x=>{const v=[x.Imsak,x.Gunes,x.Ogle,x.Ikindi,x.Aksam,x.Yatsi],k=x.MiladiTarihKisa.split('.').reverse().join('-');if(ok(v)){g[k]=v.join(' ');out.h[k]??=x.HicriTarihUzun||''}});return g};
const al2=async id=>{const g={};(await get(E2+'prayer-times/'+id+'/monthly',3))?.data?.forEach(x=>{const t=x.times,a=[t.imsak,t.gunes,t.ogle,t.ikindi,t.aksam,t.yatsi];if(ok(a)){g[x.date.slice(0,10)]=a.join(' ');out.h[x.date.slice(0,10)]??=x.hijri_date?.full_date||''}});return g};
let i=0;for(const id of ids){let g=await al1(id);if(Object.keys(g).length<5)g={...await al2(id),...g};if(!Object.keys(g).length)eksik.push(id);else out.v[id]=g;if(++i%50===0)console.log(i,Math.round((Date.now()-t0)/1000)+'sn',say);await wait(500)}
mkdirSync('namaz',{recursive:true});writeFileSync('namaz/vakit.json',JSON.stringify(out));console.log('TABLO',Object.keys(out.v).length,'/',ids.size,'EKSIK',eksik.join(' ')||'yok',say);
if(Object.keys(out.v).length<ids.size*.9)process.exit(1);
