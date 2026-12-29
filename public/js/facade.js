// Façades toulousaines procédurales : baies en creux (parallaxe), volets, devantures, arcades — un seul matériau
import * as THREE from 'three';import {patch} from './light.js';
export const winRect=(stl,fh,b)=>{ // doit rester identique au GLSL
 if(stl===3)return[1.05,.35,Math.min(fh-.9,4.6)];if(stl===5)return[b/2-.28,.8,fh-.35];
 const hw=Math.min(b*.21,.62);return stl===2?[hw,.12,fh-.55]:[hw,fh<2.6?.7:.42,fh-(fh<2.6?.45:.6)]};
const F=`
flat varying float vFid;varying vec2 vFuv;varying vec3 vFn;uniform sampler2D uFac,tBrick,tBrickN,tPl,tPlN;
vec3 fC,fE,fN;float fR,fM;
float sBox(vec2 p,vec2 c,vec2 h){vec2 q=abs(p-c)-h;return max(q.x,q.y);}
float sArch(vec2 p,float hw,float y0,float y1){float sp=y1-hw;float d=p.y>sp?length(p-vec2(0.,sp))-hw:abs(p.x)-hw;return max(d,y0-p.y);}
float aaS(float d,float w){return 1.-smoothstep(-w,w,d);}
vec3 pal(float s){s*=7.;return s<1.?vec3(.78,.62,.47):s<2.?vec3(.80,.69,.56):s<3.?vec3(.76,.50,.38):s<4.?vec3(.84,.76,.65):s<5.?vec3(.72,.56,.46):s<6.?vec3(.82,.60,.46):vec3(.74,.70,.63);}
vec3 shutC(float s){s*=6.;return s<1.?vec3(.34,.46,.55):s<2.?vec3(.52,.55,.54):s<3.?vec3(.22,.31,.26):s<4.?vec3(.62,.60,.54):s<5.?vec3(.33,.13,.11):vec3(.42,.52,.58);}
vec3 shopC(float s){s*=8.;return s<1.?vec3(.05,.12,.10):s<2.?vec3(.25,.04,.05):s<3.?vec3(.03,.06,.14):s<4.?vec3(.04):s<5.?vec3(.5,.45,.36):s<6.?vec3(.18,.10,.05):s<7.?vec3(.10,.16,.22):vec3(.32,.20,.08);}
void facade(){
 ivec2 ti=ivec2(int(vFid+.5)%256*2,int(vFid+.5)/256);vec4 A=texelFetch(uFac,ti,0),B=texelFetch(uFac,ti+ivec2(1,0),0);
 float L=A.x,H=A.y,sd=A.w,g=B.x,n=B.y,nb=B.z;int st=int(A.z+.5),fl=int(B.w+.5);bool shop=(fl&1)==1,street=(fl&2)==2;
 vec2 uv=vFuv;vec3 N=normalize(vFn),T=vec3(-N.z,0.,N.x),V=normalize(vWP-cameraPosition);vec3 d=vec3(dot(V,T),V.y,max(-dot(V,N),.04));
 vec2 fw=max(fwidth(uv),vec2(.0008));float w=max(fw.x,fw.y)*.7;
 // --- parement
 vec2 buv=uv*vec2(.27,.42);vec2 gx=dFdx(uv),gy=dFdy(uv);bool isBrick=st==0||st==3||st==4||st==6;vec3 bn=vec3(.5,.5,.9),pn=vec3(.5,.5,1.),br=textureGrad(tBrick,buv,gx*vec2(.27,.42),gy*vec2(.27,.42)).rgb,pt=textureGrad(tPl,uv*.3,gx*.3,gy*.3).rgb;if(w<.03){if(isBrick)bn=textureGrad(tBrickN,buv,gx*vec2(.27,.42),gy*vec2(.27,.42)).rgb;else pn=textureGrad(tPlN,uv*.3,gx*.3,gy*.3).rgb;}
 float ld=dot(pt,vec3(.333))/.45;vec3 brick=br*vec3(1.62,1.46,1.38)*mix(vec3(1.),vec3(1.08,.92,.86),h11(sd*31.));
 vec3 stone=vec3(.71,.64,.53)*mix(.8,1.1,clamp(ld*.6,0.,1.));
 if(isBrick){fC=brick;fN=vec3((bn.xy*2.-1.)*.9,1.);fR=bn.b;}else{fC=(st==2?stone:st==5?vec3(.60,.57,.52):pal(h11(sd*17.)))*clamp(.55+.45*ld,.6,1.15);fN=vec3((pn.xy*2.-1.)*.7,1.);fR=.88;}
 fM=0.;fE=vec3(0.);
 float grime=vn(vec2(uv.x*2.3+sd*50.,uv.y*.22))*vn(uv*.7+sd*9.);fC*=1.-.45*grime*smoothstep(0.,1.,.4+.6*uv.y/H);fC*=mix(.62,1.,smoothstep(0.,.9,uv.y+.35*vn(uv*2.)));
 if(nb<.5||uv.y<0.||uv.y>H+.6){return;}
 float b=L/nb,bi=clamp(floor(uv.x/b),0.,nb-1.);vec2 p;p.x=uv.x-(bi+.5)*b;
 #ifdef LOW
 if(w>.085&&st!=3&&st!=4){ // vue lointaine : mêmes baies, volets et lumières, sans le détail
  if(uv.y<g){if(shop){float sid=floor(bi/2.)+sd*331.;fC=mix(fC,shopC(h11(sid)),.6)*.8;fE=vec3(1.,.74,.46)*uShop*.22*step(.35,h11(sid*1.7+3.));}else fC*=st==6?.6:.85;return;}
  float fh=(H-g)/max(n,1.),fi=clamp(floor((uv.y-g)/fh),0.,n-1.),hw=st==5?b*.5-.28:min(b*.21,.62),y0=st==5?.8:st==2?.12:(fh<2.6?.7:.42),y1=fh-(st==5?.35:st==2?.55:(fh<2.6?.45:.6));p.y=uv.y-g-fi*fh;float wid=bi+fi*37.+sd*977.;
  if(st!=5)fC=mix(fC,stone*1.05,aaS(p.y-.1,w)*.7);float sy=abs(p.y-(y0+y1)*.5)-(y1-y0)*.5;
  if(st<2&&b>hw*4.1&&h11(sd*23.)<.85)fC=mix(fC,shutC(h11(sd*41.))*.8,aaS(max(abs(abs(p.x)-hw*1.5-.05)-hw*.48,sy),w));
  if(st!=5)fC=mix(fC,stone,aaS(max(abs(p.x)-hw,sy)-.15,w)*.6);float a=aaS(max(abs(p.x)-hw,sy),w);
  fC=mix(fC,vec3(.10,.10,.105),a);fR=mix(fR,.3,a);fE=mix(vec3(1.,.42,.13),vec3(1.,.62,.32),h11(wid*3.))*step(1.-uLit,h11(wid*7.7))*.6*a;return;}
 #endif
 // --- bandeaux et corniche en pierre
 float top=H-uv.y;
 if(top<.42&&st!=5){float s=smoothstep(.42-w,.42-w-.02,top);fC=mix(fC,st==0?brick*1.08:stone*1.05,s);fN=mix(fN,vec3(0.,sin(top*30.)*.7,1.),s);}
 else fC*=mix(.55,1.,smoothstep(.42,1.05,top));
 if(st==3){float px=b*.5-abs(p.x);float s=aaS(px-.42,w)*step(g,uv.y);fC=mix(fC,stone*1.18,s);fN.x+=s*(1.-smoothstep(0.,.08,abs(px-.42)))*sign(p.x)*-1.1;
  float bandy=abs(uv.y-g+.25);float s2=aaS(bandy-.3,w);fC=mix(fC,stone*1.18,s2);
  if(uv.y<g-.5){float jr=fract(uv.y/.55);float q=fract(uv.y/1.1);fC=mix(q<.5?brick:stone*1.12,vec3(.25),.35*aaS(abs(jr-.5)-.47,-.02));}}
 float D=.24,hw,y0,y1,s;vec2 q;bool arch=false;float wid,fi;
 if(uv.y<g&&(st!=4)){ // ---------- rez-de-chaussée
  wid=bi+sd*977.;p.y=uv.y;
  if(st==6||st==3){ // arcades
   hw=b*.5-(st==6?.55:1.25);y0=st==3?.0:-.3;y1=g-(st==6?.5:.9);D=st==6?3.4:.5;s=sArch(p,hw,y0,y1);
   float ring=aaS(abs(s-.17)-.17,w);fC=mix(fC,stone*1.12,ring);fN.xy+=ring*normalize(p-vec2(0.,y1-hw)+1e-3)*(1.-smoothstep(0.,.07,abs(s-.32)))*.8;
   if(s<w){float a=aaS(s,w);vec2 o=p+d.xy/d.z*D;float s2=sArch(o,hw,y0,y1);vec3 c,e=vec3(0.);float r=.7,m=0.;
    if(st==6){ // galerie couverte : mur du fond éclairé, vitrines
     vec2 o2=vec2(uv.x+d.x/d.z*D,p.y+d.y/d.z*D);float gx=fract(o2.x/b)-.5;c=stone*.55;float gl=max(abs(gx)*b-(b*.5-.5),max(.4-o2.y,o2.y-3.3));float lt=h11(floor(o2.x/b)+sd*77.);
     if(gl<0.){c=vec3(.05,.055,.06);r=.08;e=vec3(1.,.72,.42)*uShop*(.35+.4*vn(o2*3.))*step(uClosed*.6,lt)*.9;if(abs(gx)*b<.04)c=vec3(.12),e*=0.;}
     if(o2.y<0.||o2.y>g-.1){c=vec3(.3,.25,.2);}
     float fl2=.35+.65*clamp(1.-(o2.y/g),0.,1.);c*=fl2;e+=c*vec3(1.,.66,.36)*uLamp*.42;fN=vec3(0.,0.,1.);}
    else{c=vec3(.16,.075,.04)*(.8+.4*vn(vec2(o.x*22.,o.y*1.5)));float pn2=max(abs(fract(o.x/.8)-.5)*.8-.33,abs(fract(o.y/1.2)-.5)*1.2-.5);c*=mix(1.,.55,aaS(abs(pn2)-.025,w));if(s2>0.)c=stone*.75;fN=vec3(0.,0.,1.);}
    fC=mix(fC,c,a);fE=e*a;fR=mix(fR,r,a);}
   return;}
  if(shop){ // devanture
   float sid=floor(bi/2.)+sd*331.,lt=h11(sid*1.7+3.);vec3 sc=shopC(h11(sid));float gw=mod(bi,2.);bool pair=bi+1.<nb||gw>.5;
   float fy=min(g-.35,3.95),sy=fy-.62;if(uv.y<fy){float edge=min(uv.x-floor(bi/2.)*2.*b,min(L,(floor(bi/2.)+1.)*2.*b)-uv.x);if(edge<.16)return;
    fC=sc;fR=.42;fN=vec3(0.,0.,1.);
    if(uv.y>sy){float by=(uv.y-sy)/.62;fN.y=(1.-smoothstep(0.,.08,by))*-.8+smoothstep(.9,1.,by)*.8;
     fE=sc*uShop*.35*step(.35,lt);return;}
    fC*=mix(.45,1.,smoothstep(0.,.35,sy-uv.y));
    bool door=h11(sid+9.)<.5?gw<.5:gw>.5;hw=b*.5-.14;y0=door&&hw<1.6?.06:.5;y1=sy-.16;s=sBox(p,vec2(0.,(y0+y1)*.5),vec2(hw,(y1-y0)*.5));
    if(s>0.){float pn2=abs(sBox(p,vec2(0.,.26),vec2(hw-.12,.13)));fC*=mix(1.,.6,aaS(pn2-.015,w));return;}
    if(h11(sid+5.)<uClosed*.62){float z=uv.y*9.;fC=vec3(.36,.37,.38)*(.75+.3*vn(uv*vec2(2.,6.)));fN=vec3(0.,cos(z*6.283)*.6*clamp(.03/w,0.,1.),1.);fR=.5;fM=.5;
     float tg=vn(uv*1.7+sid*7.);fC=mix(fC,shopC(h11(sid+2.))*3.,smoothstep(.62,.66,tg)*.5);return;}
    vec2 o=p+d.xy/d.z*2.6;vec2 rm=vec2(hw+.05,y1+.1);float tz=2.6;vec3 ic;float tx=(sign(d.x)*rm.x-p.x)/(d.x+1e-4)*d.z;float ty=((d.y>0.?rm.y:0.02)-p.y)/(d.y+1e-4)*d.z;tz=min(tz,min(tx,ty));vec3 hit=vec3(p+d.xy/d.z*tz,tz);
    if(tz==ty)ic=d.y>0.?vec3(.9,.85,.75):vec3(.36,.27,.19);else{vec2 sh=tz==tx?hit.zy:hit.xy;vec2 c2=floor(sh/vec2(.23,.46));float ob=h21(c2+sid);vec3 gc=mix(vec3(.42,.33,.24),.4+.4*cos(6.283*(ob+vec3(0.,.12,.25))),.6)*(.55+.6*h21(c2+3.));float bx=step(.12,fract(sh.x/.23))*step(fract(sh.y/.46),.35+.5*ob);ic=mix(vec3(.55,.47,.38),gc,bx*step(.4,sh.y)*step(sh.y,2.3));}
    float day=.05+.0*uShop;fC=vec3(.04);fR=.06;fM=.0;fE=ic*(uShop*step(.18,lt)*vec3(1.,.82,.58)*(1.15-.25*tz)*.75);fC+=ic*.10;
    float mu=min(abs(p.x)-.03,99.);float fr=min(-s,abs(abs(p.x)-hw*.0)+(door?0.:9.));if(fr<.05){fC=sc*1.2;fR=.4;fE*=0.;}return;}
   fC=mix(fC,stone,aaS(abs(uv.y-g+.12)-.12,w)*.9);return;}
  // porte cochère / fenêtre à grille
  float dbay=floor(h11(sd*53.)*nb);bool door=bi==dbay;hw=door?min(b*.36,1.15):min(b*.22,.6);y0=door?-.2:1.15;y1=min(g-.55,door?3.2:3.);if(g<2.8)y1=g-.35;D=.32;
  s=door?sArch(p,hw,y0,y1):sBox(p,vec2(0.,(y0+y1)*.5),vec2(hw,(y1-y0)*.5));
  float ring=aaS(abs(s-.11)-.11,w);fC=mix(fC,stone*1.02,ring*.92);if(ring>.5)fR=.85;
  if(s<w){float a=aaS(s,w);vec2 o=p+d.xy/d.z*D;float s2=door?sArch(o,hw,y0,y1):sBox(o,vec2(0.,(y0+y1)*.5),vec2(hw,(y1-y0)*.5));vec3 c;float r=.6;
   if(s2>0.){c=stone*.6;}else if(door){vec3 dc=mix(shutC(h11(sd*71.)),vec3(.2,.1,.05),step(.5,h11(sd*13.)));c=dc*.75*(.85+.3*vn(vec2(o.x*30.,o.y*2.)));vec2 pq=vec2(abs(o.x)-hw*.5,mod(o.y,1.05)-.52);float bx=max(abs(pq.x)-hw*.34,abs(pq.y)-.4);c*=mix(1.,.5,aaS(abs(bx)-.02,w));c*=mix(1.,.25,aaS(abs(o.x)-.012,w));}
   else{c=vec3(.03);r=.1;float bars=aaS(abs(fract(p.x/.13)-.5)*.13-.012,w*.6)+aaS(abs(fract(p.y/.6)-.5)*.6-.012,w*.6);float lit=step(1.-uLit*.6,h11(wid*3.1));fE=vec3(1.,.63,.32)*lit*.55*(.7+.5*vn(o*4.))*a*(1.-clamp(bars,0.,1.));c=mix(c,vec3(.02),clamp(bars,0.,1.));}
   fC=mix(fC,c,a);fR=mix(fR,r,a);fN=mix(fN,vec3(0.,0.,1.),a);}
  if(!shop)fC=mix(fC,stone,aaS(abs(uv.y-g+.09)-.09,w)*.8);return;}
 if(st==4){ // ---------- église : hautes lancettes
  p.y=uv.y;hw=min(.75,b*.18);y0=H*.38;y1=H*.84;s=sArch(p,hw,y0,y1);float pil=b*.5-abs(p.x);fC*=mix(.72,1.,smoothstep(.45,.5,pil))*1.02;fN.x+=(1.-smoothstep(0.,.1,abs(pil-.47)))*-sign(p.x)*1.2;
  float ring=aaS(abs(s-.2)-.2,w);fC=mix(fC,brick*1.2,ring);if(H>7.&&s<w){float a=aaS(s,w);vec2 o=p+d.xy/d.z*.55;float s2=sArch(o,hw,y0,y1);vec3 c=s2>0.?brick*.55:mix(vec3(.02),.045*(.6+.4*cos(6.28*(h21(floor(o*5.))+vec3(0.,.33,.67)))),step(.12,min(fract(o.x*5.),fract(o.y*5.))));fC=mix(fC,c,a);fR=mix(fR,.25,a);fN=mix(fN,vec3(0.,0.,1.),a);}
  return;}
 // ---------- étages
 float fh=(H-g)/max(n,1.);fi=clamp(floor((uv.y-g)/fh),0.,n-1.);p.y=uv.y-g-fi*fh;wid=bi+fi*37.+sd*977.;
 if(st==3){hw=1.05;y0=.35;y1=min(fh-.9,4.6);}else if(st==5){hw=b*.5-.28;y0=.8;y1=fh-.35;}else{hw=min(b*.21,.62);y0=st==2?.12:(fh<2.6?.7:.42);y1=fh-(st==2?.55:(fh<2.6?.45:.6));}
 float band=st==5?0.:aaS(abs(p.y-.0)-.1,w)*step(.5,fi+1.);if(st!=5){fC=mix(fC,st==1?fC*1.12:stone*1.05,band);fN.y+=band*(1.-smoothstep(0.,.04,abs(p.y-.09)))*.9;fC*=mix(1.,.72,smoothstep(.35,.0,fh-p.y)*step(fi,n-1.5));}
 vec2 c0=vec2(0.,(y0+y1)*.5),hs=vec2(hw,(y1-y0)*.5);bool mit=(st==0||st==1)&&fi==n-1.&&n>2.&&h11(sd*91.)<.45; // mirandes sous le toit
 if(mit){y0=fh*.42;y1=min(fh-.35,y0+1.);hw=.46;s=sArch(p,hw,y0,y1);}else s=(st==0&&h11(sd*5.)<.4)?max(sBox(p,c0,hs),length(p-vec2(0.,y1-hw*2.2))-hw*2.2):sBox(p,c0,hs);
 if(st!=5){float ring=aaS(abs(s-.09)-.09,w);fC=mix(fC,(st==1?mix(stone,vec3(.62,.36,.26),step(.6,h11(sd*3.))):stone)*1.06,ring);fN.xy+=ring*(1.-smoothstep(0.,.035,abs(s-.17)))*normalize((p-c0)/hs+1e-3)*.7;
  float sill=sBox(p,vec2(0.,y0-.06),vec2(hw+.2,.06));fC=mix(fC,stone*1.15,aaS(sill,w));fC*=mix(1.,.65,aaS(sBox(p,vec2(0.,y0-.24),vec2(hw+.18,.1)),.08));}
 bool vol=(st==0||st==1)&&!mit&&b>hw*4.1&&h11(sd*23.)<.85;vec3 vc=shutC(h11(sd*41.));bool shut=vol&&h11(wid*2.3)<.13+.25*uClosed;
 if(vol&&!shut){float vx=abs(p.x)-hw*1.5-.05;float vs=max(abs(vx)-hw*.48,abs(p.y-c0.y)-hs.y);fC*=mix(1.,.55,aaS(vs-.05,.05));if(vs<w){float a=aaS(vs,w);float sl=p.y/.055;vec3 c=vc*(.86+.2*vn(uv*4.));float in2=step(vs,-.06);float k=clamp(.02/w,0.,1.);c*=1.-in2*k*.45*smoothstep(.55,1.,fract(sl));fC=mix(fC,c,a);fN=mix(fN,vec3(0.,in2*k*.6*(.5-fract(sl)),1.),a);fR=mix(fR,.6,a);}}
 if(s<w){float a=aaS(s,w);if(shut)D=.05;if(st==5)D=.14;vec2 o=p+d.xy/d.z*D;float s2=mit?sArch(o,hw,y0,y1):sBox(o,c0,hs);vec3 c;float r=.75,m=0.;vec3 e=vec3(0.),nn=vec3(0.,0.,1.);
  if(s2>0.){c=stone*.72;nn=normalize(vec3(-(o-c0)/hs*.8,.5));}
  else if(shut){float sl=o.y/.055;c=vc*(.85+.2*vn(uv*4.))*(1.-.4*clamp(.02/w,0.,1.)*smoothstep(.55,1.,fract(sl)));c*=mix(1.,.3,aaS(abs(o.x)-.01,w));r=.6;}
  else{float fr=-s2;float mul=abs(o.x);float hz=abs(fract((o.y-y0)/((y1-y0)/3.))-.5);float ba=min(fr-.055,mul-.045);if(st!=5&&!mit)ba=min(ba,(.5-hz)*(y1-y0)/3.-.016);float f=aaS(ba,w);
   float lh=h11(wid*7.7);float lit=step(1.-uLit,lh);float cur=smoothstep(.15,.9,abs(o.x)/hw+.25*sin(o.x*40.)*.3);vec3 wc=mix(vec3(1.,.42,.13),vec3(1.,.62,.32),h11(wid*3.));if(h11(wid*11.)<.06)wc=vec3(.45,.6,1.);
   c=mix(vec3(.035,.038,.042),vec3(.42,.40,.37),cur*.55*step(.4,h11(wid*5.)));r=mix(.05,.12,h11(wid));m=.12;e=wc*lit*(.35+.5*cur)*(.55+.45*smoothstep(y0,y1,o.y))*1.15;
   nn=vec3((vn(vec2(wid*3.,1.))-.5)*.05,(vn(vec2(1.,wid*3.))-.5)*.05,1.);vec3 frc=st==5?vec3(.2):h11(sd*61.)<.7?vec3(.74,.73,.69):vec3(.30,.33,.32);c=mix(c,frc,f);r=mix(r,.5,f);e*=1.-f;m*=1.-f;c*=mix(.45,1.,smoothstep(0.,.35,y1-o.y));}
  fC=mix(fC,c,a);fR=mix(fR,r,a);fM=m*a;fE=e*a;fN=mix(fN,nn,a);}
}`;
export function facadeMaterial(tex,facTex){return patch(new THREE.MeshStandardMaterial({side:THREE.DoubleSide}),{key:'facade',
 uniforms:{uFac:{value:facTex},tBrick:{value:tex.brick_d},tBrickN:{value:tex.brick_n},tPl:{value:tex.plaster_d},tPlN:{value:tex.plaster_n}},
 vPars:'attribute float fid;attribute vec2 fuv;flat varying float vFid;varying vec2 vFuv;varying vec3 vFn;',vMain:'\nvFid=fid;vFuv=fuv;vFn=normal;',
 fPars:F,color:'facade();if(int(texelFetch(uFac,ivec2(int(vFid+.5)%256*2,int(vFid+.5)/256),0).z+.5)==3)fE+=fC*vec3(1.,.66,.36)*uLamp*(.05+.16*exp(-max(vFuv.y,0.)*.12));diffuseColor.rgb=fC*mix(1.,.72,uWet*smoothstep(3.,0.,vFuv.y));',rough:'roughnessFactor=clamp(fR,.04,1.);',metal:'metalnessFactor=fM;',
 normal:'{vec3 N0=normalize(vFn),T0=vec3(-N0.z,0.,N0.x);normal=normalize((viewMatrix*vec4(normalize(T0*fN.x+vec3(0.,1.,0.)*fN.y+N0*fN.z),0.)).xyz);}',emissive:'totalEmissiveRadiance+=fE;'})}
