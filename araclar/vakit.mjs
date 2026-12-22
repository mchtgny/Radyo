// Fetches the Diyanet prayer times of the 81 provinces from the open services and writes namaz/vakit.json
import {writeFileSync,mkdirSync} from 'node:fs';
const E1='https://ezanvakti.emushaf.net/',E2='https://ezanvakti.imsakiyem.com/api/',wait=ms=>new Promise(r=>setTimeout(r,ms));
const get=async u=>{for(let i=0;i<6;i++){try{const r=await fetch(u,{headers:{accept:'application/json','user-agent':'takip-namaz/1.0'},signal:AbortSignal.timeout(20000)});if(r.ok)return await r.json();console.log(r.status,u);await wait(r.status===429?65000:5000)}catch(e){console.log(String(e),u);await wait(5000)}}return null};
const sade=t=>t.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i'),ok=a=>a.length===6&&a.every(x=>/^\d\d:\d\d$/.test(x));
const S=(await get(E2+'locations/states?countryId=2')).data,out={kaynak:'Diyanet İşleri Başkanlığı',alindi:new Date().toISOString(),il:{}},eksik=[];
for(const s of S){const D=(await get(E2+'locations/districts?stateId='+s._id))?.data||[],m=D.find(x=>sade(x.name)===sade(s.name))||D.find(x=>/merkez/.test(sade(x.name)));
  const id=m&&(/\/(\d+)\//.exec(m.url||'')||[,m._id])[1];if(!id){eksik.push(s.name+': merkez yok ('+D.map(x=>x.name).join(',')+')');continue}
  const g={};const b=await get(E2+'prayer-times/'+id+'/monthly');(b?.data||[]).forEach(x=>{const t=x.times,a=[t.imsak,t.gunes,t.ogle,t.ikindi,t.aksam,t.yatsi];if(ok(a))g[x.date.slice(0,10)]=[a.join(' '),x.hijri_date?.full_date||'']});
  const a=await get(E1+'vakitler/'+id);let fark=0;(a||[]).forEach(x=>{const v=[x.Imsak,x.Gunes,x.Ogle,x.Ikindi,x.Aksam,x.Yatsi],k=x.MiladiTarihKisa.split('.').reverse().join('-');if(!ok(v))return;if(g[k]&&g[k][0]!==v.join(' '))fark++;g[k]=[v.join(' '),x.HicriTarihUzun||'']});
  out.il[s._id]={id,ad:s.name,g};console.log(s.name,id,Object.keys(g).length,'gün, iki kaynak farkı',fark);await wait(1500)}
mkdirSync('namaz',{recursive:true});writeFileSync('namaz/vakit.json',JSON.stringify(out));console.log('IL',Object.keys(out.il).length,'EKSIK',eksik.join(' | ')||'yok');
