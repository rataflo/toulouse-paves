// Noms des rues, places et jardins (OpenStreetMap, ODbL) : node tools/noms.mjs, après tools/fetch.mjs
import fs from 'fs';import proj4 from 'proj4';
proj4.defs('L93','+proj=lcc +lat_0=46.5 +lon_0=3 +lat_1=49 +lat_2=44 +x_0=700000 +y_0=6600000 +ellps=GRS80 +units=m +no_defs');
const {cx,cy}=JSON.parse(fs.readFileSync('data-raw/frame.json')),{X0,Z0,S}=JSON.parse(fs.readFileSync('public/data/city.json')),t=proj4('WGS84','L93'),P=g=>g.map(q=>{const p=t.forward([q.lon,q.lat]);return[Math.round(p[0]-cx),Math.round(cy-p[1])]}),dedans=l=>l.some(([x,z])=>x>X0&&z>Z0&&x<X0+S&&z<Z0+S);
const vus=new Set,E=['osm2.json','osm.json'].flatMap(f=>JSON.parse(fs.readFileSync('data-raw/'+f)).elements).filter(e=>{const k=e.type+e.id;return!vus.has(k)&&vus.add(k)}),N=new Map,id=g=>{if(!N.has(g.name))N.set(g.name,{n:g.name,o:'',l:[],p:[]});const e=N.get(g.name);if(!e.o&&g['name:oc'])e.o=g['name:oc'];return e};
const ferme=g=>g.length>3&&g[0][0]===g.at(-1)[0]&&g[0][1]===g.at(-1)[1],aire=g=>Math.abs(g.reduce((a,p,i)=>{const q=g[(i+1)%g.length];return a+p[0]*q[1]-q[0]*p[1]},0)/2);
// contours d'une relation : on recolle les tronçons extérieurs bout à bout
const anneaux=e=>{const L=e.members.filter(m=>m.role!=='inner'&&m.geometry).map(m=>P(m.geometry)),R=[];while(L.length){let a=L.pop(),ok=true;while(!ferme(a)&&ok){ok=false;for(let i=0;i<L.length;i++){const f=a.at(-1),b=L[i],s=(p,q)=>p[0]===q[0]&&p[1]===q[1];if(s(f,b[0])||s(f,b.at(-1))){a=a.concat((s(f,b[0])?b:[...b].reverse()).slice(1));L.splice(i,1);ok=true;break}}}if(ferme(a))R.push(a)}return R};
for(const e of E){const g=e.tags;if(!g?.name||e.type==='node')continue;const h=g.highway,zone=g.place==='square'||/^(park|garden)$/.test(g.leisure||'')||h==='pedestrian';if(/^(platform|construction|proposed|elevator|corridor)$/.test(h||'')||g.indoor==='yes'||+g.layer<0||g.tunnel==='yes')continue;
 const L=e.type==='relation'?(e.members?anneaux(e):[]):e.geometry?[P(e.geometry)]:[];for(const l of L){if(!dedans(l))continue;if(zone&&ferme(l)){if(aire(l)>150)id(g).p.push(l.flat())}else if(h)id(g).l.push(l.flat())}}
const out=[...N.values()].filter(e=>e.l.length||e.p.length);fs.writeFileSync('public/data/noms.json',JSON.stringify(out.map(e=>[e.n,e.o,e.l,e.p])));
console.log(out.length,'noms,',out.filter(e=>e.o).length,'en occitan,',out.reduce((a,e)=>a+e.p.length,0),'contours,',(fs.statSync('public/data/noms.json').size/1024|0)+' Ko');
