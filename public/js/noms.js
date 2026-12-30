// Où suis-je ? Nom de la place ou du jardin qui contient le point, sinon de la rue la plus proche
const C=24;
export const loadNoms=()=>fetch('data/noms.json').then(r=>r.ok?r.json():[]).catch(()=>[]);
export function buildNoms(D){const SS=D.push(['Basilique Saint-Sernin','Basilica de Sant Sernin',[],[]])-1; // intérieur : choisi par le jeu
 const seg=new Map,zones=[],cle=(i,j)=>i*4096+j;D.forEach(([,,L,P],n)=>{for(const l of L)for(let i=0;i+3<l.length;i+=2){const s=[l[i],l[i+1],l[i+2],l[i+3],n];for(let a=Math.floor(Math.min(s[0],s[2])/C);a<=Math.floor(Math.max(s[0],s[2])/C);a++)for(let b=Math.floor(Math.min(s[1],s[3])/C);b<=Math.floor(Math.max(s[1],s[3])/C);b++){const k=cle(a,b);(seg.get(k)||seg.set(k,[]).get(k)).push(s)}}
  for(const p of P){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,a=0;for(let i=0;i<p.length;i+=2){const j=(i+2)%p.length;x0=Math.min(x0,p[i]);x1=Math.max(x1,p[i]);z0=Math.min(z0,p[i+1]);z1=Math.max(z1,p[i+1]);a+=p[i]*p[j+1]-p[j]*p[i+1]}zones.push({p,n,x0,x1,z0,z1,a:Math.abs(a)})}});
 zones.sort((a,b)=>a.a-b.a);const dans=(p,x,z)=>{let c=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if(p[i+1]>z!==p[j+1]>z&&x<(p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1])+p[i])c=!c;return c};
 // act : lieu actuel ; il garde l'avantage tant qu'un autre n'est pas nettement plus près, pour ne pas clignoter aux carrefours
 const ou=(x,z,act=-1)=>{for(const q of zones)if(x>=q.x0&&x<=q.x1&&z>=q.z0&&z<=q.z1&&dans(q.p,x,z))return q.n;let b=-1,d=18,da=1e9;const a=Math.floor(x/C),c=Math.floor(z/C);for(let i=a-1;i<=a+1;i++)for(let j=c-1;j<=c+1;j++)for(const s of seg.get(cle(i,j))||[]){const ux=s[2]-s[0],uz=s[3]-s[1],t=Math.max(0,Math.min(1,((x-s[0])*ux+(z-s[1])*uz)/(ux*ux+uz*uz||1))),e=Math.hypot(x-s[0]-ux*t,z-s[1]-uz*t);if(e<d){d=e;b=s[4]}if(s[4]===act)da=Math.min(da,e)}return da<18&&da<d+3?act:b};
 return{SS,ou,nom:n=>D[n]?.[0]||'',oc:n=>D[n]?.[1]||''}}
