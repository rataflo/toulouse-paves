// Une partie : joueurs, vagues, monstres, bonus. Tourne sur le serveur, ou dans le navigateur en solo ; elle fait foi pour la santé, les morts et les scores
import {ARMES,MONSTRES,BONUS,MAXJ,TICK,SCORE} from './arsenal.js';import {G,N,cell,cx,cz,proche,top,vue} from './ville.js';import {LIEUX} from './lieux.js';
const DT=1/TICK,R=Math.random,VOIS=[[1,0,10],[-1,0,10],[0,1,10],[0,-1,10],[1,1,14],[1,-1,14],[-1,1,14],[-1,-1,14]],RAY=115;
const num=(v,a,b)=>Number.isFinite(v)?Math.min(b,Math.max(a,v)):0,texte=(s,n)=>String(s??'').replace(/[\p{C}<>]/gu,'').trim().slice(0,n);
export class Partie{
 constructor(id,mode,lieu,fin){this.id=id;this.mode=mode;this.hor=()=>performance.now()/1000;this.lieu=LIEUX.find(l=>l.id===lieu)||LIEUX[0];this.fin=fin;this.J=new Map;this.M=new Map;this.B=[];this.nm=1;this.t=0;this.vague=0;this.reste=0;this.boss=0;this.accu=0;this.cadence=0;this.pause=5;this.ev=[];this.champ=new Uint16Array(N*N);this.tag=new Uint16Array(N*N);this.gen=0;this.zone=[];this.tc=0;this.perdu=0;this.max=0;this.parti=false;
  this.base=proche(this.lieu.x,this.lieu.z,40);this.inonde([[cx(this.base),cz(this.base)]]);this.poser();this.h=setInterval(()=>{try{this.tick()}catch(e){console.error(e)}},1000/TICK)}
 dire(o){this.ev.push(o)}
 joindre(ws,nom){if(this.J.size>=MAXJ)return null;let id=1;while(this.J.has(id))id++;const j={id,ws,nom:texte(nom,16)||'Joueur '+id,pv:100,arm:0,mort:false,tm:0,pts:0,frags:0,morts:0,x:0,y:0,z:0,yaw:0,pitch:0,w:0,mun:[],quad:0,inv:3,der:{},pause:false};this.J.set(id,j);this.placer(j);
  ws.send(JSON.stringify({t:'bienvenue',id,partie:this.id,mode:this.mode,lieu:this.lieu.id,vague:this.vague,B:this.B.map(b=>[b.k,b.x,b.y,b.z,b.on]),pos:[j.x,j.y,j.z]}));this.etat(j);this.dire({t:'chat',m:j.nom+' rejoint la partie'});this.liste();return j}
 partir(j){this.J.delete(j.id);this.dire({t:'chat',m:j.nom+' quitte la partie'});this.liste();if(!this.J.size){clearInterval(this.h);this.fin(this)}}
 liste(){this.dire({t:'joueurs',l:[...this.J.values()].map(j=>[j.id,j.nom,j.pts,j.frags,j.morts,j.mort?1:0])})}
 placer(j){let c=this.base;if(this.mode==='arene'&&this.zone.length){let b=-1;for(let k=0;k<14;k++){const q=this.zone[R()*this.zone.length|0];if(this.dist(q)>650)continue;let d=1e9;for(const o of this.J.values())if(o!==j&&!o.mort)d=Math.min(d,Math.hypot(o.x-cx(q),o.z-cz(q)));if(d>b){b=d;c=q}}}
  else{const v=[...this.J.values()].find(o=>o!==j&&!o.mort);const p=v?proche(v.x+(R()-.5)*6,v.z+(R()-.5)*6):proche(cx(this.base)+(R()-.5)*3,cz(this.base)+(R()-.5)*3);if(p>=0)c=p}
  j.x=j.ox=cx(c);j.z=j.oz=cz(c);j.y=top(j.x,j.z)+.9;j.pv=100;j.arm=0;j.mort=false;j.quad=0;j.inv=3;j.mun=ARMES.map((a,i)=>i===1?a.mun:i?-1:0);j.mun[2]=this.mode==='arene'?60:120}
 dist(c){return this.tag[c]===this.gen?this.champ[c]:65535}
 // distance de marche vers le joueur le plus proche, propagée dans les rues (parcours par paliers)
 inonde(src){this.gen=this.gen%65000+1;const T=this.tag,C=this.champ,g=this.gen,q=[[]];this.zone=[];for(const[x,z]of src){const c=proche(x,z,6);if(c>=0){T[c]=g;C[c]=0;q[0].push(c)}}
  for(let d=0;d<q.length&&d<=RAY*10;d++){const L=q[d];if(!L)continue;for(const c of L){if(C[c]!==d)continue;if(d%10<4)this.zone.push(c);for(const[a,b,w]of VOIS){const k=c+a+b*N;if(k<0||k>=N*N||!G[k]||(w===14&&(!G[c+a]||!G[c+b*N])))continue;const e=d+w;if(T[k]!==g||C[k]>e){T[k]=g;C[k]=e;(q[e]||(q[e]=[])).push(k)}}}q[d]=null}}
 poser(){ // bonus autour des joueurs (horde) ou du lieu (arène)
  const L=this.zone.filter(c=>{const d=this.dist(c);return d>70&&d<(this.mode==='arene'?650:480)}),pl=[5,6,7,8,4,0,0,0,0,0,1,1,2,2,3,5,6,4];this.B=[];if(!L.length)return;for(const k of pl){let c=L[0];for(let t=0;t<12;t++){c=L[R()*L.length|0];if(this.B.every(b=>Math.hypot(b.x-cx(c),b.z-cz(c))>7))break}const x=cx(c),z=cz(c);this.B.push({k,x,y:top(x,z),z,on:1,t:0})}}
 naitre(k,c){const T=MONSTRES[k];if(c===undefined){const V=[...this.J.values()].filter(j=>!j.mort);let ok=false;for(let t=0;t<24&&!ok;t++){c=this.zone[R()*this.zone.length|0];const d=this.dist(c);ok=d>450&&d<1100&&!V.some(j=>{const e=Math.hypot(j.x-cx(c),j.z-cz(c));return e<30||Math.hypot(j.ox-cx(c),j.oz-cz(c))<35||t<18&&e<90&&vue(j.x,j.z,cx(c),cz(c))})}if(!ok)return false}
  const id=this.nm;this.nm=this.nm%65000+1;if(this.M.has(id))return false;const n=Math.max(1,this.J.size),x=cx(c)+R()*.6-.3,z=cz(c)+R()*.6-.3;this.M.set(id,{id,k,x,z,y:top(x,z)+(T.vol||0),yaw:R()*6.28,pv:T.pv*(k===5?.6+.4*n:1),ta:R(),tt:1+R()*T.tir?.cad||2,vx:0,vz:0,v:T.v*(.88+R()*.24),e:0,s:R()*6.28,fut:0});return true}
 nouvelleVague(){this.vague++;const v=this.vague,n=Math.max(1,this.J.size);this.reste=Math.round((6+v*4+v*v*.35)*(1+.4*(n-1)));this.boss=v%5===0?Math.ceil(v/5):0;this.cadence=Math.min(6,1.2+v*.35+n*.5);this.accu=0;this.dire({t:'vague',v,n:this.reste+this.boss});this.poser();this.dire({t:'bonus',B:this.B.map(b=>[b.k,b.x,b.y,b.z,b.on])});for(const j of this.J.values())if(j.mort)this.revenir(j);else if(v>1){j.pv=Math.min(100,j.pv+50);j.mun[1]=Math.min(ARMES[1].max,j.mun[1]+15);j.mun[2]=Math.min(ARMES[2].max,Math.max(0,j.mun[2])+60);this.etat(j)}}
 revenir(j){this.placer(j);j.ws.send(JSON.stringify({t:'revenir',pos:[j.x,j.y,j.z]}));this.etat(j);this.liste()}
 tirage(){const v=this.mode==='arene'?6:this.vague,L=MONSTRES.map((m,i)=>[i,m]).filter(([,m])=>m.min<=v&&m.poids);let s=L.reduce((a,[,m])=>a+m.poids,0)*R();for(const[i,m]of L)if((s-=m.poids)<=0)return i;return 0}
 blesser(j,d,par,x,z,choc){if(j.mort||j.inv>0||!(d>0))return;if(this.mode==='horde'&&typeof par==='number')d*=Math.min(.6,.25+.05*this.vague);const a=Math.min(j.arm,d*.66);j.arm-=a;j.pv-=d-a;j.ws.send(JSON.stringify({t:'touche',pv:Math.max(0,Math.ceil(j.pv)),arm:Math.ceil(j.arm),x,z,choc:choc||0}));
  if(j.pv<=0){j.mort=true;j.morts++;j.tm=0;const q=typeof par==='number'?MONSTRES[par].n:par===j?'soi-même':par?.nom||'la ville';if(par&&par!==j&&typeof par==='object'){par.frags++;par.pts+=10;}else if(this.mode==='arene'&&par===j)j.pts=Math.max(0,j.pts-5);this.dire({t:'mort',id:j.id,par:q,pid:par?.id||0});this.liste()}}
 frapper(m,d,j){if(!(d>0)||!this.M.has(m.id))return;m.pv-=d;m.e=Math.max(m.e,3);if(m.pv<=0){this.M.delete(m.id);j.pts+=MONSTRES[m.k].pts;j.frags++;this.dire({t:'tue',id:m.id,k:m.k,x:+m.x.toFixed(1),y:+m.y.toFixed(1),z:+m.z.toFixed(1),j:j.id});this.maj=1;if(MONSTRES[m.k].boum)this.boum(m,j)}}
 boum(m,j){const T=MONSTRES[m.k];this.dire({t:'boum',x:m.x,y:m.y+.8,z:m.z,r:T.boum});for(const p of this.J.values()){const d=Math.hypot(p.x-m.x,p.y-.9-m.y,p.z-m.z);if(d<T.boum)this.blesser(p,T.att*(1-d/T.boum*.6),m.k,m.x,m.z,7)}for(const o of[...this.M.values()]){const d=Math.hypot(o.x-m.x,o.z-m.z);if(o!==m&&d<T.boum&&j)this.frapper(o,60*(1-d/T.boum*.6),j)}}
 etat(j,k){j.ws.send(JSON.stringify({t:'etat',pv:Math.ceil(j.pv),arm:Math.ceil(j.arm),mun:j.mun,quad:j.quad,k}))}
 message(j,o){const now=this.hor();switch(o.t){
  case'p':if(j.mort)return;j.x=num(o.x,-1150,962);j.y=num(o.y,-30,320);j.z=num(o.z,-850,1262);j.yaw=num(o.a,-1e4,1e4)%6.2832;j.pitch=num(o.b,-1.6,1.6);j.w=num(o.w,0,ARMES.length-1)|0;break;
  case'tir':{const w=num(o.w,0,ARMES.length-1)|0,A=ARMES[w];if(j.mort||now<(j.der[w]??0)-.25||(w&&!(j.mun[w]>0)))return;j.der[w]=Math.max(now,j.der[w]??0)+A.cad*.95;if(w)j.mun[w]--;j.inv=0;j.nb=(j.nb||0)+1;(j.dus||(j.dus=[])).push({n:j.nb,w,t:now,mult:j.quad>0?4:1,vus:new Set});if(j.dus.length>40)j.dus.shift();const o3=a=>Array.isArray(a)?[0,1,2].map(i=>+num(a[i],-1300,1300).toFixed(3)):[0,0,0];this.dire({t:'tir',j:j.id,w,o:o3(o.o),d:o3(o.d),g:num(o.g,0,1e6)|0});break}
  case'hit':{ // le tireur annonce ses touches ; chaque tir validé ne peut servir qu'une fois par cible, avec des dégâts bornés
   const w=num(o.w,0,ARMES.length-1)|0,A=ARMES[w],s=j.dus?.find(s=>s.w===w&&s.vus.size===0&&now-s.t<9)||(A.perce||A.ray?j.dus?.findLast(s=>s.w===w&&now-s.t<9):null);if(!s)return;const base=A.deg*(A.plombs||1)*s.mult;let n=0;
   for(const h of(Array.isArray(o.m)?o.m:[]).slice(0,60)){const m=this.M.get(h?.[0]),f=num(h?.[1],0,1);if(!m||s.vus.has('m'+m.id)||n++>(A.perce||A.ray||A.plombs?60:0))continue;s.vus.add('m'+m.id);this.frapper(m,base*f,j)}
   for(const h of(Array.isArray(o.j)?o.j:[]).slice(0,8)){const p=this.J.get(h?.[0]),f=num(h?.[1],0,1);if(!p||s.vus.has('j'+p.id)||(p!==j&&this.mode!=='arene'))continue;s.vus.add('j'+p.id);this.blesser(p,base*f*(p===j?.35/s.mult:.8),j,j.x,j.z,0)}if(!s.vus.size)s.vus.add('x');break}
  case'aie':{const k=num(o.k,0,2)|0,M=MONSTRES.findIndex(m=>m.tir?.k===k);if(now-(j.ta||-9)<.05)return;j.ta=now;this.blesser(j,MONSTRES[M].tir.deg,M,num(o.x,-1300,1300),num(o.z,-1300,1300),k===2?8:0);break}
  case'chute':this.blesser(j,num(o.d,0,100),null,j.x,j.z,0);break;
  case'prend':{const b=this.B[num(o.i,0,99)|0];if(!b?.on||j.mort||Math.hypot(b.x-j.x,b.z-j.z)>4.5)return;const B=BONUS[b.k];if(B.pv&&j.pv>=100||B.arm&&j.arm>=100)return;b.on=0;b.t=B.ret;if(B.pv)j.pv=Math.min(100,j.pv+B.pv);if(B.arm)j.arm=Math.min(100,j.arm+B.arm);if(B.quad)j.quad=B.quad;if(B.arme){const A=ARMES[B.arme];j.mun[B.arme]=Math.min(A.max,Math.max(0,j.mun[B.arme])+A.mun)}
   this.etat(j,b.k);this.dire({t:'pris',i:this.B.indexOf(b),j:j.id});break}
  case'revivre':if(j.mort&&(this.mode==='arene'?j.tm>1.5:j.tm>6&&!this.perdu))this.revenir(j);break;
  case'pause':j.pause=!!o.v;break;
  case'chat':{const m=texte(o.m,120);if(m&&now-(j.tch??-9)>.7){j.tch=now;this.dire({t:'chat',m:j.nom+' : '+m})}break}}}
 rejouer(){this.M.clear();this.vague=0;this.reste=0;this.boss=0;this.pause=4;this.perdu=0;this.parti=false;for(const j of this.J.values()){j.pts=j.frags=j.morts=0;this.revenir(j)}this.dire({t:'nouvelle'});this.liste()}
 tick(){if(this.J.size===1&&[...this.J.values()][0].pause)return this.envoyer();
  this.t+=DT;const V=[...this.J.values()].filter(j=>!j.mort);for(const j of this.J.values()){if(j.mort)j.tm+=DT;j.inv=Math.max(0,j.inv-DT);j.quad=Math.max(0,j.quad-DT)}
  if((this.tc-=DT)<=0&&V.length){this.tc=.3;this.inonde(V.map(j=>[j.x,j.z]))}
  if(this.perdu){if((this.perdu-=DT)<=0)this.rejouer();return this.envoyer()}
  if(this.mode==='horde'){if(!V.length&&this.J.size){this.perdu=9;this.dire({t:'perdu',v:this.vague})}
   else if(!this.parti){if(V.some(j=>Math.hypot(j.x-j.ox,j.z-j.oz)>18)){this.parti=true;this.pause=3}} // rien tant que personne n'explore
   else if(this.reste+this.boss+this.M.size===0){if((this.pause-=DT)<=0){this.pause=7;this.nouvelleVague()}}
   // 45 monstres à la fois en solo, 90 au plus à plusieurs
   else{this.accu+=this.cadence*DT;while(this.accu>1){this.accu--;if(this.M.size>=(this.max||Math.min(90,30+15*this.J.size)))break;if(this.boss&&R()<.08){if(this.naitre(5))this.boss--}else if(this.reste){if(this.naitre(this.tirage()))this.reste--}else if(this.boss&&this.naitre(5))this.boss--}}}
  else{const g=[...this.J.values()].find(j=>j.pts>=SCORE);if(g){this.perdu=9;this.dire({t:'gagne',nom:g.nom})}else if(this.M.size<16+8*this.J.size&&R()<.12)this.naitre(this.tirage())}
  // --- monstres
  const H=new Map,key=(x,z)=>(Math.floor(x/2.5)+600)*4096+Math.floor(z/2.5)+600;for(const m of this.M.values()){const k=key(m.x,m.z);(H.get(k)||H.set(k,[]).get(k)).push(m)}
  for(const m of[...this.M.values()]){if(!this.M.has(m.id))continue;const T=MONSTRES[m.k];m.e=m.e>0?m.e-1:0;let c=null,dc=1e9;for(const j of V){const d=Math.hypot(j.x-m.x,j.z-m.z);if(d<dc){dc=d;c=j}}if(!c){m.vx*=.8;m.vz*=.8;continue}
   if(((m.id+(this.t*TICK|0))&3)===0)m.voit=dc<60&&vue(m.x,m.z,c.x,c.z);let ax=0,az=0;const i=cell(m.x,m.z),loin=i<0||this.dist(i)===65535;
   if(loin){m.fut+=DT;if(m.fut>4){this.M.delete(m.id);this.dire({t:'part',id:m.id});if(this.mode==='horde')m.k===5?this.boss++:this.reste++;continue}}else m.fut=0;
   if(m.voit&&dc<(T.vol?60:22)){ax=c.x-m.x;az=c.z-m.z}else if(!loin){let b=this.dist(i),q=null;for(const[a,d]of VOIS){const k=i+a+d*N;if(G[k]&&this.dist(k)<b&&(!a||!d||(G[i+a]&&G[i+d*N]))){b=this.dist(k);q=k}}if(q!==null){ax=cx(q)-m.x;az=cz(q)-m.z}}
   let l=Math.hypot(ax,az)||1;ax/=l;az/=l;let v=m.v;
   if(T.tir){if(m.voit&&dc<T.tir.dist*.55){const s=Math.sin(this.t*.7+m.s)>0?1:-1;if(dc<9&&m.k!==5){ax=-ax;az=-az}else if(m.k!==5){const q=ax;ax=-az*s;az=q*s;v*=.6}}
    if((m.tt-=DT)<=0&&m.voit&&dc<T.tir.dist){m.tt=T.tir.cad*(.8+R()*.5);m.e=7;const oy=m.y+T.h*.75,tv=dc/T.tir.v;for(let n=0;n<T.tir.n;n++){const a=(n-(T.tir.n-1)/2)*.16+(R()-.5)*.05,dx=c.x-m.x,dz=c.z-m.z,dy=c.y+.2-oy,L=Math.hypot(dx,dy,dz)||1,g=T.tir.k===2?4.5*tv:0,vx=dx/L*T.tir.v,vz=dz/L*T.tir.v;this.dire({t:'proj',k:T.tir.k,o:[m.x,oy,m.z].map(q=>+q.toFixed(2)),v:[vx*Math.cos(a)-vz*Math.sin(a),dy/L*T.tir.v+g,vx*Math.sin(a)+vz*Math.cos(a)].map(q=>+q.toFixed(2))})}}}
   if(m.k===4&&m.voit&&dc<26)v*=1.35;const dy=Math.abs(c.y-.9-m.y);m.ta-=DT;
   if(dc<T.por+.3&&dy<T.h+1.2+(T.vol?2:0)){if(T.boum){this.M.delete(m.id);this.dire({t:'part',id:m.id});this.boum(m,null);continue}if(m.ta<=0){m.ta=T.cad;m.e=7;this.blesser(c,T.att,m.k,m.x,m.z,T.choc)}v*=dc<T.por*.6?0:.4}
   // écart entre monstres
   let sx=0,sz=0;const K=key(m.x,m.z);for(const o1 of[-4096,0,4096])for(const o2 of[-1,0,1])for(const o of H.get(K+o1+o2)||[]){if(o===m)continue;const dx=m.x-o.x,dz=m.z-o.z,d=Math.hypot(dx,dz)||.01,r=T.r+MONSTRES[o.k].r;if(d<r){const f=(r-d)/r*Math.min(2,MONSTRES[o.k].r/T.r);sx+=dx/d*f;sz+=dz/d*f}}
   const f=m.k===4?.09:.22;m.vx+=(ax*v+sx*7-m.vx)*f;m.vz+=(az*v+sz*7-m.vz)*f;const nx=m.x+m.vx*DT,nz=m.z+m.vz*DT,ok=(x,z)=>{const c=cell(x,z);return c>=0&&G[c]};if(ok(nx,nz)){m.x=nx;m.z=nz}else if(ok(nx,m.z)){m.x=nx;m.vz*=.3}else if(ok(m.x,nz)){m.z=nz;m.vx*=.3}else{m.vx*=-.3;m.vz*=-.3;if(!ok(m.x,m.z)){const q=proche(m.x,m.z,6);if(q>=0){m.x=cx(q);m.z=cz(q)}}}
   // jamais dans un joueur : on reste à distance de corps à corps
   if(dy<T.h+1){const dx=m.x-c.x,dz=m.z-c.z,d=Math.hypot(dx,dz)||.01,q=T.r+.75;if(d<q){const X=c.x+dx/d*q,Z=c.z+dz/d*q;if(ok(X,Z)){m.x=X;m.z=Z}}}
   const y=top(m.x,m.z)+(T.vol?T.vol*(m.voit&&dc<14?.45:1)+Math.sin(this.t*1.6+m.s)*.5:0);m.y+=(y-m.y)*(T.vol?.12:.5);const w=m.voit?Math.atan2(-(c.x-m.x),-(c.z-m.z)):Math.atan2(-m.vx,-m.vz);let dw=(w-m.yaw+Math.PI*3)%(Math.PI*2)-Math.PI;m.yaw+=dw*.3}
  for(const[i,b]of this.B.entries())if(!b.on&&(b.t-=DT)<=0){b.on=1;this.dire({t:'repop',i})}
  this.envoyer()}
 envoyer(){if(this.maj&&((this.t*TICK|0)%6===0)){this.maj=0;this.liste()}const J=[...this.J.values()],n=this.M.size,b=new Uint8Array(12+J.length*14+n*11),D=new DataView(b.buffer);b[0]=1;b[1]=J.length;D.setUint16(2,n,true);D.setUint32(4,this.t*1000|0,true);D.setUint16(8,Math.max(0,this.reste+(this.boss||0)),true);b[10]=this.vague;b[11]=Math.max(0,Math.ceil(this.reste+(this.boss||0)+n?0:this.pause));let p=12;const pos=(o)=>{D.setInt16(p,Math.round(o.x*25),true);D.setInt16(p+2,Math.round(o.y*50),true);D.setInt16(p+4,Math.round(o.z*25),true);p+=6},ang=a=>Math.round(((a%6.2832+6.2832)%6.2832)/6.2832*255)&255;
  for(const j of J){b[p++]=j.id;pos(j);b[p++]=ang(j.yaw);D.setInt8(p++,Math.round(j.pitch*70));b[p++]=j.w;b[p++]=(j.mort?1:0)|(j.quad>0?2:0);b[p++]=Math.max(0,Math.min(255,Math.ceil(j.pv)));p+=2}
  for(const m of this.M.values()){D.setUint16(p,m.id,true);p+=2;b[p++]=m.k;pos(m);b[p++]=ang(m.yaw);b[p++]=Math.min(255,m.e)}
  const e=this.ev.length?JSON.stringify({t:'ev',l:this.ev}):null;this.ev=[];for(const j of J){if(e)j.ws.send(e);j.ws.send(b)}}
}
