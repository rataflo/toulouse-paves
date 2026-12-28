// Façades habillées de vraies photos (Wikimedia Commons, voir CREDITS.md), redressées par tools/photo-*.mjs
import * as THREE from 'three';import {patch} from './light.js';
const NAMES=['capitole','taur','sernin','nef','clocher','place','taur21','taur52','taur36'];
const GLOW={
 capitole:'float wb=smoothstep(.015,.07,diffuseColor.b-diffuseColor.r)*step(.27,vMapUv.y)*step(vMapUv.y,.62);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.74,.48)*uLamp*(.10+.13*smoothstep(.0,.35,vMapUv.y));totalEmissiveRadiance+=wb*vec3(1.,.55,.2)*.35*step(1.-uLit,h21(floor(vec2(vMapUv.x*25.,vMapUv.y*6.))));',
 taur:'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.66,.36)*uLamp*.10;',
 sernin:'float rs=1.-smoothstep(.066,.072,length((vMapUv-vec2(.527,.712))*vec2(1.,.743)));totalEmissiveRadiance+=diffuseColor.rgb*(vec3(1.,.66,.36)*uLamp*.13+rs*uLamp*.12);',
 clocher:'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.66,.36)*uLamp*.16;',nef:'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.66,.36)*uLamp*.05;',
 place:'{vec2 q=fract(vMapUv);float gw=smoothstep(.02,-.03,diffuseColor.r-diffuseColor.b)*step(q.y,.93);float id=h21(floor(vec2(vMapUv.x*4.,q.y*3.7))+floor(vWP.xz*.1));totalEmissiveRadiance+=gw*vec3(1.,.6,.27)*.5*(q.y<.35?uShop:step(1.-uLit,id));}',
 taur21:'totalEmissiveRadiance+=diffuseColor.rgb*uShop*1.1*step(vMapUv.y,.2);',taur52:'',taur36:''};
export async function loadPhotos(ltex){const T={};await Promise.all(NAMES.map(n=>ltex(`tex/${n}.webp`,true,['place','nef','clocher','taur36'].includes(n)).then(t=>{t.anisotropy=12;T[n]=t})));return T}
export function photoWalls({T,seg,fac,cf}){
 const nS=seg.length/9,B={},done=new Map;const bk=n=>B[n]||(B[n]={p:[],n:[],u:[]});
 const quad=(n,P,UV,N)=>{const b=bk(n);for(const i of[0,2,1,0,3,2]){b.p.push(...P[i]);b.n.push(...N);b.u.push(...UV[i])}};
 const near=(a,b,t)=>Math.abs(a-b)<t;const CW=cf.u1-cf.u0,CH=CW*1028/4096;
 // façade ouest de Saint-Sernin : axe sud → nord, vue de face
 const A=[-191.7,-366.4],E=[-173.3,-336.8],aL=Math.hypot(E[0]-A[0],E[1]-A[1]),ax=(E[0]-A[0])/aL,az=(E[1]-A[1])/aL;let run=0,pF=-9;
 for(let s=0;s<nS;s++){const[x0,z0,x1,z1,yb,t0,t1,u,F]=seg.subarray(s*9,s*9+9),f=F*10,H=fac[f+1],st=fac[f+2],fl=fac[f+7],gy=fac[f+8],L=Math.hypot(x1-x0,z1-z0)||1,nx=(z1-z0)/L,nz=-(x1-x0)/L,mx=(x0+x1)/2,mz=(z0+z1)/2,N=[nx,0,nz],party=!!(fl&4);
  const wall=(n,ua,ub,v0,v1a,v1b,ya=yb)=>quad(n,[[x0,ya,z0],[x1,ya,z1],[x1,v1b[0],z1],[x0,v1a[0],z0]],[[ua,v0],[ub,v0],[ub,v1b[1]],[ua,v1a[1]]],N);
  if(st===3&&mx<24.6&&mz<113){if(nx*cf.nx+nz*cf.nz>.25||fac[f]<2.7){const U=(x,z)=>1-((x-cf.ox)*cf.tx+(z-cf.oz)*cf.tz-cf.u0)/CW*1;const a=THREE.MathUtils.clamp(U(x0,z0),.001,.999),b=THREE.MathUtils.clamp(U(x1,z1),.001,.999),y=cf.gy+CH;wall('capitole',a,b,(yb-cf.gy)/CH,[y,1],[y,1]);done.set(s,2)}}
  else if(st===4&&near(mx,-79,1.6)&&near(mz,-66,7.4)&&nx<-.9){const h=14.6*1977/1024,g=gy,p=u/fac[f],q=(u+L)/fac[f];wall('taur',1-p,1-q,(yb-g)/h,[g+h,1],[g+h,1]);done.set(s,2)}
  else if(st===4&&mx>-196&&mx<-85&&mz>-425&&mz<-334){const pd=(mx-A[0])*az-(mz-A[1])*ax,W=(x,z)=>((x-A[0])*ax+(z-A[1])*az)/aL;
   if(Math.abs(pd)<4.5&&W(mx,mz)>-.02&&W(mx,mz)<1.03){const h=24.4,g=2.9,c=v=>THREE.MathUtils.clamp(v,.002,.998);wall('sernin',c(W(x0,z0)),c(W(x1,z1)),(yb-g)/h,[g+h,1],[g+h,1]);done.set(s,2)}
   else{if(F!==pF&&F!==pF+1)run=0;pF=F;const k=v=>(v-2.6)/19.9;wall('nef',run/4.7,(run+L)/4.7,k(yb),[t0,Math.min(1,k(t0))],[t1,Math.min(1,k(t1))]);run+=L;done.set(s,1)}}
  else if(!party&&H>9){const L0=fac[f],west=mx>-90&&mx<-58&&mz>-1&&mz<128&&nx>.9,north=nz>.9&&mz>-1&&mz<14&&mx>-82&&mx<25,south=nz<-.9&&mz>125&&mz<143&&mx>-87&&mx<12;
   if(H>13&&(west||north||south)){const n=Math.max(1,Math.round(L0/5.4)),k=n/2/L0;const cut=west?gy+5.2:yb,v=y=>Math.min(1,Math.max(0,(y-gy)/H));wall('place',u*k,(u+L)*k,v(cut),[t0,v(t0)*.999],[t1,v(t1)*.999],cut);done.set(s,west?3:1)}
   else{const pick=near(mx,-86,1.6)&&near(mz,-64,4.6)&&nx>.9?'taur21':near(mx,-105,1.6)&&near(mz,-214,3.2)&&nx<-.9?'taur52':near(mx,-89,2)&&near(mz,-143,10)&&nx<-.9?'taur36':null;
    if(pick){const m=pick==='taur36'?2:1,v=y=>Math.min(.999,Math.max(.001,(y-gy)/H));wall(pick,m-u/L0*m,m-(u+L)/L0*m,v(yb),[t0,v(t0)],[t1,v(t1)]);done.set(s,1)}}}}
 // relief du Capitole : chaque élément est un volume projeté depuis la même photo (repères en px sur 3848 × 966)
 {const PW=3848,PH=966,ry=[cf.nx,0,cf.nz],O=(u,y,d)=>[cf.ox+cf.tx*u+cf.nx*d,y,cf.oz+cf.tz*u+cf.nz*d];const sg=[...done.keys()].filter(s=>done.get(s)===2&&fac[seg[s*9+8]*10+2]===3);
  const off=u=>{let d=-99;for(const s of sg){const q=[0,2].map(k=>{const x=seg[s*9+k]-cf.ox,z=seg[s*9+k+1]-cf.oz;return[x*cf.tx+z*cf.tz,x*cf.nx+z*cf.nz]});const lo=Math.min(q[0][0],q[1][0]),hi=Math.max(q[0][0],q[1][0]);if(u>=lo-.02&&u<=hi+.02&&hi-lo>.05){const t=(u-q[0][0])/(q[1][0]-q[0][0]);d=Math.max(d,q[0][1]+(q[1][1]-q[0][1])*Math.min(1,Math.max(0,t)))}}return d<-90?0:d};
  const uw=x=>cf.u1-x/PW*CW,yw=y=>cf.gy+(PH-y)/PH*CH,uv=(x,y)=>[x/PW,1-y/PH];
  // profil : liste de [décalage x 0..1, saillie] ; sens photo gauche → droite = cf.t décroissant
  const rel=(x0,x1,y0,y1,dep,round=false,base=null)=>{const n=round?8:Math.max(1,Math.round((x1-x0)/40));const S=[];for(let i=0;i<=n;i++){const t=i/n,x=x0+(x1-x0)*t,b=base===null?off(uw(x)):base;S.push([x,b+(round?dep*Math.sqrt(Math.max(0,1-(t*2-1)**2)):dep)])}
   const add=(a,b,da,db,ya,yb,xa,xb)=>{const N=(()=>{const p=O(uw(a),0,da),q=O(uw(b),0,db),dx=q[0]-p[0],dz=q[2]-p[2],l=Math.hypot(dx,dz)||1;return[-dz/l,0,dx/l]})();quad('capitole',[O(uw(a),yw(yb),da),O(uw(b),yw(yb),db),O(uw(b),yw(ya),db),O(uw(a),yw(ya),da)],[uv(xa,yb),uv(xb,yb),uv(xb,ya),uv(xa,ya)],N)};
   for(let i=0;i<n;i++)add(S[i][0],S[i+1][0],S[i][1],S[i+1][1],y0,y1,S[i][0],S[i+1][0]);
   if(!round){const a=S[0],b=S[n],w=base===null?0:Math.min(0,off(uw(x0))-base);add(a[0],a[0]+.01,a[1]-dep+w,a[1],y0,y1,x0+1,x0+4);add(b[0]-.01,b[0],b[1],b[1]-dep+w,y0,y1,x1-4,x1-1)}
   for(const[yy,s]of[[y0,1],[y1,-1]])for(let i=0;i<n;i++){const a=S[i],b=S[i+1],da=a[1]-dep+(base===null?0:off(uw(a[0]))-base),db=b[1]-dep+(base===null?0:off(uw(b[0]))-base);if(round)continue;quad('capitole',[O(uw(a[0]),yw(yy),a[1]),O(uw(b[0]),yw(yy),b[1]),O(uw(b[0]),yw(yy),db),O(uw(a[0]),yw(yy),da)],[uv(a[0],yy+s*3),uv(b[0],yy+s*3),uv(b[0],yy+s*5),uv(a[0],yy+s*5)],[0,s,0])}};
  const R=1924;for(const[a,b]of[[45,100],[115,155],[258,305],[310,400],[538,598],[702,750],[855,902],[1005,1052],[1155,1202],[1305,1372],[1480,1528],[R+345,R+405],[R+515,R+588],[R+693,R+748],[R+848,R+902],[R+1000,R+1052],[R+1155,R+1205],[R+1307,R+1367],[R+1507,R+1590],[R+1598,R+1645],[R+1750,R+1805],[R+1808,R+1872]])rel(a,b,378,706,.28);
  rel(4,1510,303,331,.55);rel(R+382,PW-6,303,331,.55);rel(4,1510,360,378,.38);rel(R+382,PW-6,360,378,.38);rel(4,1822,704,719,.4);rel(R+62,PW-6,704,719,.4);
  const dm=Math.max(...[1600,1800,1924,2100,2250].map(x=>off(uw(x))));rel(1508,R+385,0,382,1.15,false,dm);for(const[a,b]of[[1530,1570],[1580,1622],[1735,1778],[1790,1833],[R+52,R+95],[R+105,R+148],[R+265,R+305],[R+318,R+358]])rel(a,b,381,668,1.05,true,dm);rel(1515,1838,667,706,1.12,false,dm);rel(R+45,R+375,667,706,1.12,false,dm);
  cf.clock={p:O(uw(1905),yw(440),off(uw(1905))+.12),r:.036*CW/3.848*1}}
 const mats={},mat=n=>mats[n]||(mats[n]=patch(new THREE.MeshStandardMaterial({map:T[n],alphaTest:.5,roughness:.86,side:THREE.DoubleSide}),{key:'photo_'+n,emissive:GLOW[n]||'',rough:'roughnessFactor=mix(.86,.5,uWet*.6);'}));
 const out=Object.entries(B).map(([n,b])=>{const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2));return[g,mat(n)]});
 // clocher de Saint-Sernin : 5 étages octogonaux, garde-corps à clochetons, flèche de pierre
 const tower=([x,z],y0,tiers,spire)=>{const p=[],n=[],uv=[];let y=y0;const ring=(ra,rb,ya,yb,row,k0=0,k1=1)=>{for(let i=0;i<8;i++){const a=i*Math.PI/4-Math.PI/8,b=a+Math.PI/4,m=a+Math.PI/8;const P=[[x+Math.sin(a)*ra,ya,z+Math.cos(a)*ra],[x+Math.sin(b)*ra,ya,z+Math.cos(b)*ra],[x+Math.sin(b)*rb,yb,z+Math.cos(b)*rb],[x+Math.sin(a)*rb,yb,z+Math.cos(a)*rb]];const q=(ra-rb)/2,W=(1-Math.min(1,rb/ra))/2,V=[(row+.004+k0*.992)/7,(row+.004+k1*.992)/7],U=[[.01,V[0]],[.99,V[0]],[.99-W,V[1]],[.01+W,V[1]]];const sl=Math.atan2(ra-rb,yb-ya||.001);for(const j of[0,1,2,0,2,3]){p.push(...P[j]);n.push(Math.sin(m)*Math.cos(sl),Math.sin(sl),Math.cos(m)*Math.cos(sl));uv.push(...U[j])}}};
  tiers.forEach(([h,r],i)=>{ring(r,r,y,y+h,i);ring(r+.28,r+.28,y+h-.28,y+h,i,.95,1);ring(r,r+.28,y+h-.42,y+h-.28,i,.94,.96);const r2=tiers[i+1]?.[1]??r-.5;ring(r+.28,r2,y+h,y+h+.12,i,.95,1);y+=h});const R=tiers.at(-1)[1];ring(R+.1,R+.1,y-.9,y+1.7,5);ring(R-.25,R-.25,y,y+1.7,5);ring(R*.78,.2,y,y+spire,6);
  const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));return{g,m:mat('clocher'),y,R}};
 done.by=Object.keys(B);return{done,out,tower}}
