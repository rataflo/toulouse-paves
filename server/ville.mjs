// La ville vue par le serveur : altitude du sol, tabliers des ponts, cases praticables
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const D=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','public','data');
const m=JSON.parse(fs.readFileSync(D+'/city.json')),b=fs.readFileSync(D+'/city.bin'),{X0,Z0,S,TN,CS}=m,ter=new Int16Array(b.buffer.slice(b.byteOffset+m.idx.ter.o,b.byteOffset+m.idx.ter.o+TN*TN*2)),R=Buffer.from(b.subarray(m.idx.reach.o,m.idx.reach.o+m.idx.reach.n));
const BR=m.bridges.filter(q=>{const y=q.sec.map(s=>s[3]);return q.n||Math.max(...y)-Math.min(...y)<5});
export const N=S,ground=(x,z)=>{const u=Math.min(TN-1.001,Math.max(0,(x-X0)/CS)),v=Math.min(TN-1.001,Math.max(0,(z-Z0)/CS)),i=u|0,j=v|0,f=u-i,g=v-j,A=ter[j*TN+i],B=ter[j*TN+i+1],C=ter[(j+1)*TN+i],E=ter[(j+1)*TN+i+1];return(f+g<1?A+(B-A)*f+(C-A)*g:E+(C-E)*(1-f)+(B-E)*(1-g))/100};
const deck=(x,z)=>{let r=null;for(const q of BR){const dx=x-q.o[0],dz=z-q.o[1],t=dx*q.a[0]+dz*q.a[1],s=q.sec;if(t<s[0][0]||t>s.at(-1)[0])continue;const u=-dx*q.a[1]+dz*q.a[0],f=(t-s[0][0])/(s.at(-1)[0]-s[0][0])*(s.length-1),i=Math.min(s.length-2,f|0),k=f-i,A=s[i],B=s[i+1];if(u<A[1]+(B[1]-A[1])*k||u>A[2]+(B[2]-A[2])*k)continue;const y=A[3]+(B[3]-A[3])*k;if(r===null||y>r)r=y}return r};
export const top=(x,z)=>{const g=ground(x,z),d=deck(x,z);return d===null?g:Math.max(g,d)};
const libre2=(i,j)=>i>=0&&j>=0&&i<S*2&&j<S*2&&(R[(j*S*2+i)>>3]>>((j*S*2+i)&7)&1);
export const libre=(x,z)=>!!libre2((x-X0)*2|0,(z-Z0)*2|0);
// grille d'un mètre pour les déplacements des monstres : une case passe si ses quatre quarts passent
export const G=new Uint8Array(N*N);for(let j=0;j<N;j++)for(let i=0;i<N;i++)G[j*N+i]=libre2(2*i,2*j)&&libre2(2*i+1,2*j)&&libre2(2*i,2*j+1)&&libre2(2*i+1,2*j+1)?1:0;
export const cell=(x,z)=>{const i=Math.floor(x-X0),j=Math.floor(z-Z0);return i<1||j<1||i>=N-1||j>=N-1?-1:j*N+i},cx=c=>X0+c%N+.5,cz=c=>Z0+(c/N|0)+.5;
export const proche=(x,z,r=14)=>{let b=-1,d=1e9;const i0=Math.floor(x-X0),j0=Math.floor(z-Z0);for(let j=j0-r;j<=j0+r;j++)for(let i=i0-r;i<=i0+r;i++){if(i<1||j<1||i>=N-1||j>=N-1||!G[j*N+i])continue;const q=(i-i0)**2+(j-j0)**2;if(q<d){d=q;b=j*N+i}}return b};
// ligne de vue à plat, à travers les rues
export const vue=(x0,z0,x1,z1)=>{const L=Math.hypot(x1-x0,z1-z0),n=Math.ceil(L/.7);for(let k=1;k<n;k++){const c=cell(x0+(x1-x0)*k/n,z0+(z1-z0)*k/n);if(c<0||!G[c])return false}return true};
