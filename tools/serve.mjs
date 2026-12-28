// Petit serveur statique local : npm start
import http from 'http';import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';import {exec} from 'child_process';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','public'),port=+process.env.PORT||5173;
const T={html:'text/html; charset=utf-8',js:'text/javascript',mjs:'text/javascript',json:'application/json',png:'image/png',jpg:'image/jpeg',glb:'model/gltf-binary',bin:'application/octet-stream'};
http.createServer((q,r)=>{let p;try{p=path.join(root,decodeURIComponent(new URL(q.url,'http://x').pathname))}catch{r.writeHead(400).end();return}if(p.endsWith(path.sep))p+='index.html';if(!p.startsWith(root+path.sep)){r.writeHead(403).end();return}
 fs.readFile(p,(e,b)=>{if(e){r.writeHead(404).end('404');return}r.writeHead(200,{'content-type':T[path.extname(p).slice(1)]||'application/octet-stream','cache-control':'no-cache'});r.end(b)})}).listen(port,'127.0.0.1',()=>{const u=`http://localhost:${port}/`;console.log('Le jeu tourne sur '+u);if(!process.env.NO_OPEN&&process.platform==='win32')exec('start "" '+u)});
