// Ciel, soleil réel de Toulouse, météo en direct (Open-Meteo), pluie / neige
import * as THREE from 'three';import {U} from './light.js';
const ss=(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const LAT=43.6045,LON=1.444;
// Dernier relevé connu, utilisé seulement si l'API est injoignable
const SNAP={time:'2026-12-28T22:45',temperature_2m:10.5,precipitation:0,rain:0,snowfall:0,weather_code:3,cloud_cover:96,wind_speed_10m:8.4,wind_direction_10m:313,visibility:22740,relative_humidity_2m:93};
export async function fetchWeather(){try{const c=new AbortController();const t=setTimeout(()=>c.abort(),6000);const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&current=temperature_2m,relative_humidity_2m,precipitation,rain,snowfall,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,visibility&timezone=Europe%2FParis`,{signal:c.signal});clearTimeout(t);if(!r.ok)throw 0;return{...(await r.json()).current,live:true}}catch{return{...SNAP,live:false}}}
export const PRESETS={clair:{weather_code:0,cloud_cover:8,precipitation:0,wind_speed_10m:8,visibility:4e4},nuageux:{weather_code:3,cloud_cover:92,precipitation:0,wind_speed_10m:14,visibility:2e4},pluie:{weather_code:63,cloud_cover:100,precipitation:3,wind_speed_10m:22,visibility:6e3},orage:{weather_code:95,cloud_cover:100,precipitation:7,wind_speed_10m:40,visibility:4e3},brouillard:{weather_code:45,cloud_cover:100,precipitation:0,wind_speed_10m:3,visibility:120},neige:{weather_code:73,cloud_cover:100,precipitation:1.5,wind_speed_10m:9,visibility:1500}};
export const label=c=>c===0?'Ciel clair':c<=2?'Peu nuageux':c===3?'Couvert':c<=48?'Brouillard':c<=57?'Bruine':c<=67?'Pluie':c<=77?'Neige':c<=82?'Averses':c<=86?'Averses de neige':'Orage';
export function sunPos(date){const r=Math.PI/180,d=date/864e5+2440587.5-2451545,g=(357.529+.98560028*d)*r,q=280.459+.98564736*d,l=(q+1.915*Math.sin(g)+.02*Math.sin(2*g))*r,e=23.439*r,ra=Math.atan2(Math.cos(e)*Math.sin(l),Math.cos(l)),dec=Math.asin(Math.sin(e)*Math.sin(l)),gm=(18.697374558+24.06570982441908*d)%24,ha=(gm*15+LON)*r-ra,la=LAT*r;
 const alt=Math.asin(Math.sin(la)*Math.sin(dec)+Math.cos(la)*Math.cos(dec)*Math.cos(ha)),az=Math.atan2(-Math.sin(ha),Math.tan(dec)*Math.cos(la)-Math.sin(la)*Math.cos(ha));return{alt,az}}
export const parisHour=d=>{const p=new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(d);return+p.find(x=>x.type==='hour').value%24+p.find(x=>x.type==='minute').value/60};
const K=[[-12,'#05070f','#0d1019',.0],[-6,'#0c1636','#34304a',.0],[-1,'#24407c','#d98a58',.0],[4,'#3d6cae','#f3bd86',.35],[15,'#2f70c6','#b9d3ec',.8],[60,'#1f5fbe','#a9cdf0',1]].map(k=>[k[0],new THREE.Color(k[1]),new THREE.Color(k[2]),k[3]]);
export class Sky{
 constructor(scene,renderer){this.scene=scene;this.r=renderer;this.pm=new THREE.PMREMGenerator(renderer);
  this.u={zen:{value:new THREE.Color},hor:{value:new THREE.Color},cl:{value:new THREE.Color},cd:{value:new THREE.Color},sc:{value:new THREE.Color},sun:{value:new THREE.Vector3},cov:{value:0},star:{value:0},uT:{value:0},wind:{value:new THREE.Vector2},flash:{value:0}};
  const mat=()=>new THREE.ShaderMaterial({uniforms:this.u,side:THREE.BackSide,depthWrite:false,fog:false,vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader:`varying vec3 d;uniform vec3 zen,hor,cl,cd,sc,sun;uniform float cov,star,uT,flash;uniform vec2 wind;
  float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
  void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,zen,pow(y,.48));float sd=max(dot(v,sun),0.);c+=sc*(pow(sd,900.)*18.+pow(sd,40.)*.35+pow(sd,6.)*.12)*(1.-cov*.9);
  if(star>0.){vec2 q=v.xz/(1.+y)*190.;float s=h(floor(q));c+=star*step(.9955,s)*smoothstep(.45,.0,length(fract(q)-.5))*(.4+.6*fract(s*991.))*smoothstep(.05,.4,y);}
  vec2 p=v.xz/(y+.16)*1.15+wind*uT;float f=fb(p+fb(p*.6)*.7);float th=mix(.78,.12,cov);float m=smoothstep(th,th+.26,f)*smoothstep(-.02,.13,v.y);float sh=fb(p*1.25+sun.xz*.35+3.);vec3 cc=mix(cl,cd,smoothstep(.25,.75,mix(sh,f,.5)));cc+=sc*pow(sd,8.)*.5*(1.-cov*.7);c=mix(c,cc,m*.97);c=mix(c,mix(hor,cd,cov*.6),smoothstep(.12,-.02,v.y));c+=flash*vec3(.6,.7,1.)*(.4+f);gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`});
  const g=new THREE.SphereGeometry(50,48,24);this.dome=new THREE.Mesh(g,mat());this.dome.frustumCulled=false;this.dome.renderOrder=5;scene.add(this.dome);this.es=new THREE.Scene;this.es.add(new THREE.Mesh(g,mat()));
  this.sun=new THREE.DirectionalLight(0xffffff,0);this.sun.castShadow=true;Object.assign(this.sun.shadow.camera,{left:-75,right:75,top:75,bottom:-75,near:1,far:320});this.sun.shadow.bias=-.0004;this.sun.shadow.normalBias=.06;scene.add(this.sun,this.sun.target);
  scene.fog=new THREE.FogExp2(0,.001);this.dir=new THREE.Vector3(0,1,0);this.makeRain();this.flashT=8;this.sel={hour:'reel',met:'reel'}}
 makeRain(){const n=9000,p=new Float32Array(n*6),e=new Float32Array(n*2);for(let i=0;i<n;i++){const x=Math.random()*40,y=Math.random()*24,z=Math.random()*40;for(let k=0;k<2;k++){p.set([x,y,z],i*6+k*3);e[i*2+k]=k}}
  const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('e',new THREE.BufferAttribute(e,1));this.ru={t:{value:0},c:{value:new THREE.Vector3},w:{value:new THREE.Vector2},a:{value:0},col:{value:new THREE.Color}};
  const V=`uniform float t;uniform vec3 c;uniform vec2 w;attribute float e;varying float f;void main(){float sp=SPEED;vec3 p=position;p.y-=t*sp;p.xz+=w*t;SWAY p=mod(p-c+vec3(20.,12.,20.),vec3(40.,24.,40.))+c-vec3(20.,12.,20.);p.y+=e*LEN;p.xz-=e*w*LEN/sp;f=smoothstep(20.,4.,length(p-c));vec4 q=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp(60./-q.z,1.5,9.);}`;
  const mk=(P,sp,len,sw,al)=>new THREE.ShaderMaterial({uniforms:this.ru,transparent:true,depthWrite:false,vertexShader:V.replace(/SPEED/g,sp).replace(/LEN/g,len).replace('SWAY',sw),fragmentShader:`uniform vec3 col;uniform float a;varying float f;void main(){${P?'float r=length(gl_PointCoord-.5);if(r>.5)discard;':''}gl_FragColor=vec4(col,a*f*${al});}`});
  this.rain=new THREE.LineSegments(g,mk(0,'19.','.5','','.32'));this.snow=new THREE.Points(g,mk(1,'1.6','0.','p.x+=sin(t+position.z*3.)*.4;','.9'));for(const o of[this.rain,this.snow]){o.frustumCulled=false;o.visible=false;this.scene.add(o)}}
 now(){const d=new Date;const h={matin:9,midi:13,soir:17.35,nuit:22.5}[this.sel.hour];if(h===undefined)return d;return new Date(+d+(h-parisHour(d))*36e5)}
 apply(live){if(live)this.live=live;const w=this.sel.met==='reel'?this.live:{...this.live,...PRESETS[this.sel.met]};this.w=w;const date=this.now(),{alt,az}=sunPos(date),deg=alt*57.2958,hr=parisHour(date);
  let i=0;while(i<K.length-2&&deg>K[i+1][0])i++;const a=K[i],b=K[i+1],t=Math.min(1,Math.max(0,(deg-a[0])/(b[0]-a[0]))),cov=w.cloud_cover/100,u=this.u,day=ss(deg,-7,8),night=1-ss(deg,-6,1);
  u.zen.value.lerpColors(a[1],b[1],t);u.hor.value.lerpColors(a[2],b[2],t);const gl=.03+.5*day,grey=new THREE.Color(gl,gl*1.03,gl*1.08);if(night>.5)grey.setRGB(.030,.024,.022);
  u.zen.value.lerp(grey,cov*.85);u.hor.value.lerp(grey,cov*.8);
  const warm=ss(deg,14,1)*day;u.cl.value.setRGB(.95,.95,.97).lerp(new THREE.Color(1,.62,.42),warm).multiplyScalar(.05+.95*day*(1-cov*.38));u.cd.value.setRGB(.50,.54,.60).lerp(new THREE.Color(.45,.36,.42),warm).multiplyScalar(.03+.97*day*(1-cov*.4));if(night>.3){u.cl.value.lerp(new THREE.Color(.052,.038,.030),night);u.cd.value.lerp(new THREE.Color(.019,.016,.017),night)}
  if(w.precipitation>1&&day>.3){u.cl.value.multiplyScalar(.72);u.cd.value.multiplyScalar(.7);u.zen.value.multiplyScalar(.75)}
  const sd=new THREE.Vector3(Math.sin(az)*Math.cos(alt),Math.sin(alt),-Math.cos(az)*Math.cos(alt));u.sun.value.copy(sd);u.cov.value=cov;u.star.value=night*Math.max(0,1-cov*1.3);u.sc.value.setRGB(1,.82,.62).multiplyScalar(day);
  const ws=w.wind_speed_10m/3.6,wa=(w.wind_direction_10m+180)*Math.PI/180;u.wind.value.set(-Math.sin(wa),Math.cos(wa)).multiplyScalar(ws*.0016);this.ru.w.value.set(Math.sin(wa),-Math.cos(wa)).multiplyScalar(ws*.5);this.wind=ws;
  const sunI=(a[3]+(b[3]-a[3])*t)*(1-cov*.93);this.moon=night>.6;if(this.moon){this.dir.set(.45,.75,.35).normalize();this.sun.color.set('#8fa8d8');this.sun.intensity=.10*(1-cov*.85)}else{this.dir.copy(sd);if(this.dir.y<.05)this.dir.y=.05;this.sun.color.set('#fff1dd').lerp(new THREE.Color('#ff9a50'),ss(deg,18,2));this.sun.intensity=4.6*sunI}
  this.scene.fog.color.copy(u.hor.value).lerp(u.cd.value,cov*.5);if(night>.5)this.scene.fog.color.setRGB(.022,.018,.018);const fogW=w.visibility<1000||w.weather_code===45||w.weather_code===48;if(fogW&&night>.5)this.scene.fog.color.setRGB(.085,.055,.035);
  this.scene.fog.density=Math.min(.035,Math.max(.0007,2.6/Math.max(w.visibility,60)));
  const snow=[71,73,75,77,85,86].includes(w.weather_code),wet=w.precipitation>0||[51,53,55,61,63,65,80,81,82,95,96,99].includes(w.weather_code);
  this.rainI=wet&&!snow?Math.min(1,.3+w.precipitation/5):0;this.rain.visible=this.rainI>0;this.snow.visible=snow;this.ru.a.value=snow?1:this.rainI;this.ru.col.value.setScalar(.10+.6*day);this.rain.geometry.setDrawRange(0,snow?18000:Math.floor(18000*Math.max(.25,this.rainI)/2)*2);
  U.uWet.value=wet&&!snow?1:Math.max(0,((w.relative_humidity_2m||60)-80)/40);U.uRain.value=this.rainI;U.uSnow.value=snow?1:0;U.uLamp.value=ss(deg,2,-5)*4.6;this.night=night;this.day=day;this.clair=1-.45*cov;
  const ev=(hr>=17||hr<1)?1:hr<6?.12:hr<9?.6:.1;U.uLit.value=night*(hr>=18&&hr<23?.42:hr>=23||hr<1?.2:hr<6?.05:.3)*ev;U.uClosed.value=hr>=20||hr<8?1:0;U.uShop.value=(night>.2?1:.35)*(hr<1.5||hr>7?1:.35);
  this.storm=w.weather_code>=95;this.r.toneMappingExposure=THREE.MathUtils.lerp(1.0,1.22,night)*(1+.35*cov*day);
  this.scene.environmentIntensity=THREE.MathUtils.lerp(1.15,2.2,night);this.env();return{w,hr,deg}}
 env(){const tm=this.r.toneMapping;this.r.toneMapping=THREE.NoToneMapping;const o=this.rt;this.rt=this.pm.fromScene(this.es,0,.1,100);this.r.toneMapping=tm;this.scene.environment=this.rt.texture;o?.dispose()}
 update(dt,cam,snd){this.u.uT.value+=dt;this.ru.t.value+=dt;this.ru.c.value.copy(cam.position);const f=this.u.flash;f.value*=Math.exp(-dt*7);if(this.storm&&(this.flashT-=dt)<0){this.flashT=6+Math.random()*14;f.value=1.4;snd?.thunder(1+Math.random()*3)}
  const s=this.sun,g=150/2048*2;const x=Math.round(cam.position.x/g)*g,z=Math.round(cam.position.z/g)*g;s.target.position.set(x,cam.position.y,z);s.position.copy(s.target.position).addScaledVector(this.dir,170)}
}
