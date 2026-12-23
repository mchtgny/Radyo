// One-off: gathers freely licensed photo candidates from Wikimedia Commons, for choosing by eye
import {writeFileSync,mkdirSync} from 'node:fs';
const Q={tespih:['tasbih prayer beads','misbaha','tesbih','Islamic prayer beads','Muslim prayer beads hand','tesbih kehribar amber beads','subha prayer beads','prayer beads mosque'],kuran:['Quran tasbih','Quran prayer beads','Quran open mosque']};
const H={'user-agent':'takip-namaz/1.0 (https://github.com/mchtgny/Radyo)'},wait=ms=>new Promise(r=>setTimeout(r,ms)),out=[],seen=new Set();mkdirSync('/tmp/a',{recursive:true});
const txt=x=>String(x?.value||'').replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim().slice(0,90);
for(const[k,L]of Object.entries(Q))for(const q of L){try{const u='https://commons.wikimedia.org/w/api.php?format=json&action=query&generator=search&gsrnamespace=6&gsrlimit=25&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1280&gsrsearch='+encodeURIComponent(q+' filetype:bitmap');const J=await(await fetch(u,{headers:H})).json();let n=0;
  for(const p of Object.values(J.query?.pages||{}).sort((a,b)=>a.index-b.index)){const i=p.imageinfo?.[0];if(!i||seen.has(p.title)||n>=9)continue;const m=i.extmetadata||{},l=txt(m.LicenseShortName);if(!/^(CC0|Public domain|CC BY( |-SA |$))/i.test(l)||i.width<1200||i.width/i.height<1.05||i.width/i.height>2.6||i.mime!=='image/jpeg')continue;seen.add(p.title);
    const r=await fetch(i.thumburl,{headers:H});if(!r.ok){console.log(r.status,p.title);await wait(2000);continue}const f=k+'_'+out.length+'.jpg';writeFileSync('/tmp/a/'+f,Buffer.from(await r.arrayBuffer()));out.push({f,t:p.title,l,lu:txt(m.LicenseUrl),a:txt(m.Artist),u:i.descriptionurl,w:i.width,h:i.height});n++;await wait(350)}}catch(e){console.log(q,String(e))}await wait(500)}
writeFileSync('/tmp/a/liste.json',JSON.stringify(out,null,1));console.log('FOTO',out.length);

