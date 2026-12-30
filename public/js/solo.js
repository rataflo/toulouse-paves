// Horde en solo sans serveur : mêmes règles que le serveur, dans un fil à part
import {charger} from './ville.js';import {Partie} from './partie.js';
const D=n=>fetch(new URL('../data/'+n,import.meta.url)).then(r=>{if(!r.ok)throw new Error(n);return r});let p=null,j=null;
const ws={send:d=>typeof d==='string'?postMessage(d):postMessage(d.buffer,[d.buffer])};
onmessage=e=>{const o=JSON.parse(e.data);if(j)p.message(j,o);else if(o.t==='entrer'){p=new Partie(1,'horde',o.lieu,()=>{});j=p.joindre(ws,o.nom)}};
const [m,b]=await Promise.all([D('city.json').then(r=>r.json()),D('city.bin').then(r=>r.arrayBuffer())]);charger(m,new Uint8Array(b));postMessage('pret');
