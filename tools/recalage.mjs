// Recale les photos Panoramax d'une zone : node tools/recalage.mjs [part] [parts] ; reprend où il s'est arrêté
import fs from 'fs';import {cherche,image,ciel,recale} from './pano.mjs';
const Z=[-430,-500,430,330],[k=0,n=1]=process.argv.slice(2).map(Number),F=`data-raw/pnx/poses_${k}.json`,T=[];for(let x=Z[0];x<Z[2];x+=215)for(let z=Z[1];z<Z[3];z+=208)T.push(...await cherche(x,z,x+215,z+208));
// une photo tous les 6 m environ, les plus récentes d'abord
const G=new Map,V=[...new Map(T.map(p=>[p.id,p])).values()].sort((a,b)=>b.date<a.date?-1:1).filter(p=>{const c=Math.floor(p.x/6)+','+Math.floor(p.z/6);return!G.has(c)&&G.set(c,1)}).sort((a,b)=>a.id<b.id?-1:1).filter((_,i)=>i%n===k);
const P=fs.existsSync(F)?JSON.parse(fs.readFileSync(F)):{},t0=Date.now();if(k===0)console.log(T.length,'photos trouvées,',V.length*n,'retenues');let nb=0;for(const p of V){if(P[p.id]&&P[p.id].c<3.3)continue;try{const q=recale(p,await ciel(await image(p,'sd')));P[p.id]={...q,qui:p.qui,lic:p.lic,date:p.date.slice(0,10)}}catch(e){if(/^429|^5/.test(e.message)){console.log('serveur occupé, arrêt :',e.message.slice(0,60));break}P[p.id]={c:99}}if(++nb%20===0){fs.writeFileSync(F,JSON.stringify(P))}}
fs.writeFileSync(F,JSON.stringify(P));const L=Object.values(P);console.log(k,'fini :',L.length,'recalées dont bonnes',L.filter(q=>q.c<3.6).length,((Date.now()-t0)/1000|0)+' s');
