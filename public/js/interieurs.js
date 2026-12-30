// Intérieurs visitables : plan et règles, partagés par le jeu (navigateur) et les parties (serveur ou navigateur). Aucune dépendance.
// Saint-Sernin : repère local u le long de la nef (0 = façade ouest), w vers le sud ; dimensions en mètres
export const F=3,O=[-182.272,-351.212],CO=.862,SI=.5069;
export const local=(x,z)=>[(x-O[0])*CO-(z-O[1])*SI,(x-O[0])*SI+(z-O[1])*CO],monde=(u,w)=>[O[0]+u*CO+w*SI,O[1]-u*SI+w*CO];
export const PAS=4.9,X=i=>17+PAS*i,ZT=k=>4.9+4.74*k;
// portes : axe, demi-largeur, naissance de l'arc
export const PORTES=[{n:'ouest',u:.2,w:-2.1,h:1.27,s:5.9},{n:'ouest',u:.2,w:2.78,h:1.27,s:5.9},{n:'sud',u:X(3)+PAS/2,w:15,h:1.3,s:3.7}];
// piliers : [u,w,demi-côté]
export const PILIERS=(()=>{const L=[];for(const s of[-1,1]){for(let i=0;i<=10;i++){L.push([X(i),s*4.9,.75]);L.push([X(i),s*9.8,.55])}for(const u of[70.6,80])L.push([u,s*4.9,1.1]);for(let k=1;k<=4;k++)for(const u of[70.4,80.2])L.push([u,s*ZT(k),.7]);L.push([85.6,s*4.9,.7],[91,s*4.9,.7])}for(let i=0;i<=5;i++){const a=(-90+36*i)*Math.PI/180;if(i&&i<5)L.push([91.4+Math.cos(a)*4.6,Math.sin(a)*4.6,.42])}return L})();
export const RANGS=(()=>{const L=[];for(let u=22;u<55;u+=1.45)if(!(u>33&&u<35.6)&&!(u>43.4&&u<46))L.push(u);return L})();
// meubles pleins : [u0,u1,w0,w1,hauteur]
export const BLOCS=[...[-1,1].flatMap(s=>RANGS.map(u=>[u-.28,u+.28,s>0?1.35:-3.85,s>0?3.85:-1.35,.9])),...[-1,1].map(s=>[57.3,69.3,s>0?2.45:-4.4,s>0?4.4:-2.45,3.9]),[86.3,87.5,-1.5,1.5,1.05],[89,90.8,-2.5,2.5,3.2]];
const salles=[[1.2,17,-4.4,4.4],[16,66,-14.3,14.3],[65.2,85.4,-28.6,28.6],[84,94,-9.6,9.6]];
export const dedans=(u,w,m=0)=>salles.some(([a,b,c,d])=>u>a-m&&u<b+m&&w>c-m&&w<d+m)||u>90&&Math.hypot(u-91.4,w)<9.1+m&&u-91.4<9.1+m;
const passage=(u,w,m)=>PORTES.some(p=>p.n==='ouest'?u>-2.5&&u<2&&Math.abs(w-p.w)<p.h-m:w>13.5&&w<19&&Math.abs(u-p.u)<p.h-m);
export const libreInt=(u,w)=>{const m=.32;if(!dedans(u,w,-m)&&!passage(u,w,.1))return false;for(const[a,b,r]of PILIERS)if(Math.abs(u-a)<r+m&&Math.abs(w-b)<r+m)return false;for(const[a,b,c,d]of BLOCS)if(u>a-m&&u<b+m&&w>c-m&&w<d+m)return false;
 // mur de tribune du porche, clôtures du chœur
 if(u>16.4&&u<17.4&&Math.abs(w)>4.1&&Math.abs(w)<4.95)return false;return true};
// sol aplani et cases praticables ; ters : relevés du sol en centimètres, R : un bit par demi-mètre
export const amenage=({X0,Z0,S,TN,CS},ters,R)=>{for(let j=0;j<TN;j++){const z=Z0+j*CS;if(z<-440||z>-320)continue;for(let i=0;i<TN;i++){const x=X0+i*CS;if(x<-210||x>-70)continue;const[u,w]=local(x,z);if(dedans(u,w,4.6))for(const t of ters)t[j*TN+i]=F*100}}
 for(let j=(-440-Z0)*2;j<(-320-Z0)*2;j++)for(let i=(-210-X0)*2;i<(-70-X0)*2;i++){const[u,w]=local(X0+(i+.5)/2,Z0+(j+.5)/2);if(libreInt(u,w)){const k=j*S*2+i;R[k>>3]|=1<<(k&7)}}};
// objets à ramasser à l'intérieur : [genre, u, w]
export const OBJETS=[['pave',13,1.5],['pave',19,-7],['bouteille',26,7.4],['boule',34.4,-3],['pave',38,-12],['pot',44.8,2.6],['caillou',50,7.2],['pave',60,-7.5],['pave',74,3],['boite',76,-20],['pave',78,22],['boule',83,-2.4],['pot',88,7.3],['bouteille',98,-1],['pave',97,4.5]];
// dans la basilique (corps de la nef, du transept et du chœur) ?
export const interieur=(x,y,z)=>{if(y>F+20||y<F-3)return false;const[u,w]=local(x,z);return dedans(u,w)};
