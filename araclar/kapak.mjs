import {writeFileSync,mkdirSync} from 'node:fs';
mkdirSync('/tmp/a',{recursive:true});const out=[],H={'user-agent':'Mozilla/5.0 Chrome/131 Safari/537.36',referer:'https://karnaval.com/'};
const t=(await(await fetch('https://karnaval.com/',{headers:H})).text()).replace(/\\\//g,'/');console.log([...new Set([...t.matchAll(/station_media\/2\/[^"'\s?)\\<>]+/g)].map(m=>m[0]))].join('\n'));
const L=[...new Set([...[...t.matchAll(/https?:[^"'\s)\\<>]*station_media\/2\/[^"'\s)\\<>]+/g)].map(m=>m[0]),...['logo','color_logo','mono_logo','site_logo','header_logo','share_logo','square_logo','app_logo','logo_small','logo_big','player_logo'].map(x=>'https://mediacdns.karnaval.com/media/station_media/2/logos/'+x+'.png')])];
for(const u of L.slice(0,40))try{const r=await fetch(u,{headers:H});console.log(r.status,u);if(r.ok&&/image/.test(r.headers.get('content-type'))){const f='m_'+out.length+'.img';writeFileSync('/tmp/a/'+f,Buffer.from(await r.arrayBuffer()));out.push({f,u,s:'karnaval'})}}catch(e){}
writeFileSync('/tmp/a/liste.json',JSON.stringify(out));
