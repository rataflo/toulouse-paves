// Textures et modèles Poly Haven (CC0) → public/tex, public/models
import fs from 'fs';import path from 'path';import sharp from 'sharp';
import {NodeIO} from '@gltf-transform/core';import {prune,dedup} from '@gltf-transform/functions';
fs.mkdirSync('public/models',{recursive:true});
const files=async n=>(await fetch('https://api.polyhaven.com/files/'+n)).json();
const get=async u=>Buffer.from(await(await fetch(u)).arrayBuffer());
const T={brick:'brick_wall_006',plaster:'plastered_wall',tiles:'clay_roof_tiles_02',sett:'square_cobblestone',slab:'rectangular_paving',asphalt:'asphalt_04',grass:'leafy_grass',bark:'bark_platanus',rock:'rock_face_03'};
const M=['planter_pot_clay','trashbag','painted_wooden_bench','wooden_crate_02','metal_trash_can','outdoor_table_chair_set_01','can_rusted','moon_rock_02','wine_bottles_01'];
const tex=async([k,n])=>{try{const f=await files(n);const pick=(re)=>{const key=Object.keys(f).find(x=>re.test(x));return key&&f[key]['1k']?.jpg?.url};
 const d=pick(/^(diffuse|diff|col.*|.*_diff.*)$/i),nn=pick(/^nor_gl$/i),r=pick(/^rough$/i);
 const [db,nb,rb]=await Promise.all([d,nn,r].map(u=>u?get(u):null));
 await sharp(db).jpeg({quality:82}).toFile(`public/tex/${k}_d.jpg`);
 // normale XY + rugosité dans B : une seule lecture de texture
 const N=await sharp(nb).resize(1024,1024).removeAlpha().raw().toBuffer();const R=rb?await sharp(rb).resize(1024,1024).greyscale().raw().toBuffer():null;
 for(let i=0;i<1024*1024;i++)N[i*3+2]=R?R[i]:210;
 await sharp(N,{raw:{width:1024,height:1024,channels:3}}).jpeg({quality:86,chromaSubsampling:'4:4:4'}).toFile(`public/tex/${k}_n.jpg`);
 console.log('tex',k,n)}catch(e){console.log('ERR',k,n,e.message)}};
const mod=async n=>{try{const f=await files(n);const g=f.gltf['1k'].gltf;const dir=`data-raw/m_${n}`;fs.mkdirSync(dir,{recursive:true});
 const base=path.resolve(dir);
 await Promise.all([[`${n}.gltf`,g.url],...Object.entries(g.include).map(([k,v])=>[k,v.url])].map(async([k,u])=>{const p=path.resolve(dir,k);if(!p.startsWith(base))throw Error('path');fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,await get(u))}));
 const io=new NodeIO();const doc=await io.read(`${dir}/${n}.gltf`);
 for(const t of doc.getRoot().listTextures()){t.setImage(await sharp(Buffer.from(t.getImage())).resize(512,512,{fit:'inside'}).jpeg({quality:82}).toBuffer()).setMimeType('image/jpeg');t.setURI('')}
 await doc.transform(dedup(),prune());await io.write(`public/models/${n}.glb`,doc);
 console.log('model',n,fs.statSync(`public/models/${n}.glb`).size,doc.getRoot().listMeshes().map(m=>m.getName()).join(','))}catch(e){console.log('ERR',n,e.message)}};
await Promise.all([...Object.entries(T).map(tex),...M.map(mod)]);
