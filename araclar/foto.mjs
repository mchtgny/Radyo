// One-off: NASA full-moon photographs from Wikimedia Commons
import {writeFileSync,mkdirSync} from 'node:fs';
const H={'user-agent':'takip-namaz/1.0 (https://github.com/mchtgny/Radyo)'};mkdirSync('/tmp/a',{recursive:true});const out=[];
const u='https://commons.wikimedia.org/w/api.php?format=json&action=query&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1280&';
const add=async J=>{for(const p of Object.values(J.query?.pages||{})){const i=p.imageinfo?.[0];if(!i||!/jpeg|png/.test(i.mime)||out.length>=14)continue;const r=await fetch(i.thumburl||i.url,{headers:H});if(!r.ok){console.log(r.status,p.title);continue}const f='ay_'+out.length+'.jpg';writeFileSync('/tmp/a/'+f,Buffer.from(await r.arrayBuffer()));out.push({f,t:p.title,l:String(i.extmetadata?.LicenseShortName?.value),a:String(i.extmetadata?.Artist?.value).replace(/<[^>]*>/g,''),u:i.descriptionurl,w:i.width});await new Promise(r=>setTimeout(r,900))}};
await add(await(await fetch(u+'titles='+encodeURIComponent('File:Moon nearside LRO.jpg|File:FullMoon2010.jpg|File:Moon nearside LRO 5000 (32bit).png'),{headers:H})).json());
await add(await(await fetch(u+'generator=search&gsrnamespace=6&gsrlimit=12&gsrsearch='+encodeURIComponent('full moon near side NASA LRO mosaic filetype:bitmap'),{headers:H})).json());
writeFileSync('/tmp/a/liste.json',JSON.stringify(out,null,1));
