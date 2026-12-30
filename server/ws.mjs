// WebSocket minimal (RFC 6455), sans dépendance : trames texte et binaires, taille bornée
import {createHash} from 'crypto';
export function upgrade(req,sock,{max=16384,onOpen}){
 const k=req.headers['sec-websocket-key'],o=req.headers.origin;let same=false;try{same=!o||new URL(o).host===req.headers.host}catch{}
 if(req.headers.upgrade?.toLowerCase()!=='websocket'||!k||!same){sock.end('HTTP/1.1 403 Forbidden\r\n\r\n');return}
 sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+createHash('sha1').update(k+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')+'\r\n\r\n');sock.setNoDelay(true);
 let buf=Buffer.alloc(0),open=true,part=[],plen=0,vivant=true;
 const frame=(op,d)=>{const n=d.length,h=n<126?Buffer.from([128|op,n]):n<65536?Buffer.from([128|op,126,n>>8,n&255]):(()=>{const b=Buffer.alloc(10);b[0]=128|op;b[1]=127;b.writeBigUInt64BE(BigInt(n),2);return b})();return Buffer.concat([h,d])};
 const ws={onmessage:null,onclose:null,get open(){return open},send(d){if(!open)return;if(sock.writableLength>1<<20){fin();return} // client trop lent
   sock.write(typeof d==='string'?frame(1,Buffer.from(d)):frame(2,d))},close(){if(open){try{sock.write(frame(8,Buffer.alloc(0)))}catch{}fin()}}};
 const fin=()=>{if(!open)return;open=false;clearInterval(t);sock.destroy();ws.onclose?.()};
 const t=setInterval(()=>{if(!vivant){fin();return}vivant=false;sock.write(frame(9,Buffer.alloc(0)))},15000);
 sock.on('data',d=>{vivant=true;buf=buf.length?Buffer.concat([buf,d]):d;while(open&&buf.length>=2){const op=buf[0]&15,end=buf[0]&128;let n=buf[1]&127,p=2;if(!(buf[1]&128)){fin();return}
   if(n===126){if(buf.length<4)return;n=buf.readUInt16BE(2);p=4}else if(n===127){fin();return}if(n>max){fin();return}if(buf.length<p+4+n)return;
   const m=buf.subarray(p,p+4),q=Buffer.from(buf.subarray(p+4,p+4+n));for(let i=0;i<n;i++)q[i]^=m[i&3];buf=buf.subarray(p+4+n);
   if(op===8){fin();return}if(op===9){sock.write(frame(10,q));continue}if(op===10)continue;part.push(q);plen+=n;if(plen>max){fin();return}if(end){const s=Buffer.concat(part).toString();part=[];plen=0;try{ws.onmessage?.(s)}catch(e){console.error('message refusé',e.message)}}}});
 sock.on('error',fin);sock.on('close',fin);sock.on('end',fin);onOpen(ws)}
