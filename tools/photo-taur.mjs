// Notre-Dame-du-Taur, clocher de Saint-Sernin, 21 rue du Taur : photos Wikimedia Commons redressées (voir CREDITS.md)
import sharp from 'sharp';
export const load=async f=>{const{data,info}=await sharp(f).rotate().removeAlpha().raw().toBuffer({resolveWithObject:true});const w=info.width,h=info.height;return{w,h,px:(x,y,c)=>{x=Math.max(0,Math.min(w-1.01,x));y=Math.max(0,Math.min(h-1.01,y));const i=x|0,j=y|0,a=x-i,b=y-j,q=(m,n)=>data[(n*w+m)*3+c];return(q(i,j)*(1-a)+q(i+1,j)*a)*(1-b)+(q(i,j+1)*(1-a)+q(i+1,j+1)*a)*b}}};
export const homo=(q)=>{ // carré unité (0,0 en haut à gauche) → quadrilatère [hg,hd,bd,bg]
 const[[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=q,dx1=x1-x2,dx2=x3-x2,dy1=y1-y2,dy2=y3-y2,sx=x0-x1+x2-x3,sy=y0-y1+y2-y3,d=dx1*dy2-dx2*dy1,g=(sx*dy2-dx2*sy)/d,h=(dx1*sy-sx*dy1)/d;return(u,v)=>{const w=g*u+h*v+1;return[((x1-x0+g*x1)*u+(x3-x0+h*x3)*v+x0)/w,((y1-y0+g*y1)*u+(y3-y0+h*y3)*v+y0)/w]}};
export const warp=(im,q,W,H,s=1)=>{const m=homo(q.map(([x,y])=>[x*s,y*s])),o=Buffer.alloc(W*H*3);for(let j=0;j<H;j++)for(let i=0;i<W;i++){const[x,y]=m((i+.5)/W,(j+.5)/H);for(let c=0;c<3;c++)o[(j*W+i)*3+c]=im.px(x,y,c)}return o};
if(process.argv[1].endsWith('photo-taur.mjs')){
 { // façade de l'église : le tiers droit, masqué par une maison sur la photo, est le reflet du tiers gauche
  const im=await load('data-raw/ref/hd/247.jpg'),s=im.w/1280,W=1024,T=1960,H=Math.round(T*W/1015),o=Buffer.alloc(W*H*4);const X=t=>5900-5638/(1+.18*t),cut=.725;
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){let t=(i+.5)/W,hh=(H-j-.5)*1015/W;const k=(j*W+i)*4;const smp=(t,hh)=>{if(hh<112&&t<.25)hh=112+((112-hh)%88);const x=X(t),y=1952-hh/(1+.18*t);return[0,1,2].map(c=>im.px(x*s,y*s,c))};
   let a=smp(t>cut?1-t:t,hh);if(t>cut-.02&&t<cut){const b=smp(1-t,hh),f=(t-cut+.02)/.02;a=a.map((v,c)=>v*(1-f)+b[c]*f)}
   for(let c=0;c<3;c++)o[k+c]=a[c];o[k+3]=a[2]>a[0]+12&&a[2]>150&&hh>1150?0:255}
  await sharp(o,{raw:{width:W,height:H,channels:4}}).webp({quality:84}).toFile('public/tex/taur.webp');await sharp({create:{width:W,height:H,channels:3,background:'#2060ff'}}).composite([{input:o,raw:{width:W,height:H,channels:4}}]).jpeg().toFile('data-raw/ref/v_taur.jpg');console.log('taur',W,H)}
 { // clocher : un pan par étage (de bas en haut), puis le garde-corps
  const im=await load('data-raw/ref/hd/189.jpg'),s=im.w/1280,Q=[[[478,1645],[638,1665],[640,1806],[480,1790]],[[295,1486],[478,1471],[478,1641],[286,1652]],[[302,1318],[474,1304],[478,1466],[294,1481]],[[308,1127],[472,1115],[474,1300],[300,1311]],[[320,936],[468,925],[471,1105],[312,1116]],[[334,866],[454,846],[454,922],[334,934]]];
  const W=512,H=512,all=[];for(const q of Q)all.push(warp(im,q.map(([x,y])=>[x+300,y]),W,H,s));
  const sp=warp(im,[[416+300,560],[440+300,560],[446+300,745],[414+300,745]],W,H,s);all.push(sp);
  await sharp({create:{width:W,height:H*7,channels:3,background:'#000'}}).composite(all.map((b,i)=>({input:b,raw:{width:W,height:H,channels:3},left:0,top:(6-i)*H}))).webp({quality:84}).toFile('public/tex/clocher.webp');await sharp('public/tex/clocher.webp').toFile('data-raw/ref/v_cl.jpg')}
}
if(process.argv[1].endsWith('photo-taur.mjs')){
 const save=async(o,W,H,ch,f)=>{await sharp(o,{raw:{width:W,height:H,channels:ch}}).webp({quality:82}).toFile(`public/tex/${f}.webp`);await sharp({create:{width:W,height:H,channels:3,background:'#2060ff'}}).composite([{input:o,raw:{width:W,height:H,channels:ch}}]).jpeg().toFile(`data-raw/ref/v_${f}.jpg`)};
 { // façade ouest de Saint-Sernin (toiture détourée, passants remplacés, angle droit pris à gauche)
  const im=await load('data-raw/ref/hd/297.jpg'),s=im.w/1920,W=1400,H=1040,o=Buffer.alloc(W*H*4),R=[[20,560],[38,530],[58,418],[148,400],[355,357],[525,304],[695,359],[885,412],[960,431],[985,560]];
  const roof=x=>{if(x<58)return 418;if(x>960)return 431;for(let i=2;i<8;i++)if(x<=R[i+1][0]){const t=(x-R[i][0])/(R[i+1][0]-R[i][0]);return R[i][1]+(R[i+1][1]-R[i][1])*t}return 431};
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){let x=20+(i+.5)/W*962,y=300+(j+.5)/H*706;const a=y>roof(x)&&(y>540||x>58-(y-418)*.17&&x<960+(y-431)*.17);if(x>908&&y>555)x=1010-x*1.0+22-0;if(x>583&&x<628&&y>938)x-=137;if(x>236&&x<270&&y>955)x+=48;const k=(j*W+i)*4;for(let c=0;c<3;c++)o[k+c]=im.px((x+400)*s,(y+200)*s,c);o[k+3]=a?255:0}
  await save(o,W,H,4,'sernin')}
 { // travée courante de Saint-Sernin : bas-côté + mur haut de la nef
  const im=await load('data-raw/ref/hd/189.jpg'),k=3772/1700,W=512,h1=998,h2=1050,H=h1+h2,o=Buffer.alloc(W*H*3);const q=a=>a.map(([x,y])=>[x*k,y*k+5000]);
  warp(im,q([[1078,226],[1258,170],[1258,700],[1078,726]]),W,h2).copy(o,0);const L=Math.round(h1*.79),low=warp(im,q([[1145,792],[1360,750],[1360,1328],[1145,1331]]),W,L);low.copy(o,h2*W*3);for(let j=L;j<h1;j++){const r=L-1-((j-L)%60)-4;low.copy(o,(h2+j)*W*3,r*W*3,(r+1)*W*3)}
  await save(o,W,H,3,'nef')}
 { // 52 et 21 rue du Taur
  let im=await load('data-raw/ref/hd/302.jpg'),s=im.h/1370;await save(warp(im,[[222,22],[722,45],[868,1362],[44,1362]],640,1430,s),640,1430,3,'taur52');
  im=await load('data-raw/ref/hd/139.jpg');s=im.h/1000;const W=720,H=1340,b=warp(im,[[2,48],[462,62],[478,950],[2,958]],W,H,s),I=x=>Math.round(x/470*W),T=Buffer.from(b);for(let j=Math.round(H*.87);j<H;j++)for(let i=I(98);i<I(162);i++){const g=I(212)+i-I(98);for(let c=0;c<3;c++)b[(j*W+i)*3+c]=T[(j*W+g)*3+c]}await save(b,W,H,3,'taur21');
  im=await load('data-raw/ref/hd/299.jpg');s=im.h/1370;const a=warp(im,[[100,246],[800,587],[805,838],[100,690]],900,400,s),g=warp(im,[[100,700],[805,848],[808,1215],[98,1300]],900,450,s);const F=Buffer.concat([a,a,g]);await save(F,900,1250,3,'taur36')}
}
if(process.argv[1].endsWith('photo-taur.mjs')){ // place du Capitole : deux travées de la façade du Bibent, terrasse remplacée par le prolongement des piles
 const im=await load('data-raw/ref/hd/314.jpg'),k=im.w/600,X=x=>(x-1200)*k,Y=y=>(y-15)*k,W=1024,H=1500;const o=Buffer.alloc(W*H*3),up=Math.round(H*254/328);const b=warp(im,[[X(1379),Y(77)],[X(1595),Y(77.5)],[X(1594.5),Y(331)],[X(1379.5),Y(331)]],W,up);b.copy(o,0);
 const put=(i,j,c)=>{const n=(j*W+i)*3;o[n]=c[0];o[n+1]=c[1];o[n+2]=c[2]};
 for(let j=up;j<H;j++)for(let i=0;i<W;i++){const bay=i%512,g=(i<512?i-25:i-537),r=440+(((j-up)%90<45)?(j-up)%45:44-(j-up)%45),n=(r*W+(i+130*(((j-up)/45|0)%3))%W)*3;let c=[b[n],b[n+1],b[n+2]];const w=i<512?203:208;
  if(g>=-7&&g<w+7)c=[52,58,54];if(g>=0&&g<w){const y=j-up,mu=Math.abs(g-w/2)<4||Math.abs(g-w*.25)<2||Math.abs(g-w*.75)<2||y%130<4;c=mu?[70,76,70]:[30+12*(1-y/(H-up)),35+14*(1-y/(H-up)),38+15*(1-y/(H-up))]}
  if(j>H-62&&!(g>=0&&g<w))c=[128-(H-j)*.2,120-(H-j)*.2,108-(H-j)*.2];put(i,j,c)}
 for(const x0 of[334,850])for(let j=996;j<1092;j++)for(let i=x0;i<x0+100;i++){const m=Math.abs(i-x0-50)<3;put(i,j,m?[72,76,72]:[34+(1092-j)*.12,40+(1092-j)*.13,44+(1092-j)*.13])}
 await sharp(o,{raw:{width:W,height:H,channels:3}}).webp({quality:82}).toFile('public/tex/place.webp');await sharp(o,{raw:{width:W,height:H,channels:3}}).jpeg().toFile('data-raw/ref/v_place.jpg')}
