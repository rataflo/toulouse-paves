// Façade du Capitole : redresse la photo de Diego Delso (CC BY-SA 4.0), retire ciel, passants et véhicules
import sharp from 'sharp';
const src='data-raw/ref/77.jpg',{data,info}=await sharp(src).removeAlpha().raw().toBuffer({resolveWithObject:true}),w=info.width,h=info.height,oy=Math.round(h*.2);
// points relevés (x, haut de corniche, pied du mur) dans la photo
const P=[[118,290,932],[460,290,930],[650,303,925],[1000,300,919],[1350,298,916],[1530,287,917],[1920,284,912],[2280,287,911],[2465,297,908],[3170,290,902],[3360,275,905],[3723,273,905]];
const at=(x,k)=>{let i=0;while(i<P.length-2&&x>P[i+1][0])i++;const t=(x-P[i][0])/(P[i+1][0]-P[i][0]);return P[i][k]+(P[i+1][k]-P[i][k])*t};
const W=4096,X0=118,X1=3723,C=620,TOP=285,H=Math.round((C+TOP)*W/(X1-X0));const o=Buffer.alloc(W*H*4);const k=(X1-X0)/W;
const px=(x,y,c)=>{x=Math.max(0,Math.min(w-1.01,x));y=Math.max(0,Math.min(h-1.01,y));const i=x|0,j=y|0,f=x-i,g=y-j,q=(a,b)=>data[(b*w+a)*3+c];return(q(i,j)*(1-f)+q(i+1,j)*f)*(1-g)+(q(i,j+1)*(1-f)+q(i+1,j+1)*f)*g};
for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=X0+(i+.5)*k,v=(H-j-.5)*k,a=at(x,1),b=at(x,2),y=oy+b-v*(b-a)/C;for(let c=0;c<3;c++)o[(j*W+i)*4+c]=px(x,y,c);o[(j*W+i)*4+3]=255}
// retouches : [x0,x1,haut,bas] ← même zone prise ailleurs (hauteurs en px photo depuis le pied)
const Y=v=>Math.max(0,Math.min(H-1,Math.round(H-v/k))),I=x=>Math.round((x-X0)/k);
const cp=(x0,x1,v1,v0,s0,s1)=>{const T=Buffer.from(o),a=I(x0),b=I(x1),c=I(s0),d=I(s1);for(let j=Y(v1);j<=Y(v0);j++)for(let i=Math.max(0,a);i<Math.min(W,b);i++){const t=(i-a)/(b-a),s=Math.max(0,Math.min(W-1,Math.round(c+(d-c)*t)));const e=Math.min(1,Math.min(i-a,b-i)/5+.15);for(let q=0;q<3;q++){const n=(j*W+i)*4+q;o[n]=T[n]*(1-e)+T[(j*W+s)*4+q]*e}}};
const D=1920;cp(118,265,58,0,1540,1640);cp(265,352,95,0,1420,1506);cp(236,268,95,0,1540,1575);cp(352,492,95,0,1540,1640);cp(490,700,55,0,1550,1640);
cp(1490,1530,60,0,1550,1590);cp(800,940,72,0,942,1082);
cp(D+945,D+997,125,45,D+1086,D+1138);cp(D+1480,D+1536,125,40,D+1424,D+1478);cp(D+1682,D+1736,125,40,D+1648,D+1681);
cp(D+998,D+1062,60,0,1010-38,1010+26);cp(D+1145,D+1395,48,0,D+62,D+148);cp(D+1222,D+1272,70,0,D+1088,D+1134);
cp(D+1600,D+1645,75,0,D+1600,D+1556);cp(D+1645,D+1684,75,0,D+1700,D+1736);cp(D+1684,D+1803,75,0,D+1424,D+1540);
// ciel : remplissage depuis le haut + jours de la balustrade
const sky=n=>{const r=o[n*4],g=o[n*4+1],b=o[n*4+2];return r>168&&b>=r-7&&g>=r-4};const st=[];for(let i=0;i<W;i++)st.push(i);const seen=new Uint8Array(W*H);const lim=Y(C-10);
while(st.length){const n=st.pop();if(seen[n]||!sky(n))continue;const j=n/W|0;if(j>lim)continue;seen[n]=1;const i=n%W;if(i)st.push(n-1);if(i<W-1)st.push(n+1);if(j)st.push(n-W);st.push(n+W)}
for(let j=Y(C+75);j<Y(C+6);j++)for(let i=0;i<W;i++){const n=j*W+i;if(sky(n))seen[n]=1}
for(let n=0;n<W*H;n++)if(seen[n])o[n*4+3]=0;
for(let j=1;j<lim;j++)for(let i=1;i<W-1;i++){const n=j*W+i;if(!seen[n]){let c=0;for(const d of[-1,1,-W,W])c+=seen[n+d];if(c>=1)o[n*4+3]=c>=2?60:150}}
await sharp(o,{raw:{width:W,height:H,channels:4}}).webp({quality:84,alphaQuality:85}).toFile('public/tex/capitole.webp');
await sharp({create:{width:W,height:H,channels:3,background:'#2060ff'}}).composite([{input:o,raw:{width:W,height:H,channels:4}}]).png().toFile('data-raw/ref/cap.png');
const A=await sharp('data-raw/ref/cap.png').extract({left:0,top:0,width:W/2,height:H}).toBuffer(),B=await sharp('data-raw/ref/cap.png').extract({left:W/2,top:0,width:W/2,height:H}).toBuffer();
await sharp({create:{width:W/2,height:H*2,channels:3,background:'#000'}}).composite([{input:A,left:0,top:0},{input:B,left:0,top:H}]).jpeg({quality:88}).toFile('data-raw/ref/capv.jpg');console.log(W,H);
