// One-off: freely licensed prayer-bead photo candidates (Openverse), for choosing by eye
import {writeFileSync,mkdirSync} from 'node:fs';
const Q=['tally counter','hand tally counter','clicker counter','mechanical counter','hand counter clicker','people counter clicker','counter dial digits','odometer digits','veeder root counter','mechanical digits counter macro','tally clicker','number counter vintage'];
const H={'user-agent':'takip-namaz/1.0 (https://github.com/mchtgny/Radyo)'},wait=ms=>new Promise(r=>setTimeout(r,ms)),out=[],seen=new Set();mkdirSync('/tmp/a',{recursive:true});
for(const q of Q){try{const r0=await fetch('https://api.openverse.org/v1/images/?page_size=20&license=by,by-sa,cc0,pdm&q='+encodeURIComponent(q),{headers:H});const J=await r0.json();console.log(q,r0.status,J.result_count);
 for(const p of J.results||[]){if(seen.has(p.id)||out.length>=70)continue;seen.add(p.id);if((p.width||0)<800||p.width/p.height<.9)continue;
  try{const r=await fetch(p.url,{headers:H,signal:AbortSignal.timeout(20000)});if(!r.ok)continue;const b=Buffer.from(await r.arrayBuffer());if(b.length>6e6)continue;const f='o_'+out.length+'.jpg';writeFileSync('/tmp/a/'+f,b);out.push({f,t:'     '+(p.title||''),l:p.license+' '+(p.license_version||''),lu:p.license_url,a:p.creator,u:p.foreign_landing_url,w:p.width,h:p.height})}catch(e){}}}catch(e){console.log(q,String(e))}await wait(1500)}
writeFileSync('/tmp/a/liste.json',JSON.stringify(out,null,1));console.log('FOTO',out.length);

