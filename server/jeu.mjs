// Salon : ouvre, liste et rejoint les parties
import {Partie} from './partie.mjs';import {MODES,MAXJ} from '../public/js/arsenal.js';import {upgrade} from './ws.mjs';
const P=new Map;let n=1;
export const parties=()=>[...P.values()].filter(p=>!p.prive).map(p=>({id:p.id,mode:p.mode,lieu:p.lieu.n,j:p.J.size,max:MAXJ,vague:p.vague,noms:[...p.J.values()].map(j=>j.nom)}));
export const brancher=s=>s.on('upgrade',(q,sock)=>{if(!q.url.startsWith('/jeu')){sock.destroy();return}upgrade(q,sock,{onOpen(ws){let p=null,j=null,nb=0,t0=Date.now();const att=setTimeout(()=>{if(!j)ws.close()},15000);
 ws.onmessage=s=>{const now=Date.now();if(now-t0>1000){t0=now;nb=0}if(++nb>200)return;let o;try{o=JSON.parse(s)}catch{return}if(!o||typeof o!=='object')return;
  if(!j){if(o.t!=='entrer')return;p=o.partie?P.get(+o.partie):null;if(o.partie&&!p){ws.send('{"t":"refus","m":"Cette partie est terminée"}');return}if(!p){if(P.size>=12||!MODES[o.mode]){ws.send('{"t":"refus","m":"Trop de parties ouvertes"}');return}p=new Partie(n++,o.mode,o.lieu,q=>P.delete(q.id));P.set(p.id,p);p.prive=!!o.prive}j=p.joindre(ws,o.nom);if(!j){ws.send('{"t":"refus","m":"La partie est complète"}');return}clearTimeout(att)}
  else p.message(j,o)};
 ws.onclose=()=>{clearTimeout(att);if(j)p.partir(j)}}})});
