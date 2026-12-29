// Stations « Vélouse » (VélôToulouse, flux GBFS ouvert, ODbL) → public/data/velouse.json : node tools/velouse.mjs
import fs from 'fs';import proj4 from 'proj4';import sharp from 'sharp';
proj4.defs('L93','+proj=lcc +lat_0=46.5 +lon_0=3 +lat_1=49 +lat_2=44 +x_0=700000 +y_0=6600000 +ellps=GRS80 +units=m +no_defs');
const U='https://api.cyclocity.fr/contracts/toulouse/gbfs/v2/',get=async f=>(await fetch(U+f+'.json',{headers:{'user-agent':'city-game-builder/1.0'}})).json();
const {cx,cy}=JSON.parse(fs.readFileSync('data-raw/frame.json')),m=JSON.parse(fs.readFileSync('public/data/city.json')),bin=fs.readFileSync('public/data/city.bin'),{X0,Z0,S}=m,N=S*2,R=m.idx.reach;
const free=(x,z)=>{const i=(x-X0)*2|0,j=(z-Z0)*2|0;if(i<0||j<0||i>=N||j>=N)return 0;const k=j*N+i;return bin[R.o+(k>>3)]>>(k&7)&1};
const im=await sharp('public/data/mask.png').removeAlpha().raw().toBuffer({resolveWithObject:true}),W=im.info.width,road=(x,z)=>im.data[(((z-Z0)/S*W|0)*W+((x-X0)/S*W|0))*im.info.channels]>127;
const trees=[...m.trees,...m.lamps,...Object.values(m.furn).flat()].map(t=>[t[0],t[1]]),t=proj4('WGS84','L93');const[info,stat]=[await get('station_information'),await get('station_status')],st=new Map(stat.data.stations.map(s=>[s.station_id,s])),out=[];let docks=0,cap=0;
for(const s of info.data.stations){const p=t.forward([s.lon,s.lat]),x=p[0]-cx,z=cy-p[1];if(x<X0+30||z<Z0+30||x>X0+S-30||z>Z0+S-30)continue;
 const obs=trees.filter(q=>Math.hypot(q[0]-x,q[1]-z)<35),n=s.capacity,P=.8;let best=[-1e9];
 for(let a=0;a<180;a+=7.5){const c=Math.cos(a*Math.PI/180),d=Math.sin(a*Math.PI/180);for(let v=-12;v<=12;v+=1)for(let w=-6;w<=6;w+=3)for(const f of[1,-1]){ // rangée le long de (c,d), vélos perpendiculaires, côté f
   const L=[];let sc=0;for(let i=0;i<n&&L.length<n;i++){const u=(i-(n-1)/2)*P+w,bx=x+c*u-d*v,bz=z+d*u+c*v,ex=bx-d*f*1.7,ez=bz+c*f*1.7;if(!(free(bx,bz)&&free(ex,ez)&&free(bx-d*f*.85,bz+c*f*.85)))continue;if(obs.some(q=>Math.hypot(q[0]-bx+d*f*.8,q[1]-bz-c*f*.8)<1))continue;L.push([bx,bz]);sc+=1-(road(bx,bz)?.45:0)-(road(ex,ez)?.45:0)+(free(bx+d*f*1.2,bz-c*f*1.2)?0:.25)}
   sc-=Math.abs(v)*.25+Math.abs(w)*.12;if(sc>best[0])best=[sc,L,Math.atan2(-d*f,c*f)]}}
 const L=best[1]||[],h=best[2];if(L.length<3){console.log('ignorée',s.name,x|0,z|0,L.length);continue}
 docks+=L.length;cap+=n;const q=st.get(s.station_id),e=q?.vehicle_types_available?.find(v=>v.vehicle_type_id==='electrical')?.count||0;
 // h : cap du vélo garé (roue avant contre la borne) ; ex = borne − avant
 out.push({id:s.station_id,n:s.name.replace(/^\d+\s*-\s*/,''),x:+x.toFixed(1),z:+z.toFixed(1),h:+h.toFixed(3),cap:n,d:L.map(q=>q.map(v=>+v.toFixed(2))),e,m:(q?.num_bikes_available||0)-e})}
fs.writeFileSync('public/data/velouse.json',JSON.stringify({t:stat.last_updated,s:out}));console.log('stations',out.length,'bornes posées',docks,'sur',cap,'vélos',out.reduce((a,s)=>a+s.m+s.e,0),'dont électriques',out.reduce((a,s)=>a+s.e,0));
