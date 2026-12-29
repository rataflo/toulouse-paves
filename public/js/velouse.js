// Vélouse : stations de vélos en libre-service, vélos à emprunter, à conduire et à rendre
// Disponibilité : flux GBFS ouvert, lu une seule fois au lancement ; ensuite le jeu tient ses propres comptes
import * as THREE from 'three';import {mergeGeometries as merge} from 'three/addons/utils/BufferGeometryUtils.js';
const FLUX='https://api.cyclocity.fr/contracts/toulouse/gbfs/v2/station_status.json',ROSE='#e0408a',ORANGE='#f07a1c',MAX=420,V=THREE.Vector3;
export async function loadVelouse(){
 const D=await(await fetch('data/velouse.json')).json();let live=false,time=D.t;
 try{const c=new AbortController,t=setTimeout(()=>c.abort(),5000),r=await fetch(FLUX,{signal:c.signal,cache:'no-store'});const j=await r.json();clearTimeout(t);const M=new Map(j.data.stations.map(s=>[s.station_id,s]));
  for(const s of D.s){const q=M.get(s.id);if(!q)continue;s.e=q.vehicle_types_available?.find(v=>v.vehicle_type_id==='electrical')?.count||0;s.m=Math.max(0,q.num_bikes_available-s.e);s.off=q.is_renting===false}live=true;time=j.last_updated}catch{}
 return{list:D.s,live,time}}
// ---- modèles : roue avant vers −z, origine au sol entre les roues
const bar=(a,b,r,r2=r,n=8)=>{const A=new V(...a),B=new V(...b),d=B.clone().sub(A),g=new THREE.CylinderGeometry(r2,r,d.length(),n);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0,1,0),d.normalize()));g.translate(...A.add(B).multiplyScalar(.5).toArray());return g};
const box=(w,h,d,x,y,z,rx=0)=>{const g=new THREE.BoxGeometry(w,h,d);g.rotateX(rx);g.translate(x,y,z);return g};
const wheel=(r,t,z,n=22)=>{const g=new THREE.TorusGeometry(r,t,6,n);g.rotateY(Math.PI/2);g.translate(0,.34,z);return g};
const guard=(z,a0,a1,r=.375,w=.062)=>{const g=new THREE.CylinderGeometry(r,r,w,14,1,true,a0,a1-a0);g.rotateZ(Math.PI/2);g.translate(0,.34,z);return g};
const flat=g=>{const q=g.index?g.toNonIndexed():g;q.deleteAttribute('uv');return q},join=l=>merge(l.map(flat));
const FZ=-.56,RZ=.55;
const frame=()=>join([bar([0,.80,-.36],[0,.36,-.06],.047,.04),bar([0,.36,-.06],[0,.33,.12],.042),bar([0,.33,.10],[0,.74,.24],.034),bar([0,.62,-.31],[0,.70,-.345],.055),
 box(.05,.10,.44,.05,.36,.33,.03),guard(RZ,-.5,2.7),guard(FZ,.6,2.9),(()=>{const g=new THREE.CylinderGeometry(.33,.33,.012,20,1,false);g.rotateZ(Math.PI/2);g.scale(1,.62,.8);g.translate(-.05,.46,RZ);return g})(),box(.30,.17,.02,0,.93,-.70),box(.16,.05,.26,0,.70,.55)]);
const noir=()=>join([wheel(.325,.022,FZ),wheel(.325,.022,RZ),box(.15,.055,.17,0,.945,.36),box(.07,.05,.16,0,.945,.22),box(.10,.03,.045,.13,.23,.06),box(.10,.03,.045,-.13,.43,.06),bar([.05,.33,.08],[.09,.23,.06],.012),bar([-.05,.33,.08],[-.09,.43,.06],.012),
 box(.30,.02,.24,0,.84,-.60),...[-.15,.15].map(x=>box(.012,.17,.24,x,.925,-.58)),box(.05,.05,.04,0,.72,.70)]);
const metal=()=>join([...[FZ,RZ].flatMap(z=>[wheel(.298,.008,z),...Array.from({length:7},(_,i)=>{const a=i*Math.PI/7;return bar([0,.34+Math.cos(a)*.298,z+Math.sin(a)*.298],[0,.34-Math.cos(a)*.298,z-Math.sin(a)*.298],.0025,.0025,3)}),bar([-.05,.34,z],[.05,.34,z],.022)]),
 ...[-.045,.045].map(x=>bar([x,.34,FZ],[x*.8,.72,-.395],.013)),bar([0,.72,.232],[0,.93,.29],.016),bar([.045,.34,RZ],[.03,.62,.21],.011),bar([-.045,.34,RZ],[-.03,.62,.21],.011)]);
const guidon=()=>({m:join([bar([0,.78,-.37],[0,1.06,-.33],.017),bar([-.17,1.08,-.35],[.17,1.08,-.35],.013),bar([.17,1.08,-.35],[.29,1.09,-.18],.013),bar([-.17,1.08,-.35],[-.29,1.09,-.18],.013)]),n:join([bar([.255,1.087,-.23],[.30,1.09,-.10],.019),bar([-.255,1.087,-.23],[-.30,1.09,-.10],.019),box(.10,.03,.07,0,1.10,-.35,.4),bar([.20,1.075,-.33],[.30,1.07,-.20],.006),bar([-.20,1.075,-.33],[-.30,1.07,-.20],.006)])});
export function buildVelouse({scene,W,data,std,solidCyl}){
 const {topY}=W,list=data.list,g0=guidon(),mats={c:std('#ffffff',.42,.1,{side:THREE.DoubleSide}),n:std('#17181a',.8),m:std('#b9bdc0',.3,.85)};
 const geo={c:frame(),n:join([noir(),g0.n.clone()]),m:join([metal(),g0.m.clone()])};
 const pool=(g,m,n=MAX)=>{const o=new THREE.InstancedMesh(g,m,n);o.count=0;o.castShadow=o.receiveShadow=true;o.frustumCulled=false;scene.add(o);return o};
 const bi={c:pool(geo.c,mats.c),n:pool(geo.n,mats.n),m:pool(geo.m,mats.m)};bi.c.setColorAt(0,new THREE.Color);
 const dockG=join([box(.15,.72,.24,0,.36,0),box(.17,.05,.27,0,.74,.01,.18),box(.5,.02,.42,0,.01,.02)]),docks=pool(dockG,std('#3b3d42',.55,.35)),ledG=box(.05,.012,.05,0,.775,.0,.18),led=pool(ledG,new THREE.MeshBasicMaterial({color:'#ffffff'}));led.castShadow=false;led.setColorAt(0,new THREE.Color);
 const totG=join([box(.46,2.05,.13,0,1.02,0),box(.60,.03,.34,0,.015,0)]),tot=pool(totG,std('#2c2e33',.45,.3),60),bandG=box(.47,.34,.14,0,2.2,0),band=pool(bandG,std(ROSE,.5),60);
 // cap h : avant = (−sin h, −cos h) ; la borne est devant la roue avant, le vélo derrière elle
 const back=1.02;for(const s of list){s.b=s.d.map(([x,z])=>({x,z,y:topY(x,z),bx:x+Math.sin(s.h)*back,bz:z+Math.cos(s.h)*back,by:0,t:0}));for(const b of s.b)b.by=topY(b.bx,b.bz);const a=s.b[0],q=s.b.at(-1),l=Math.hypot(q.x-a.x,q.z-a.z)||1,ux=(q.x-a.x)/l,uz=(q.z-a.z)/l;s.tx=a.x-ux*1.1;s.tz=a.z-uz*1.1;s.ty=topY(s.tx,s.tz);
  s.cx=s.b.reduce((t,b)=>t+b.x,0)/s.b.length;s.cz=s.b.reduce((t,b)=>t+b.z,0)/s.b.length;fill(s);solidCyl(s.tx,s.ty+1.1,s.tz,.2,1.1,'metal');for(const b of s.b)solidCyl(b.x,b.y+.37,b.z,.13,.37,'metal')}
 // t : 0 borne libre, 1 mécanique, 2 électrique. Une borne non posée faute de place garde son vélo « hors vue »
 function fill(s){const n=s.b.length,vis=Math.min(n,s.m+s.e),e=s.m+s.e?Math.min(s.e,Math.round(vis*s.e/(s.m+s.e))):0;let k=0;const ord=s.b.map((_,i)=>i).sort((a,b)=>((a*7919+ +s.id*31)%101)-((b*7919+ +s.id*31)%101));for(const b of s.b)b.t=0;for(const i of ord){if(k>=vis)break;s.b[i].t=k<e?2:1;k++}}
 const loose=[],O=new THREE.Object3D,col={1:new THREE.Color(ROSE),2:new THREE.Color(ORANGE),0:new THREE.Color('#38c75a'),r:new THREE.Color('#ff3b2a')};let sig='';
 // panneau d'une station : nom, vélos disponibles, places libres
 const signs=Array.from({length:4},()=>{const c=document.createElement('canvas');c.width=512;c.height=256;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const o=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,fog:false,toneMapped:false}));o.scale.set(2.3,1.15,1);o.center.set(.5,0);o.visible=false;scene.add(o);return{c,t,o,k:''}});
 const hm=new Date(data.time*1000).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Paris'}),dm=new Date(data.time*1000).toLocaleDateString('fr-FR',{day:'numeric',month:'short',timeZone:'Europe/Paris'}),src=data.live?`Relevé en direct à ${hm}`:`Hors ligne, relevé du ${dm}`;
 const draw=(p,s)=>{const k=[s.id,s.m,s.e].join();if(p.k===k)return;p.k=k;const g=p.c.getContext('2d'),F='Archivo,"Segoe UI",sans-serif';g.clearRect(0,0,512,256);g.fillStyle='rgba(29,18,16,.88)';g.beginPath();g.roundRect(4,4,504,248,14);g.fill();g.fillStyle=ROSE;g.beginPath();g.roundRect(4,4,504,58,[14,14,0,0]);g.fill();g.fillStyle='#fff';g.textAlign='left';let z=27;do g.font=`700 ${z}px ${F}`;while(g.measureText('Vélouse · '+s.n).width>470&&--z>15);g.fillText('Vélouse · '+s.n,20,42);
  const n=s.m+s.e;g.font=`800 84px ${F}`;g.fillText(n,20,146);const w=g.measureText(n).width;g.font=`700 27px ${F}`;g.fillText(n>1?'vélos disponibles':n?'vélo disponible':'aucun vélo',34+w,112);g.font=`600 24px ${F}`;g.fillStyle='#ff9ccb';g.fillText(`${s.m} mécanique${s.m>1?'s':''}`,34+w,146);const mw=g.measureText(`${s.m} mécanique${s.m>1?'s':''}`).width;g.fillStyle='#ffb56b';g.fillText(`${s.e} électrique${s.e>1?'s':''}`,52+w+mw,146);g.fillStyle='#fff';g.fillText(`${Math.max(0,s.cap-n)} places libres sur ${s.cap}`,20,190);g.font=`500 20px ${F}`;g.fillStyle='#ffffffb0';g.fillText(src,20,228);p.t.needsUpdate=true};
 const put=(b,x,y,z,h,t,lean=0)=>{O.position.set(x,y,z);O.rotation.set(0,h,lean,'YXZ');O.scale.setScalar(1);O.updateMatrix();for(const k in bi)bi[k].setMatrixAt(b,O.matrix);bi.c.setColorAt(b,col[t])};
 const near=(c,force)=>{const L=list.map(s=>[Math.hypot(s.cx-c.x,s.cz-c.z),s]).filter(q=>q[0]<150).sort((a,b)=>a[0]-b[0]);const k=L.map(q=>q[1].id).join()+'|'+loose.length;
  if(k!==sig||force){sig=k;let n=0,d=0,t=0;for(const b of loose)if(n<MAX)put(n++,b.x,b.y,b.z,b.h,b.t,.16);for(const[,s]of L){if(d+s.b.length>MAX||t>=60)break;O.rotation.set(0,s.h,0,'YXZ');for(const b of s.b){O.position.set(b.x,b.y,b.z);O.updateMatrix();docks.setMatrixAt(d,O.matrix);led.setMatrixAt(d,O.matrix);led.setColorAt(d++,b.t?col[0]:col.r);if(b.t&&n<MAX)put(n++,b.bx,b.by,b.bz,s.h,b.t);O.rotation.set(0,s.h,0,'YXZ')}O.position.set(s.tx,s.ty,s.tz);O.updateMatrix();tot.setMatrixAt(t,O.matrix);band.setMatrixAt(t++,O.matrix)}
   const up=(o,n)=>{o.count=n;o.visible=n>0;o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true};for(const q in bi)up(bi[q],n);up(docks,d);up(led,d);up(tot,t);up(band,t)}
  signs.forEach((p,i)=>{const q=L[i],v=!!q&&q[0]<60&&Math.abs(c.y-q[1].ty)<40;p.o.visible=v;if(v){draw(p,q[1]);p.o.position.set(q[1].tx,q[1].ty+2.5,q[1].tz)}})};
 // ---- vélo conduit
 const ride=new THREE.Group,steer=new THREE.Group,rc=mats.c.clone();rc.onBeforeCompile=mats.c.onBeforeCompile;rc.customProgramCacheKey=mats.c.customProgramCacheKey;for(const[g,m]of[[frame(),rc],[noir(),mats.n],[metal(),mats.m]]){const o=new THREE.Mesh(g,m);o.castShadow=true;ride.add(o)}for(const[g,m]of[[g0.m,mats.m],[g0.n,mats.n]]){const o=new THREE.Mesh(g,m);o.castShadow=true;steer.add(o)}ride.add(steer);
 // le plus proche vélo à prendre / la plus proche borne libre
 const find=(p,R=2.1)=>{let r=null,d=R;for(const b of loose){const q=Math.hypot(b.x-p.x,b.z-p.z);if(q<d&&Math.abs(b.y-p.y)<2.2){d=q;r={b,t:b.t}}}for(const s of list){if(Math.hypot(s.cx-p.x,s.cz-p.z)>30)continue;for(const b of s.b)if(b.t){const q=Math.hypot((b.bx+b.x)/2-p.x,(b.bz+b.z)/2-p.z);if(q<d&&Math.abs(b.y-p.y)<2.2){d=q;r={s,b,t:b.t}}}}return r};
 const slot=(p,R=3)=>{let r=null,d=R;for(const s of list){if(Math.hypot(s.cx-p.x,s.cz-p.z)>30)continue;for(const b of s.b)if(!b.t){const q=Math.hypot(b.bx-p.x,b.bz-p.z);if(q<d&&Math.abs(b.y-p.y)<2.2){d=q;r={s,b}}}}return r};
 const count=(s,t,k)=>{if(t===2)s.e+=k;else s.m+=k};
 return{list,live:data.live,src,near,find,slot,ride,steer,loose,
  take(q){if(q.s){q.b.t=0;count(q.s,q.t,-1)}else loose.splice(loose.indexOf(q.b),1);rc.color.copy(col[q.t]);scene.add(ride);sig='';return{t:q.t,h:q.s?q.s.h:q.b.h}},
  give(q,t){q.b.t=t;count(q.s,t,1);scene.remove(ride);sig=''},
  leave(x,y,z,h,t){loose.push({x,y,z,h,t});scene.remove(ride);sig=''},
  hide(){scene.remove(ride);sig=''},
  map(g,X,Y,big,cx,cz,r){g.textAlign='center';for(const s of list){if(!big&&Math.max(Math.abs(s.cx-cx),Math.abs(s.cz-cz))>r)continue;const n=s.m+s.e,x=X(s.cx),y=Y(s.cz),q=big?9:10;g.fillStyle=n?ROSE:'#6b6470';g.strokeStyle='#fff';g.lineWidth=1.5;g.beginPath();g.arc(x,y,q,0,7);g.fill();g.stroke();g.fillStyle='#fff';g.font=`700 ${big?11:12}px Archivo,sans-serif`;g.fillText(n,x,y+4)}}}}
