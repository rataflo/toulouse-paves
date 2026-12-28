// IGN BD TOPO + LiDAR HD + OSM → géométrie compacte de l'hypercentre (repère local : x=est, z=sud, mètres)
import fs from 'fs';import proj4 from 'proj4';import cdt2d from 'cdt2d';import cleanPSLG from 'clean-pslg';import sharp from 'sharp';
proj4.defs('L93','+proj=lcc +lat_0=46.5 +lon_0=3 +lat_1=49 +lat_2=44 +x_0=700000 +y_0=6600000 +ellps=GRS80 +units=m +no_defs');
const {cx,cy,X0,Z0,S}=JSON.parse(fs.readFileSync('data-raw/frame.json'));const TOUR=[816.8,-570.1],BASE=140,X1=X0+S,Z1=Z0+S;const inb=(x,z,m)=>x>X0+m&&x<X1-m&&z>Z0+m&&z<Z1-m;const T0=Date.now(),tick=n=>console.log(((Date.now()-T0)/1000).toFixed(1)+'s',n);
const ll=proj4('WGS84','L93');const P=g=>{const p=ll.forward([g.lon,g.lat]);return[p[0]-cx,cy-p[1]]};
const f32=f=>{const b=fs.readFileSync(f);return new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))};
const mns=f32('data-raw/mns.bil'),mnt=f32('data-raw/mnt.bil');
const cl=(v,a,b)=>Math.min(b,Math.max(a,v));
const samp=(a,n)=>(x,z)=>{const s=n/S,u=cl((x-X0)*s-.5,0,n-1.001),v=cl((z-Z0)*s-.5,0,n-1.001),i=u|0,j=v|0,f=u-i,g=v-j;return(a[j*n+i]*(1-f)+a[j*n+i+1]*f)*(1-g)+(a[(j+1)*n+i]*(1-f)+a[(j+1)*n+i+1]*f)*g};
const ground=samp(mnt,S);
// médiane 3×3 du MNS (retire antennes / souches)
const med=new Float32Array(mns.length);{const n=2*S,w=new Float32Array(9);med.set(mns);for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){let k=0;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const v=mns[(j+b)*n+i+a];let q=k++;while(q>0&&w[q-1]>v){w[q]=w[q-1];q--}w[q]=v}med[j*n+i]=w[4]}}
tick('médiane');const surf=samp(med,2*S);
const osm=JSON.parse(fs.readFileSync('data-raw/osm2.json')).elements;
const bat=JSON.parse(fs.readFileSync('data-raw/bat.json'));
const rnd=(s=>()=>((s=Math.imul(s^s>>>15,1|s)+0x6D2B79F5|0,((s^s>>>14)>>>0)/4294967296)))(31);
const hash=(a,b=0)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
const inRing=(r,x,z)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>z)!=(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const inPoly=(p,x,z)=>inRing(p[0],x,z)&&!p.slice(1).some(r=>inRing(r,x,z));
const area=r=>{let s=0;for(let i=0,j=r.length-1;i<r.length;j=i++)s+=r[j][0]*r[i][1]-r[i][0]*r[j][1];return s/2};
// ---------- bâtiments
const B=[];for(const f of bat){const p=f.properties;if(p.etat_de_l_objet&&p.etat_de_l_objet!=='En service')continue;for(const poly of f.geometry.coordinates){
 const rings=poly.map(r=>{let q=r.slice(0,-1).map(c=>[c[0]-cx,cy-c[1]]);q=q.filter((c,i)=>{const d=q[(i+1)%q.length];return Math.hypot(c[0]-d[0],c[1]-d[1])>.06});return q}).filter(r=>r.length>2);
 if(!rings.length||Math.abs(area(rings[0]))<6)continue;
 // emprise de la future tour Occitanie (ancien tri postal) : parcelle dégagée
 {const c=rings[0].reduce((a,p)=>[a[0]+p[0]/rings[0].length,a[1]+p[1]/rings[0].length],[0,0]);if(Math.hypot(c[0]-TOUR[0],c[1]-TOUR[1])<34||inRing(rings[0],...TOUR)){console.log('parcelle de la tour : bâtiment retiré',c.map(v=>v|0),area(rings[0])|0);continue}}
 // extérieur orienté pour que la normale sortante soit (dz,-dx)
 rings.forEach((r,i)=>{if((area(r)>0)!==(i===0))r.reverse()});
 B.push({rings,p,id:B.length})}}
// raster 0.5 m : id de bâtiment
const N=S*2,ras=new Int32Array(N*N).fill(-1);
for(const b of B){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const c of b.rings[0]){x0=Math.min(x0,c[0]);x1=Math.max(x1,c[0]);z0=Math.min(z0,c[1]);z1=Math.max(z1,c[1])}b.bb=[x0,z0,x1,z1];
 for(let j=Math.max(0,(z0-Z0)*2|0);j<=Math.min(N-1,(z1-Z0)*2);j++){const z=(j+.5)/2+Z0,xs=[];for(const g of b.rings)for(let i=0,k=g.length-1;i<g.length;k=i++){const a=g[i],c=g[k];if((a[1]>z)!==(c[1]>z))xs.push((c[0]-a[0])*(z-a[1])/(c[1]-a[1])+a[0])}xs.sort((a,b)=>a-b);
  for(let q=0;q+1<xs.length;q+=2)for(let i=Math.max(0,Math.ceil((xs[q]-X0)*2-.5));i<=Math.min(N-1,Math.floor((xs[q+1]-X0)*2-.5));i++)ras[j*N+i]=b.id}}
tick('raster');
const at=(x,z)=>{const i=(x-X0)*2|0,j=(z-Z0)*2|0;return i<0||j<0||i>=N||j>=N?-2:ras[j*N+i]};
// ---------- eau et ponts
const WAT=[];const addW=(rs,name)=>{const rr=rs.filter(r=>r.length>2);if(rr.length)WAT.push({rings:rr,name})};
for(const f of JSON.parse(fs.readFileSync('data-raw/surface_hydrographique.json'))){const g=f.geometry,ps=g.type==='Polygon'?[g.coordinates]:g.coordinates;for(const po of ps)addW(po.map(r=>r.map(c=>[c[0]-cx,cy-c[1]])),'bdtopo')}
const wlev=new Float32Array(N*N).fill(-1e3);
for(const w of WAT){const v=[],cells=[];let z0=1e9,z1=-1e9;for(const g of w.rings)for(const c of g){z0=Math.min(z0,c[1]);z1=Math.max(z1,c[1])}
 for(let j=Math.max(0,(z0-Z0)*2|0);j<=Math.min(N-1,(z1-Z0)*2);j++){const z=(j+.5)/2+Z0,xs=[];for(const g of w.rings)for(let i=0,k=g.length-1;i<g.length;k=i++){const a=g[i],c=g[k];if((a[1]>z)!==(c[1]>z))xs.push((c[0]-a[0])*(z-a[1])/(c[1]-a[1])+a[0])}xs.sort((a,b)=>a-b);
  for(let q=0;q+1<xs.length;q+=2)for(let i=Math.max(0,Math.ceil((xs[q]-X0)*2-.5));i<=Math.min(N-1,Math.floor((xs[q+1]-X0)*2-.5));i++){cells.push(j*N+i);if((i+j*7)%23===0)v.push(ground((i+.5)/2+X0,z))}}
 if(!v.length)continue;v.sort((a,b)=>a-b);w.lev=v[v.length*.4|0];console.log('eau',(cells.length/4|0)+' m²','niveau',w.lev.toFixed(1),'p10',v[v.length*.1|0].toFixed(1),'p90',v[v.length*.9|0].toFixed(1));for(const c of cells)wlev[c]=w.lev}
const BR=[],deck=new Uint8Array(N*N);
for(const e of osm)if(e.type==='way'&&e.tags?.man_made==='bridge'&&e.geometry){const po=e.geometry.map(P);if(!po.some(p=>inb(p[0],p[1],0)))continue;let ox=0,oz=0;const q=po.slice(1);for(const p of q){ox+=p[0]/q.length;oz+=p[1]/q.length}
 let best=[0,1,0];for(let a=0;a<180;a++){const c=Math.cos(a/57.2958),d=Math.sin(a/57.2958);let lo=1e9,hi=-1e9;for(const p of q){const t=(p[0]-ox)*c+(p[1]-oz)*d;lo=Math.min(lo,t);hi=Math.max(hi,t)}if(hi-lo>best[0])best=[hi-lo,c,d,lo,hi]}
 let[L,ax,az,lo,hi]=best;const st=2,sec=[];let n=Math.max(2,Math.ceil(L/st)+1);for(let i=0;i<n;i++){const t=lo+Math.min(L-.02,Math.max(.02,i*L/(n-1))),px=ox+ax*t,pz=oz+az*t;const xs=[];for(let k=1;k<po.length;k++){const a=po[k-1],b=po[k],ta=(a[0]-px)*ax+(a[1]-pz)*az,tb=(b[0]-px)*ax+(b[1]-pz)*az;if((ta>0)!==(tb>0)){const f=ta/(ta-tb),x=a[0]+(b[0]-a[0])*f-px,z=a[1]+(b[1]-a[1])*f-pz;xs.push(-x*az+z*ax)}}xs.sort((a,b)=>a-b);if(xs.length<2){xs.length=0;xs.push(-1,1)}
  const h=[];for(let u=xs[0]+1;u<xs.at(-1)-1;u+=.5)for(const dt of[-1,0,1])h.push(surf(px-az*u+ax*dt,pz+ax*u+az*dt));h.sort((a,b)=>a-b);sec.push([t,xs[0],xs.at(-1),h.length?h[h.length*.35|0]:surf(px,pz)])}
 // grands ponts : l'axe trouvé suit la diagonale du contour ; on le recale sur la ligne médiane,
 // puis on prolonge le tablier selon le LiDAR jusqu'à la terre ferme (viaducs d'accès absents d'OSM)
 if(/^Pont (Neuf|Saint-Pierre)$/.test(e.tags.name||'')){const md=a=>a.sort((p,q)=>p-q)[a.length>>1],wd=sec.map(q=>q[2]-q[1]).sort((p,q)=>p-q),mw=wd[wd.length*.3|0],ok=sec.filter(q=>Math.abs(q[2]-q[1]-mw)<mw*.15),sl=[];
  for(let i=0;i<ok.length;i++)for(let j=i+(ok.length>>1);j<ok.length;j++)sl.push((ok[j][1]+ok[j][2]-ok[i][1]-ok[i][2])/2/(ok[j][0]-ok[i][0]));
  const k=md(sl),c=md(ok.map(q=>(q[1]+q[2])/2-k*q[0])),H=Math.hypot(1,k),w=mw/H/2;ox-=az*c;oz+=ax*c;[ax,az]=[(ax-az*k)/H,(az+ax*k)/H];
  const at2=(t,u)=>[ox+ax*t-az*u,oz+az*t+ax*u],land=t=>[-.6,0,.6].every(f=>{const q=at2(t,f*w);return surf(...q)-ground(...q)<.6}),yc=t=>md([-.4,-.2,0,.2,.4].map(f=>surf(...at2(t,f*w))));
  const end=(t,d)=>{for(let i=0;i<70&&!land(t);i++){if(Math.abs(yc(t+d)-yc(t))>1.2)break;t+=d}return t};
  lo=end(ok[0][0]*H,-1);hi=end(ok.at(-1)[0]*H,1);L=hi-lo;n=Math.ceil(L/st)+1;sec.length=0;for(let i=0;i<n;i++){const t=lo+L*i/(n-1),h=[];for(let u=-w+1;u<w-1;u+=.5)for(const dt of[-1,0,1])h.push(surf(...at2(t+dt,u)));h.sort((a,b)=>a-b);sec.push([t,-w,w,h[h.length*.35|0]])}}
 // profil lissé
 const ys=sec.map(q=>q[3]);const m1=ys.map((_,i)=>{const w=ys.slice(Math.max(0,i-4),i+5).sort((a,b)=>a-b);return w[w.length>>1]});sec.forEach((q,i)=>{const w=m1.slice(Math.max(0,i-4),i+5);q[3]=w.reduce((a,b)=>a+b,0)/w.length});
 const id=BR.length;BR.push({n:e.tags.name||'',o:[ox,oz],a:[ax,az],sec});for(let j=0;j<sec.length-1;j++)for(let k=0;k<=L/(n-1)*3;k++){const f=k/(L/(n-1)*3),A=sec[j],B=sec[j+1],t=A[0]+(B[0]-A[0])*f,u0=A[1]+(B[1]-A[1])*f,u1=A[2]+(B[2]-A[2])*f;for(let u=u0+.2;u<u1-.2;u+=.3){const i=(ox+ax*t-az*u-X0)*2|0,jj=(oz+az*t+ax*u-Z0)*2|0;if(i>=0&&jj>=0&&i<N&&jj<N)deck[jj*N+i]=id+1}}
 console.log('pont',e.tags.name||'?',L.toFixed(0)+' m','larg',(sec[n>>1][2]-sec[n>>1][1]).toFixed(1),'alt',sec[0][3].toFixed(1),sec[n>>1][3].toFixed(1),sec[n-1][3].toFixed(1))}
const cellAt=(x,z)=>{const i=(x-X0)*2|0,j=(z-Z0)*2|0;return i<0||j<0||i>=N||j>=N?-1:j*N+i};const wet=(x,z)=>{const c=cellAt(x,z);return c>=0&&wlev[c]>-900&&!deck[c]};
tick('eau et ponts');
// ---------- voies
const under=t=>(+t.layer<0)||t.tunnel&&t.tunnel!=='building_passage'||t.indoor==='yes'||/^-/.test(t.level||'')||t.location==='underground';
const ways=osm.filter(e=>e.type==='way'&&e.tags?.highway&&e.geometry&&!under(e.tags)).map(e=>({t:e.tags,g:e.geometry.map(P)}));
const streets=ways.filter(w=>/^(primary|secondary|tertiary|residential|living_street|pedestrian|unclassified)$/.test(w.t.highway));
const streetAt=new Uint8Array(N*N); // 1 = visible d'une rue
{const mark=(x,z)=>{for(let j=-24;j<=24;j++)for(let i=-24;i<=24;i++){if(i*i+j*j>576)continue;const a=((x-X0)*2|0)+i,b=((z-Z0)*2|0)+j;if(a>=0&&b>=0&&a<N&&b<N)streetAt[b*N+a]=1}};
 for(const w of streets){for(let i=1;i<w.g.length;i++){const[a,b]=[w.g[i-1],w.g[i]],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(L/4)||1;for(let k=0;k<=n;k++)mark(a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n)}}}
const cell=(A,x,z)=>{const i=(x-X0)*2|0,j=(z-Z0)*2|0;return i<0||j<0||i>=N||j>=N?0:A[j*N+i]};
const rings=e=>e.type==='way'?[e.geometry.map(P)]:(e.members||[]).filter(m=>m.role==='outer'&&m.geometry).map(m=>m.geometry.map(P));
const capB=osm.filter(e=>e.tags?.name==='Capitole'&&e.tags.building).flatMap(rings).sort((a,b)=>Math.abs(area(b))-Math.abs(area(a)))[0];
const capSq=osm.filter(e=>e.tags?.name==='Place du Capitole'&&(e.tags.place||e.tags.highway)).flatMap(rings).sort((a,b)=>Math.abs(area(b))-Math.abs(area(a)))[0];
const churches=osm.filter(e=>e.tags&&(/church|chapel/.test(e.tags.building||'')||/Donjon du Cap/.test(e.tags.name||''))&&e.tags.name).flatMap(rings);
const brickB=osm.filter(e=>/Hôtel-Dieu|Grave|Daurade|Château d'eau/.test(e.tags?.name||'')&&(e.tags.building||e.tags.amenity==='hospital')).flatMap(rings);
console.log('capitole',!!capB,'place',!!capSq,'églises',churches.length);
// ---------- façades & toits
const seg=[],fac=[],rv=[],ri=[],rc=[];const balc=[];
for(const b of B){const[x0,z0,x1,z1]=b.bb;const pr=b.p;
 let ix=0,iz=0,nn=0;const hs=[];const big=(x1-x0)*(z1-z0)>40;for(let x=x0+.5;x<x1;x+=1)for(let z=z0+.5;z<z1;z+=1)if(big?at(x,z)===b.id:inPoly(b.rings,x,z)){ix+=x;iz+=z;nn++;hs.push(surf(x,z))}
 if(!nn)continue;ix/=nn;iz/=nn;hs.sort((a,b)=>a-b);
 const gmin=Math.min(...b.rings[0].map(c=>ground(c[0],c[1])));
 const isCap=capB&&inRing(capB,ix,iz),isCh=pr.nature==='Eglise'||pr.nature==='Tour, donjon'||churches.some(r=>inRing(r,ix,iz));
 // égout : hauteurs juste à l'intérieur du contour
 const inner=(a,b2,t)=>{const x=a[0]+(b2[0]-a[0])*t,z=a[1]+(b2[1]-a[1])*t,L=Math.hypot(b2[0]-a[0],b2[1]-a[1])||1,nx=(b2[1]-a[1])/L,nz=-(b2[0]-a[0])/L;return[x,z,nx,nz,Math.min(surf(x-nx*.9,z-nz*.9),surf(x-nx*1.5,z-nz*1.5))]};
 const eh=[];for(const r of b.rings)for(let i=0;i<r.length;i++){const a=r[i],c=r[(i+1)%r.length],L=Math.hypot(c[0]-a[0],c[1]-a[1]);for(let d=.5;d<L;d+=1)eh.push(inner(a,c,d/L)[4])}
 eh.sort((a,b)=>a-b);let eave=eh.length?eh[eh.length*.45|0]:gmin+8;
 if(pr.altitude_minimale_toit&&Math.abs(pr.altitude_minimale_toit-eave)>5)eave=(eave+pr.altitude_minimale_toit)/2;
 if(eave-gmin<2.6){eave=pr.hauteur?gmin+Math.max(2.6,pr.hauteur*.9):gmin+2.8}
 const top=isCh||isCap?hs[hs.length-1]:Math.min(hs[hs.length*.995|0],(pr.altitude_maximale_toit||1e3)+1.5,eave+9);
 b.eave=eave;
 const year=+(pr.date_d_apparition||'0').slice(0,4),mat=pr.materiaux_des_murs||'';const h0=hash(b.id,1);
 let style=isCap?3:isCh?4:year>1955&&/[35]/.test(mat[0]||'')||year>1965&&year<2000&&h0<.6?5:/4/.test(mat)?(h0<.62?0:1):/^1/.test(mat)?2:h0<.55?0:h0<.88?1:2;if(!isCh&&(brickB.some(r=>inRing(r,ix,iz))||Math.hypot(ix+578,iz-578)<85||Math.hypot(ix+933,iz-522)<110))style=0;
 b.style=style;const flat=!isCh&&!isCap&&(style===5||eave-gmin>20); // immeubles récents ou hauts : acrotère net, sans bords affaissés
 // arêtes densifiées, hauteur d'égout par sommet
 const pts=[],edges=[],ptH=[];const addP=(x,z,h)=>{pts.push([x,z]);ptH.push(h);return pts.length-1};
 for(const r of b.rings){const n=r.length;
  const vh=(x,z,nx,nz)=>{let h=Math.min(surf(x-nx*.9,z-nz*.9),surf(x-nx*1.5,z-nz*1.5));if(Math.abs(h-eave)<(isCh?0.8:3.6)||h<gmin+2.5||flat&&h<eave)h=eave;return cl(h,gmin+2.5,Math.max(top,eave))};
  // facades = suites d'arêtes presque colinéaires
  const dir=i=>{const a=r[i%n],c=r[(i+1)%n];return Math.atan2(c[1]-a[1],c[0]-a[0])};const len=i=>{const a=r[i%n],c=r[(i+1)%n];return Math.hypot(c[0]-a[0],c[1]-a[1])};
  const brk=i=>{let d=Math.abs(dir(i%n)-dir((i+n-1)%n));if(d>Math.PI)d=2*Math.PI-d;return d>.2};
  let st=0;for(let i=0;i<n;i++)if(brk(i)){st=i;break}
  let i=0;const first=pts.length;let nodes=[];
  while(i<n){let k=i+1;while(k<n&&!brk((st+k)%n))k++;
   // séquence i..k-1 ; découpe selon mitoyenneté
   let u=0,run=null;const flush=()=>{if(!run)return;finish(run);run=null};
   for(let e=i;e<k;e++){const a=r[(st+e)%n],c=r[(st+e+1)%n],L=len((st+e)%n),nx=(c[1]-a[1])/L,nz=-(c[0]-a[0])/L,m=Math.max(1,Math.ceil(L/3));
    for(let q=0;q<m;q++){const pa=[a[0]+(c[0]-a[0])*q/m,a[1]+(c[1]-a[1])*q/m],pb=[a[0]+(c[0]-a[0])*(q+1)/m,a[1]+(c[1]-a[1])*(q+1)/m];
     nodes.push([pa[0],pa[1],nx,nz]);
     const mx=(pa[0]+pb[0])/2,mz=(pa[1]+pb[1])/2;const o=at(mx+nx*.7,mz+nz*.7);const party=o>=0&&o!==b.id;
     if(run&&run.party!==party)flush();
     if(!run)run={party,s:[],L:0,nx,nz,o};
     run.s.push([pa,pb,nx,nz,L/m]);run.L+=L/m}}
   flush();i=k}
  function finish(run){const F=fac.length;const mid=run.s[run.s.length>>1];const mx=(mid[0][0]+mid[1][0])/2,mz=(mid[0][1]+mid[1][1])/2;
   const gy=Math.min(...run.s.map(q=>Math.min(ground(q[0][0]+q[2]*.6,q[0][1]+q[3]*.6),ground(q[1][0]+q[2]*.6,q[1][1]+q[3]*.6))));
   let y1=eave;const Hh=y1-gy;let open=0;for(let d=1.5;d<7;d+=1)if(at(mx+run.nx*d,mz+run.nz*d)<0)open++;
   const street=!run.party&&open>=4&&cell(streetAt,mx+run.nx*3,mz+run.nz*3);
   const s0=hash(b.id,3);let stl=style;
   // arcades de la place du Capitole (côté ouest)
   if(capSq&&style!==3&&run.L>10&&run.nx>.8&&mx>-75&&mx<-40&&mz>5&&mz<125)stl=6;
   const shop=street&&run.L>4&&Hh>6&&(stl<3||stl===5||stl===6)&&hash(b.id,7)<.72?1:0;
   let g,fh,n,bw;
   if(stl===3){g=5.4;n=2;fh=(Hh-g)/2;bw=5.3}
   else if(stl===4){g=0;n=1;fh=Hh;bw=5.5}
   else{g=Hh<5?Hh:shop?4.1+s0*.5:3.5+s0*.5;const w=(stl===2?3.6:stl===5?2.9:3.25)+s0*.25;n=Hh<5?0:Math.max(1,Math.round((Hh-g)/w));fh=n?(Hh-g)/n:0;bw=(stl===5?3:2.5)+hash(b.id,5)*.9}
   if(stl===6){g=5.2;n=Math.max(1,Math.round((Hh-g)/3.6));fh=(Hh-g)/n;bw=4.3}
   const blank=run.party||run.L<(stl===4?4:1.7)||Hh<2.4;const nb=blank?0:Math.max(1,Math.round(run.L/bw));
   fac.push([run.L,Hh,stl,hash(b.id,11),g,n,nb,(shop?1:0)|(street?2:0)|(run.party?4:0),gy,b.id]);
   let u=0;for(const q of run.s){const yb=Math.min(ground(...q[0]),ground(...q[1]),gy)-.6;let yb2=yb;if(run.party&&run.o>=0&&B[run.o].eave)yb2=Math.max(yb,Math.min(B[run.o].eave,y1)-4);
    seg.push([q[0][0],q[0][1],q[1][0],q[1][1],yb2,vh(q[0][0],q[0][1],q[2],q[3]),vh(q[1][0],q[1][1],q[2],q[3]),u,F]);u+=q[4]}
   // balcons
   if(street&&nb&&n>=2&&(stl===2||stl===0||stl===1)&&run.L>5){const bay=run.L/nb,cont=stl===2&&s0<.5;for(let fl=0;fl<Math.min(n-1,3);fl++){if(hash(b.id,20+fl)<(stl===2?.35:.6))continue;
     const put=(uc,w)=>{let acc=0;for(const q of run.s){if(uc<=acc+q[4]+1e-6){const t=(uc-acc)/q[4];balc.push([q[0][0]+(q[1][0]-q[0][0])*t,gy+g+fl*fh,q[0][1]+(q[1][1]-q[0][1])*t,Math.atan2(q[2],q[3]),w]);return}acc+=q[4]}};
     if(cont&&fl===0&&run.s.length*3>=run.L-3&&run.s.every(q=>q[2]*run.nx+q[3]*run.nz>.995))put(run.L/2,run.L-1);else for(let c=0;c<nb;c++)put((c+.5)*bay,1.5)}}}
  // toit : contour
  const base=pts.length;nodes.forEach(o=>addP(o[0],o[1],vh(o[0],o[1],o[2],o[3])));for(let q=0;q<nodes.length;q++)edges.push([base+q,base+(q+1)%nodes.length])}
 const nb=pts.length;const step=isCh?1.2:2;
 for(let x=Math.ceil(x0/step)*step;x<x1;x+=step)for(let z=Math.ceil(z0/step)*step;z<z1;z+=step){if(at(x,z)!==b.id)continue;let ok=true;for(let e=0;e<edges.length&&ok;e++){const a=pts[edges[e][0]],c=pts[edges[e][1]],dx=c[0]-a[0],dz=c[1]-a[1],t=cl(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);if(Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)<.8)ok=false}
  if(ok)addP(x,z,cl(surf(x,z),flat?Math.min(eave,top)-.4:gmin+2.5,Math.max(top,eave)))}
 let tri=[];const pp=pts.map(p=>p.slice()),ee=edges.map(e=>e.slice());try{cleanPSLG(pp,ee);tri=cdt2d(pp,ee,{exterior:false})}catch(e){console.log('cdt',b.id,e.message)}
 // après nettoyage les indices peuvent changer : hauteur du point source le plus proche
 const key=p=>Math.round(p[0]*50)+','+Math.round(p[1]*50),mp=new Map(pts.map((p,i)=>[key(p),ptH[i]]));
 const o=rv.length;for(const p of pp){let h=mp.get(key(p));if(h===undefined){let bd=1e9;pts.forEach((q,i)=>{const d=(q[0]-p[0])**2+(q[1]-p[1])**2;if(d<bd){bd=d;h=ptH[i]}})}rv.push([p[0],h,p[1]])}
 for(const t of tri){const[a,c,d]=t.map(i=>pp[i]);const s=(c[0]-a[0])*(d[1]-a[1])-(c[1]-a[1])*(d[0]-a[0]);if(Math.abs(s)<1e-6)continue;ri.push(o+t[0],o+(s>0?t[2]:t[1]),o+(s>0?t[1]:t[2]))}
}
console.log('bâtiments',B.length,'façades',fac.length,'segments',seg.length,'toit v/t',rv.length,ri.length/3,'balcons',balc.length);
// ---------- masque de marche
tick('bâtiments');
const wall=osm.filter(e=>e.type==='way'&&e.geometry&&/^(wall|fence|retaining_wall|hedge)$/.test(e.tags?.barrier||'')&&!under(e.tags)).map(e=>({k:e.tags.barrier,h:Math.min(3,parseFloat(e.tags.height)||(/wall/.test(e.tags.barrier)?2:1.2)),g:e.geometry.map(P)}));
const gates=osm.filter(e=>e.type==='node'&&/gate|entrance/.test(e.tags?.barrier||'')).map(P);
const solid=new Uint8Array(N*N);for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){let s=0;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)if(ras[(j+b)*N+i+a]>=0)s=1;const c0=j*N+i;if(wlev[c0]>-900&&!deck[c0])s=1;solid[c0]=s}
const walls=[];for(const w of wall)for(let i=1;i<w.g.length;i++){const a=w.g[i-1],b=w.g[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);const m=Math.max(1,Math.ceil(L/3));for(let q=0;q<m;q++){const p=[a[0]+(b[0]-a[0])*q/m,a[1]+(b[1]-a[1])*q/m],r=[a[0]+(b[0]-a[0])*(q+1)/m,a[1]+(b[1]-a[1])*(q+1)/m],c=[(p[0]+r[0])/2,(p[1]+r[1])/2];
 if(!inb(c[0],c[1],8)||at(...c)>=0||gates.some(g=>Math.hypot(g[0]-c[0],g[1]-c[1])<2.4))continue;
 walls.push([...p,...r,w.h,/wall/.test(w.k)?0:1]);for(let t=0;t<=1;t+=.1){const i=(p[0]+(r[0]-p[0])*t-X0)*2|0,j=(p[1]+(r[1]-p[1])*t-Z0)*2|0;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)solid[(j+b)*N+i+a]=1}}}
const spawn=[-43,69.5];const reach=new Uint8Array(N*N);{const q=[((spawn[1]-Z0)*2|0)*N+((spawn[0]-X0)*2|0)];reach[q[0]]=1;while(q.length){const c=q.pop(),i=c%N,j=c/N|0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=i+a,y=j+b;if(x<30||y<30||x>=N-30||y>=N-30)continue;const k=y*N+x;if(!solid[k]&&!reach[k]){reach[k]=1;q.push(k)}}}}
console.log('accessible m²',reach.reduce((a,b)=>a+b,0)/4);
const free=(x,z)=>cell(reach,x,z);
// ---------- lampadaires
tick('accès');const parks=osm.filter(e=>/^(park|garden)$/.test(e.tags?.leisure||'')&&(e.geometry||e.members)).flatMap(rings);
const lamps=[];const addLamp=(x,z)=>{if(!inb(x,z,10)||wet(x,z)||lamps.some(l=>Math.hypot(l[0]-x,l[1]-z)<15))return;
 let best=null;for(let a=0;a<32;a++){const dx=Math.cos(a/16*Math.PI),dz=Math.sin(a/16*Math.PI);for(let d=0;d<6.5;d+=.25)if(at(x+dx*d,z+dz*d)>=0){if(!best||d<best[0])best=[d,dx,dz];break}}
 if(best){const wx=x+best[1]*(best[0]-.25),wz=z+best[2]*(best[0]-.25);if(at(wx-best[1]*.6,wz-best[2]*.6)<0){lamps.push([wx-best[1]*.55,wz-best[2]*.55,Math.atan2(-best[1],-best[2]),1]);return}}
 if(at(x,z)<0)lamps.push([x,z,rnd()*6.28,0])};
osm.filter(e=>e.type==='node'&&e.tags?.highway==='street_lamp').map(P).forEach(p=>addLamp(...p));const nl=lamps.length;
for(let z=14;z<=114;z+=20)for(const x of[-52+(z-14)*.12,-22+(z-14)*.12,6+(z-14)*.12]){if(x>-30&&x<0&&z>20&&z<110)continue;if(at(x,z)<0)lamps.push([x,z,0,2])}
for(const w of streets){let acc=10;for(let i=1;i<w.g.length;i++){const a=w.g[i-1],b=w.g[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!L)continue;while(acc<L){const t=acc/L,wide=/primary|resid/.test(w.t.highway)?4.2:0;addLamp(a[0]+(b[0]-a[0])*t+(b[1]-a[1])/L*wide,a[1]+(b[1]-a[1])*t-(b[0]-a[0])/L*wide);acc+=23}acc-=L}}
for(const w of ways)if(/footway|path/.test(w.t.highway)&&parks.some(g=>inRing(g,...w.g[w.g.length>>1]))){let acc=8;for(let i=1;i<w.g.length;i++){const a=w.g[i-1],b=w.g[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!L)continue;while(acc<L){addLamp(a[0]+(b[0]-a[0])*acc/L+(b[1]-a[1])/L*1.6,a[1]+(b[1]-a[1])*acc/L-(b[0]-a[0])/L*1.6);acc+=27}acc-=L}}
console.log('lampes OSM',nl,'total',lamps.length);
// ---------- arbres
const ever=/Cedrus|Magnolia|Pinus|Olea|Taxus|Cupressus|Calocedrus|Arbutus|Pittosporum|Ligustrum|Nerium/,palm=/Trachycarpus|Phoenix|Butia|Chamaerops/;const trees=[];
const addT=(x,z,t)=>{if(!inb(x,z,6)||wet(x,z)||at(x,z)>=0||trees.some(q=>Math.hypot(q[0]-x,q[1]-z)<1.6))return;let h=parseFloat(t.height);if(!h){let m=0;for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)m=Math.max(m,surf(x+a,z+b)-ground(x,z));h=m>3?m:4.5}
 const g=t.genus||t.species||'';trees.push([x,z,cl(h,3,26),palm.test(g)?2:ever.test(g)||t.leaf_cycle==='evergreen'?1:0])};
for(const e of osm)if(e.type==='node'&&e.tags?.natural==='tree')addT(...P(e),e.tags);
for(const e of osm)if(e.type==='way'&&e.tags?.natural==='tree_row'){const g=e.geometry.map(P);let acc=2;for(let i=1;i<g.length;i++){const a=g[i-1],b=g[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);while(acc<L){addT(a[0]+(b[0]-a[0])*acc/L,a[1]+(b[1]-a[1])*acc/L,e.tags);acc+=7}acc-=L}}
// ---------- mobilier
const node=k=>osm.filter(e=>e.type==='node'&&k(e.tags||{})&&!under(e.tags||{})).map(e=>[...P(e),+(e.tags.direction)||0]).filter(p=>free(p[0],p[1]));
const furn={bench:node(t=>t.amenity==='bench'),bin:node(t=>t.amenity==='waste_basket'),bike:node(t=>t.amenity==='bicycle_parking'),bollard:node(t=>t.barrier==='bollard')};
for(const w of osm)if(w.type==='way'&&w.tags?.barrier==='bollard'){const g=w.geometry.map(P);for(let i=1;i<g.length;i++){const a=g[i-1],b=g[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let d=0;d<L;d+=1.6){const x=a[0]+(b[0]-a[0])*d/L,z=a[1]+(b[1]-a[1])*d/L;if(free(x,z))furn.bollard.push([x,z,0])}}}
furn.terrace=[];for(const w of osm)if(w.type==='way'&&w.tags?.leisure==='outdoor_seating'){const g=w.geometry.map(P);let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of g){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1])}for(let x=x0+1.3;x<x1;x+=2.8)for(let z=z0+1.3;z<z1;z+=2.8)if(inRing(g,x,z)&&free(x,z))furn.terrace.push([x,z,rnd()*6.28])}
furn.fountain=osm.filter(e=>e.type==='way'&&e.tags?.amenity==='fountain'&&e.geometry).map(e=>{const g=e.geometry.map(P);const c=g.reduce((a,p)=>[a[0]+p[0]/g.length,a[1]+p[1]/g.length],[0,0]);return[...c,cl(Math.max(...g.map(p=>Math.hypot(p[0]-c[0],p[1]-c[1]))),.8,7)]}).filter(p=>at(p[0],p[1])<0);
furn.statue=osm.filter(e=>e.type==='node'&&(e.tags?.historic==='memorial'||e.tags?.artwork_type==='statue')).map(P).filter(p=>free(...p));
// plaques de rue
const plates=[];const seen={};for(const w of streets){const n=w.t.name;if(!n||w.g.length<2)continue;for(const e of[0,w.g.length-1]){const p=w.g[e];const k=n+Math.round(p[0]/45)+','+Math.round(p[1]/45);if(seen[k])continue;
 let bst=null;for(let a=0;a<48;a++){const dx=Math.cos(a/24*Math.PI),dz=Math.sin(a/24*Math.PI);for(let d=.5;d<13;d+=.2)if(at(p[0]+dx*d,p[1]+dz*d)>=0){const id=at(p[0]+dx*d,p[1]+dz*d);if(!bst||d<bst[0])bst=[d,p[0]+dx*d,p[1]+dz*d,id];break}}
 if(!bst)continue;let bs=null;for(const s of seg){if(fac[s[8]][9]!==bst[3]||fac[s[8]][7]&4)continue;const dx=s[2]-s[0],dz=s[3]-s[1],L=Math.hypot(dx,dz);if(L<1)continue;const t=cl(((bst[1]-s[0])*dx+(bst[2]-s[1])*dz)/(L*L),.35/L,1-.35/L),x=s[0]+dx*t,z=s[1]+dz*t,d=Math.hypot(x-bst[1],z-bst[2]);if(d<1.2&&(!bs||d<bs[0]))bs=[d,x+dz/L*.04,z-dx/L*.04,Math.atan2(dz/L,-dx/L)]}
 if(bs){seen[k]=1;plates.push({n,p:[bs[1],bs[2],bs[3]].map(v=>+v.toFixed(2))})}}}
// points d'apparition
const spots=[];while(spots.length<6500){const x=X0+20+rnd()*(S-40),z=Z0+20+rnd()*(S-40);if(free(x,z)&&free(x+.5,z)&&free(x,z+.5)&&(cell(streetAt,x,z)||rnd()<.1))spots.push([x,z])}
// ---------- sol peint
tick('mobilier');const W=4096,k=W/S,px=p=>((p[0]-X0)*k).toFixed(1)+','+((p[1]-Z0)*k).toFixed(1);
const line=(g,w,c)=>`<polyline points="${g.map(px).join(' ')}" fill="none" stroke="${c}" stroke-width="${(w*k).toFixed(1)}" stroke-linejoin="round" stroke-linecap="round"/>`,polyg=(g,c)=>`<polygon points="${g.map(px).join(' ')}" fill="${c}"/>`;
const svg=b=>Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${W}"><rect width="100%" height="100%" fill="#000"/>${b}</svg>`);
const wd=w=>({primary:9.5,secondary:8,tertiary:7,residential:5,living_street:4.2,service:3,unclassified:4.5,cycleway:2}[w.t.highway]||0);
const closed=w=>w.t.area==='yes'||w.g.length>3&&w.g[0][0]===w.g.at(-1)[0]&&w.t.highway==='pedestrian';
let m1='',mk='';const asp=ways.filter(w=>wd(w)&&/asphalt|^undefined$/.test(w.t.surface+'')&&!closed(w)),sett=w=>/sett|cobble/.test(w.t.surface||'');
for(const e of osm)if((/^(grass|flowerbed|recreation_ground)$/.test(e.tags?.landuse||'')||/^(garden|park)$/.test(e.tags?.leisure||'')||/^(scrub|grassland|shrubbery)$/.test(e.tags?.natural||''))&&(e.geometry||e.members))for(const g of rings(e))m1+=polyg(g,'#0f0');
for(const w of ways)if(/footway|path/.test(w.t.highway)&&!closed(w))m1+=line(w.g,2.6,'#000');
for(const w of ways)if(closed(w))m1+=polyg(w.g,sett(w)?'#00f':/asph/.test(w.t.surface||'')?'#f00':'#000');
for(const w of ways)if(sett(w)&&!closed(w))m1+=line(w.g,w.t.highway==='footway'?2.5:6.5,'#00f');
for(const w of asp)mk+=line(w.g,wd(w)+.5,'#800');for(const w of asp)mk+=line(w.g,wd(w),'#000');
for(const w of asp)m1+=line(w.g,wd(w),'#f00');if(capSq)m1+=polyg(capSq,'#00f');
for(const e of osm)if(e.type==='node'&&e.tags?.highway==='crossing'){const c=P(e);let b=null;for(const w of asp)for(let i=1;i<w.g.length;i++){const a=w.g[i-1],d=w.g[i],L=Math.hypot(d[0]-a[0],d[1]-a[1]);if(!L)continue;const t=cl(((c[0]-a[0])*(d[0]-a[0])+(c[1]-a[1])*(d[1]-a[1]))/L/L,0,1),q=Math.hypot(a[0]+(d[0]-a[0])*t-c[0],a[1]+(d[1]-a[1])*t-c[1]);if(q<1.5&&(!b||q<b[0]))b=[q,(d[0]-a[0])/L,(d[1]-a[1])/L,wd(w)]}
 if(b)for(let s=-b[3]/2+.6;s<b[3]/2-.3;s+=1){const x=c[0]-b[2]*s,z=c[1]+b[1]*s;mk+=`<line x1="${(x-b[1]*1.4-X0)*k}" y1="${(z-b[2]*1.4-Z0)*k}" x2="${(x+b[1]*1.4-X0)*k}" y2="${(z+b[2]*1.4-Z0)*k}" stroke="#f00" stroke-width="${.5*k}"/>`}}
await sharp(svg(m1)).removeAlpha().png().toFile('public/data/mask.png');
// ciel visible (2 m) + halo des lampes (1 m)
const G=S,G2=S/2,sky=new Float32Array(G2*G2),hgt=new Float32Array(G2*G2),lam=new Float32Array(G*G);
for(let j=0;j<G2;j++)for(let i=0;i<G2;i++){const x=i*2+1+X0,z=j*2+1+Z0,b=at(x,z);hgt[j*G2+i]=b>=0?Math.max(ground(x,z),B[b].eave):ground(x,z)}
{const dirs=[...Array(12)].map((_,a)=>[Math.cos(a/6*Math.PI),Math.sin(a/6*Math.PI)]),ds=[1,2,3,4,5,7,9,12,16,21];for(let j=0;j<G2;j++)for(let i=0;i<G2;i++){const h0=ground(i*2+1+X0,j*2+1+Z0)+1;let s=0;for(const[dx,dz]of dirs){let t=0;for(const d of ds){const u=Math.round(i+dx*d),v=Math.round(j+dz*d);if(u<0||v<0||u>=G2||v>=G2)break;const q=(hgt[v*G2+u]-h0)/(d*2);if(q>t)t=q}s+=1-t/Math.sqrt(1+t*t)}sky[j*G2+i]=s/12}}
for(const l of lamps){const R=34,I=l[3]===2?1.7:1.1;for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const d2=i*i+j*j;if(d2>R*R)continue;const u=(l[0]-X0|0)+i,v=(l[1]-Z0|0)+j;if(u<0||v<0||u>=G||v>=G)continue;const d=Math.sqrt(d2);let vis=1;if(at(u+.5+X0,v+.5+Z0)<0)for(let t=1;t<d;t++)if(at(l[0]+(u+.5+X0-l[0])*t/d,l[1]+(v+.5+Z0-l[1])*t/d)>=0){vis=.06;break}
 const c=4.8/Math.sqrt(d2+23);lam[v*G+u]+=I*vis*Math.pow(c,2.2)*.8*(1-d/R)}}
const mr=await sharp(svg(mk)).extractChannel(0).raw().toBuffer();
const up=async(a,G)=>sharp(Buffer.from(a.map(v=>cl(v*200,0,255))),{raw:{width:G,height:G,channels:1}}).blur(.8).resize(W,W,{kernel:'cubic'}).extractChannel(0).raw().toBuffer();
const lr=await up(lam,G),sr=await up(sky,G2);const o2=Buffer.alloc(W*W*3);for(let i=0;i<W*W;i++){o2[i*3]=mr[i];o2[i*3+1]=lr[i];o2[i*3+2]=sr[i]}
await sharp(o2,{raw:{width:W,height:W,channels:3}}).webp({quality:90,effort:2}).toFile('public/data/mask2.webp');
// ---------- écriture
const TN=661,CS=S/(TN-1),ter=new Int16Array(TN*TN),wl=new Int16Array(TN*TN).fill(-32000);for(let j=0;j<TN;j++)for(let i=0;i<TN;i++){const x=Math.min(X1-.3,i*CS+X0),z=Math.min(Z1-.3,j*CS+Z0),c=cellAt(x,z);let h=ground(x,z);if(wlev[c]>-900){h=Math.min(h,wlev[c]-1.7);wl[j*TN+i]=Math.round((wlev[c]-BASE)*100)}ter[j*TN+i]=Math.round((h-BASE)*100)}
// murs de quai verticaux le long de l'eau, avec un couronnement qui recouvre le terrain creusé derrière
const quay=[],carve=new Uint8Array(TN*TN);for(const w of WAT)if(w.lev!==undefined)for(const g of w.rings){const pts=[];for(let i=0;i<g.length;i++){const a=g[i],b=g[(i+1)%g.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.05)continue;const m=Math.ceil(L/3);for(let q=0;q<m;q++)pts.push([a[0]+(b[0]-a[0])*q/m,a[1]+(b[1]-a[1])*q/m])}
 const n=pts.length;if(n<4)continue;const V=pts.map((p,i)=>{if(!inb(p[0],p[1],3))return null;const a=pts[(i+n-1)%n],b=pts[(i+1)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;let nx=(b[1]-a[1])/L,nz=-(b[0]-a[0])/L;const lv=(x,z)=>{const c=cellAt(x,z);return c>=0?wlev[c]:-1e3};const A=lv(p[0]+nx*2,p[1]+nz*2)>-900,B2=lv(p[0]-nx*2,p[1]-nz*2)>-900;if(A===B2)return null;if(A){nx=-nx;nz=-nz}const h=[1.2,2.2,4.4,6.8].map(d=>ground(p[0]+nx*d,p[1]+nz*d));if(h[1]-w.lev<1.3||h[1]-w.lev>13)return null;h[0]=Math.max(h[0],h[1]-.4);return{p,nx,nz,h,lev:w.lev}});
 for(let i=0;i<n;i++){const a=V[i],b=V[(i+1)%n];if(!a||!b||Math.abs(a.h[0]-b.h[0])>2.5||a.nx*b.nx+a.nz*b.nz<.2)continue;const f=v=>[v.p[0],v.p[1],v.nx,v.nz,v.lev-BASE,...v.h.map(q=>q-BASE)];quay.push(...f(a),...f(b));
  for(const v of[a,b])for(let q=-1;q<=2;q++)for(let e=-1;e<=2;e++){const I=Math.floor((v.p[0]-X0)/CS)+q,J=Math.floor((v.p[1]-Z0)/CS)+e;if(I<0||J<0||I>=TN||J>=TN)continue;const dx=I*CS+X0-v.p[0],dz=J*CS+Z0-v.p[1],d=dx*v.nx+dz*v.nz,t=Math.abs(dx*v.nz-dz*v.nx);if(d>-1&&d<3.4&&t<2.6)carve[J*TN+I]=1}}}
const ter2=ter.slice();for(let i=0;i<ter2.length;i++)if(carve[i]){let m=ter2[i];const x=i%TN*CS+X0,z=(i/TN|0)*CS+Z0;m=Math.min(m,Math.round((132.3-BASE-1.7)*100));ter2[i]=m}console.log('quais',quay.length/18);
const secs=[];const put=(n,a)=>secs.push([n,a]);put('ter',ter);put('wl',wl);put('ter2',ter2);put('quay',Float32Array.from(quay));
put('seg',Float32Array.from(seg.flatMap(s=>[s[0],s[1],s[2],s[3],s[4]-BASE,s[5]-BASE,s[6]-BASE,s[7],s[8]])));
put('fac',Float32Array.from(fac.flatMap(f=>[...f.slice(0,8),f[8]-BASE,f[9]])));
put('rv',Int16Array.from(rv.flatMap(p=>[p[0]*25,(p[1]-BASE)*25,p[2]*25].map(Math.round))));put('ri',Uint32Array.from(ri));
put('balc',Float32Array.from(balc.flatMap(b=>[b[0],b[1]-BASE,b[2],b[3],b[4]])));
const rb=new Uint8Array(N*N/8);for(let i=0;i<N*N;i++)if(reach[i])rb[i>>3]|=1<<(i&7);put('reach',rb);
let off=0;const idx={},buf=[];for(const[n,a]of secs){idx[n]={o:off,n:a.length,t:a.constructor.name};const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength);buf.push(b);off+=b.length;const pad=(4-off%4)%4;if(pad){buf.push(Buffer.alloc(pad));off+=pad}}
fs.writeFileSync('public/data/city.bin',Buffer.concat(buf));
const r2=v=>Array.isArray(v)?v.map(r2):typeof v==='number'?+v.toFixed(2):v;
fs.writeFileSync('public/data/city.json',JSON.stringify({X0,Z0,S,TN,CS,bridges:r2(BR.map(b=>({...b,sec:b.sec.map(q=>[q[0],q[1],q[2],q[3]-BASE])}))),BASE,idx,spawn,lamps:r2(lamps),trees:r2(trees),walls:r2(walls),furn:Object.fromEntries(Object.entries(furn).map(([k,v])=>[k,r2(v)])),plates,spots:r2(spots),capB:r2(capB||[]),capSq:r2(capSq||[])}));
tick('fin');console.log('mobilier',Object.fromEntries(Object.entries(furn).map(([k,v])=>[k,v.length])),'arbres',trees.length,'murs',walls.length,'plaques',plates.length,'bin Mo',(off/1e6).toFixed(1));
