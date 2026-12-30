// Tous les sons sont synthétisés
export class Snd{
 constructor(){this.on=true}
 init(){if(this.c){this.c.resume();return}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=this.c=new C;this.m=c.createGain();this.m.gain.value=.7;const l=c.createDynamicsCompressor();this.m.connect(l).connect(c.destination);
  const n=this.nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const ir=c.createBuffer(2,c.sampleRate*1.3,c.sampleRate);for(let k=0;k<2;k++){const a=ir.getChannelData(k);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/a.length,3.2)}this.rv=c.createConvolver();this.rv.buffer=ir;const rg=c.createGain();rg.gain.value=.22;this.rv.connect(rg).connect(this.m);
  // écho long de la basilique
  const i2=c.createBuffer(2,c.sampleRate*4.2,c.sampleRate);for(let k=0;k<2;k++){const a=i2.getChannelData(k);let y=0;for(let i=0;i<a.length;i++){const t=i/a.length;y+=((Math.random()*2-1)-y)*(.55-.42*t);a[i]=y*Math.pow(1-t,2.6)*Math.min(1,i/900)}}this.r2=c.createConvolver();this.r2.buffer=i2;this.g2=c.createGain();this.g2.gain.value=0;this.r2.connect(this.g2).connect(this.m);this.rg=rg;
  const loop=(f,q,type)=>{const s=c.createBufferSource();s.buffer=n;s.loop=true;const b=c.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const g=c.createGain();g.gain.value=0;s.connect(b).connect(g).connect(this.m);s.start();return g};this.rainG=loop(2600,.4,'bandpass');this.windG=loop(260,.7,'lowpass')}
 mute(v){this.on=!v;if(this.m)this.m.gain.value=v?0:.7}
 amb(r,w){this.am=[r,w];if(!this.c)return;if(this.nef){r*=.12;w*=.1}const t=this.c.currentTime;this.rainG.gain.setTargetAtTime(r*.16,t,.5);this.windG.gain.setTargetAtTime(.03+Math.min(.22,w*.014),t,.8)}
 out(v,pan=0){const g=this.c.createGain();g.gain.value=v;const p=this.c.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan));g.connect(p);p.connect(this.m);p.connect(this.rv);if(this.nef)p.connect(this.r2);return g}
 eglise(v){if(!this.c||this.nef===v)return;this.nef=v;const t=this.c.currentTime;this.g2.gain.setTargetAtTime(v?.75:0,t,v?.2:.9);this.rg.gain.setTargetAtTime(v?.05:.22,t,.3);this.amb(...(this.am||[0,0]))}
 noise(o,f,q,d,v,type='bandpass',at=0){const c=this.c,t=c.currentTime+at,s=c.createBufferSource();s.buffer=this.nb;const b=c.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const g=c.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0005,t+d);s.connect(b).connect(g).connect(o);s.start(t,Math.random());s.stop(t+d)}
 tone(o,f,d,v,type='sine',at=0,f2){const c=this.c,t=c.currentTime+at,s=c.createOscillator();s.type=type;s.frequency.setValueAtTime(f,t);if(f2)s.frequency.exponentialRampToValueAtTime(f2,t+d);const g=c.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0005,t+d);s.connect(g).connect(o);s.start(t);s.stop(t+d)}
 hit(mat,v,dist=1,pan=0){if(!this.c)return;v=Math.min(1,v)*Math.min(1,5/(dist+2));if(v<.01)return;const o=this.out(v,pan),r=.9+Math.random()*.25;
  if(mat==='glass'){this.noise(o,5200*r,.8,.28,.9,'highpass');for(let i=0;i<9;i++)this.tone(o,(2200+Math.random()*5200),.08+Math.random()*.25,.22,'sine',Math.random()*.16)}
  else if(mat==='metal'){for(const k of[1,2.76,5.4,8.9])this.tone(o,430*r*k,.5/k+.08,.3/Math.sqrt(k));this.noise(o,3000,1,.04,.5)}
  else if(mat==='wood'){this.tone(o,190*r,.13,.8,'triangle',0,120);this.noise(o,900,1.2,.07,.6)}
  else if(mat==='clay'){this.noise(o,1900*r,1,.2,.9);for(let i=0;i<5;i++)this.tone(o,900+Math.random()*1500,.07,.2,'triangle',Math.random()*.1)}
  else if(mat==='soft')this.noise(o,300,.6,.16,.9,'lowpass');
  else{this.noise(o,1500*r,.9,.055,1);this.tone(o,240*r,.09,.6,'triangle',0,110);this.noise(o,4200*r,2,.03,.45)}}
 splash(v){if(!this.c)return;const o=this.out(.7*v);this.noise(o,700,.6,.35,.9,'lowpass');this.noise(o,2600,.7,.5,.4,'bandpass',.04)}
 whoosh(p){if(!this.c)return;this.noise(this.out(.5*p),700,1.1,.25,.6)}
 step(run,wet){if(!this.c)return;const o=this.out(run?.2:.11);this.noise(o,420+Math.random()*250,.8,.07,.9);this.noise(o,wet?3800:2100,1,wet?.12:.03,wet?.4:.25)}
 pick(){if(!this.c)return;const o=this.out(.4);this.noise(o,1300,1,.05,.8);this.noise(o,700,1,.06,.6,'bandpass',.05)}
 bell(){if(!this.c)return;const o=this.out(.2,-.3);for(const[k,a]of[[.5,.6],[1,1],[1.19,.6],[1.5,.4],[2,.5],[2.7,.25]])this.tone(o,262*k,4.5/Math.sqrt(k),a*.35)}
 sonnette(){if(!this.c)return;const o=this.out(.28);for(const t of[0,.13])for(const[f,a]of[[2480,.6],[3720,.3],[5230,.15]])this.tone(o,f,.5,a,'sine',t)}
 verrou(){if(!this.c)return;const o=this.out(.4);this.tone(o,900,.07,.5,'square',0,300);this.noise(o,2400,1,.05,.8);this.noise(o,1100,1,.06,.7,'bandpass',.09)}
 // --- combat
 arme(w,v=1,pan=0){if(!this.c||v<.02)return;const o=this.out(.75*v,pan);[()=>this.noise(o,700,1.1,.2,.5),()=>{this.noise(o,900,.5,.32,1.4,'lowpass');this.tone(o,120,.2,.9,'triangle',0,45);this.noise(o,3200,.7,.1,.6)},()=>{this.noise(o,2100+Math.random()*500,.8,.05,.55);this.tone(o,210,.05,.4,'square',0,110)},()=>{this.noise(o,420,.7,.3,1.1,'lowpass');this.tone(o,190,.22,.8,'sine',0,60)},()=>{this.tone(o,1500,.4,.35,'sawtooth',0,170);this.tone(o,2300,.3,.25,'sine',0,500)},()=>{this.tone(o,85,.45,1.2,'sine',0,38);this.noise(o,500,.6,.35,1.1,'lowpass');this.tone(o,640,.3,.2)}][w]?.()}
 boum(v=1,pan=0){if(!this.c||v<.02)return;const o=this.out(v,pan);this.noise(o,330,.5,.75,1.5,'lowpass');this.tone(o,95,.5,1.1,'sine',0,28);this.noise(o,1800,.5,.18,.5)}
 cri(k,v=1,pan=0){if(!this.c||v<.03)return;const o=this.out(.5*v,pan),r=.9+Math.random()*.2;[()=>{for(const t of[0,.13,.26])this.tone(o,330*r,.12,.5,'triangle',t,250)},()=>this.tone(o,420*r,.75,.35,'sawtooth',0,980),()=>{for(let i=0;i<5;i++)this.tone(o,900+Math.random()*700,.04,.4,'square',i*.05)},()=>this.tone(o,620*r,.5,.4,'sawtooth',0,210),()=>{this.tone(o,130*r,.7,.7,'sawtooth',0,70);this.noise(o,300,.8,.5,.5,'lowpass')},()=>{this.tone(o,62*r,1.2,1,'sawtooth',0,34);this.noise(o,160,.7,1,1,'lowpass')}][k]?.()}
 bonus(q){if(!this.c)return;const o=this.out(.3);(q?[262,392,523,784]:[523,784]).forEach((f,i)=>this.tone(o,f,.22,.5,'triangle',i*.08))}
 mal(){if(!this.c)return;const o=this.out(.5);this.tone(o,190,.16,.8,'triangle',0,90);this.noise(o,600,.8,.1,.7)}
 tac(){if(!this.c)return;this.tone(this.out(.16),1250,.05,.6,'square')}
 clic(){if(!this.c)return;this.noise(this.out(.3),2600,2,.03,.8)}
 cor(){if(!this.c)return;const o=this.out(.4);for(const[f,t]of[[147,0],[220,.28],[294,.56]])for(const k of[1,2,3])this.tone(o,f*k,.9,.35/k,'sawtooth',t)}
 thunder(d){if(!this.c)return;const o=this.out(.9);this.noise(o,120,.5,3.2,1,'lowpass',d);this.noise(o,340,.5,1.1,.5,'lowpass',d)}
}
