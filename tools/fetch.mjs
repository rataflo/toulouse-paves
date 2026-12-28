import fs from 'fs';import proj4 from 'proj4';
proj4.defs('L93','+proj=lcc +lat_0=46.5 +lon_0=3 +lat_1=49 +lat_2=44 +x_0=700000 +y_0=6600000 +ellps=GRS80 +units=m +no_defs');
const [cx,cy]=proj4('WGS84','L93',[1.4437,43.6050]).map(Math.round);const X0=-1150,Z0=-450,S=1600; // emprise locale : x −1150→450, z −450→1150
const bb=[cx+X0,cy-Z0-S,cx+X0+S,cy-Z0];fs.writeFileSync('data-raw/frame.json',JSON.stringify({cx,cy,X0,Z0,S}));console.log(cx,cy);
const raw=async(l,n,f,w,style='')=>{const u=`https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=${l}&STYLES=${style}&CRS=EPSG:2154&BBOX=${bb}&WIDTH=${w}&HEIGHT=${w}&FORMAT=${encodeURIComponent(f)}`;
const r=await fetch(u);const b=Buffer.from(await r.arrayBuffer());console.log(n,r.status,r.headers.get('content-type'),b.length);if(b.length<2000)console.log(b.toString().slice(0,500));fs.writeFileSync('data-raw/'+n,b)};
await raw('IGNF_LIDAR-HD_MNS_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93','mns.bil','image/x-bil;bits=32',3200);
await raw('IGNF_LIDAR-HD_MNT_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93','mnt.bil','image/x-bil;bits=32',1600);
await raw('HR.ORTHOIMAGERY.ORTHOPHOTOS','ortho.jpg','image/jpeg',4800);
let feats=[],s=0;for(;;){const u=`https://data.geopf.fr/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=BDTOPO_V3:batiment&OUTPUTFORMAT=application/json&SRSNAME=EPSG:2154&COUNT=1000&STARTINDEX=${s}&SORTBY=cleabs&BBOX=${bb},urn:ogc:def:crs:EPSG::2154`;
const j=await(await fetch(u)).json();feats.push(...j.features);console.log(feats.length,j.totalFeatures);if(j.features.length<1000)break;s+=1000}
fs.writeFileSync('data-raw/bat.json',JSON.stringify(feats));
for(const t of['surface_hydrographique','construction_surfacique','construction_lineaire']){const u=`https://data.geopf.fr/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=BDTOPO_V3:${t}&OUTPUTFORMAT=application/json&SRSNAME=EPSG:2154&COUNT=1000&BBOX=${bb},urn:ogc:def:crs:EPSG::2154`;const j=await(await fetch(u)).json();fs.writeFileSync(`data-raw/${t}.json`,JSON.stringify(j.features));console.log(t,j.features.length,j.features.slice(0,60).map(f=>f.properties.nature+':'+(f.properties.toponyme||f.properties.nom_c_eau||f.properties.cpx_toponyme_de_cours_d_eau||'')).join(' | ').slice(0,900))}
