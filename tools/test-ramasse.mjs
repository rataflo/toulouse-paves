// Ramassage automatique, en balade et en combat : node tools/test-ramasse.mjs
process.env.PORT=5194;process.env.NO_OPEN=1;await import('./serve.mjs');const {Partie}=await import('../server/partie.mjs');Partie.prototype.blesser=()=>{};
import p from 'puppeteer-core';let ko=0;const ok=(n,c,d='')=>{if(!c)ko++;console.log(c?'OK ':'KO ',n,d)},w=t=>new Promise(r=>setTimeout(r,t)),b=await p.launch({executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:'new',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--mute-audio']});
try{const g=await b.newPage(),err=[];g.on('pageerror',e=>err.push(e.message));await g.setViewport({width:1280,height:720});await g.goto('http://localhost:5194/');await g.waitForFunction('window.__jeu&&!document.getElementById("menu").hidden',{timeout:60000});const J=(f,...a)=>g.evaluate(f,...a);
 await J(()=>__jeu.start('capitole'));await w(1500);
 // seul un pavé, 3 m devant : on marche dessus sans cliquer
 await J(()=>{const j=__jeu,t=j.body.translation();for(const i of j.items){i.o.position.y-=500}j.inv.length=0;j.drawInv();const y=j.P.yaw;j.addItem('pave',t.x-Math.sin(y)*3,t.z-Math.cos(y)*3)});await w(400);ok('rien à distance',await J(()=>__jeu.inv.length)===0);
 await g.keyboard.down('KeyW');await w(1500);await g.keyboard.up('KeyW');ok('un pavé pris en marchant dessus',await J(()=>__jeu.inv.join())==='pave');
 await J(()=>{const j=__jeu;j.shoot(.5)});await w(250);ok('le pavé lancé n’est pas repris au vol',await J(()=>__jeu.inv.length)===0);
 await J(()=>{const j=__jeu,t=j.body.translation();for(let i=0;i<10;i++)j.addItem('caillou',t.x+Math.cos(i)*.6,t.z+Math.sin(i)*.6)});await w(1500);ok('arrêt à 8 objets, sans message en boucle',await J(()=>__jeu.inv.length===8&&!document.getElementById('toasts').children.length));
 await J(()=>document.getElementById('horde').click());await g.waitForFunction('__jeu.CB.on&&__jeu.CB.mun[1]>0',{timeout:15000});await w(1000);
 ok('en combat : arme prise en passant',await J(async()=>{const j=__jeu,C=j.CB;const s=(ms)=>new Promise(r=>setTimeout(r,ms));for(let k=0;k<40;k++){const L=C.bonus().filter(b=>b.on&&b.k>=4),t=j.body.translation();if(!L.length)return false;const b=L[0],m=C.mun.slice();j.body.setTranslation({x:b.x+1.9,y:b.y+1,z:b.z},true);await s(500);if(C.mun.some((v,q)=>v>m[q]))return true}return false}));ok('aucune erreur',!err.length,err.join(' | '));
}catch(e){ko++;console.log('KO ',e.message)}finally{await b.close()}console.log(ko?ko+' échec(s)':'tout passe');process.exit(ko?1:0);
