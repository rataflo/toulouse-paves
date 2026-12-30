// Règles partagées par le serveur et le jeu : armes, ennemis, bonus
export const ARMES=[
 {id:'pave',n:'Pavés',deg:45,cad:.42,mun:0,max:0,v:34,c:'#a59a90'},
 {id:'tromblon',n:'Tromblon double',deg:9,plombs:12,cad:.85,mun:30,max:90,port:70,disp:.055,c:'#d9a441'},
 {id:'violette',n:'Mitrailleuse à violettes',deg:11,cad:.085,mun:120,max:400,port:130,disp:.018,c:'#8d5bd6'},
 {id:'cassoulet',n:'Lance-cassoulet',deg:110,ray:4.6,cad:.8,mun:10,max:50,v:30,c:'#d8402a'},
 {id:'pastel',n:'Rayon de pastel',deg:120,cad:1.25,mun:12,max:50,port:220,perce:1,c:'#5aa9ff'},
 {id:'petanque',n:'Canon à pétanque',deg:260,cad:1.5,mun:5,max:20,v:24,perce:1,c:'#c9d2d8'}];
// r rayon, h hauteur, v vitesse, pv, att dégâts, por portée de corps à corps, tir : projectile, min : première vague
export const MONSTRES=[
 {id:'pigeon',n:'Pigeon géant',pv:30,v:5.6,r:.5,h:1.3,att:8,por:1.7,cad:.8,pts:1,min:1,poids:10},
 {id:'kamikaze',n:'Cassoulet kamikaze',pv:35,v:7.3,r:.5,h:1.5,att:45,por:2.1,boum:4.2,pts:2,min:2,poids:5},
 {id:'capitoul',n:'Capitoul squelette',pv:70,v:3.6,r:.45,h:1.9,att:7,por:1.7,cad:1,tir:{k:0,v:22,deg:9,dist:45,cad:2.2,n:1},pts:2,min:1,poids:5},
 {id:'gargouille',n:'Gargouille',pv:90,v:5.2,r:.75,h:1.5,vol:4.5,att:10,por:2,cad:1,tir:{k:1,v:17,deg:14,dist:55,cad:2.8,n:1},pts:3,min:3,poids:3},
 {id:'taureau',n:'Taureau de brique',pv:320,v:9.4,r:1.05,h:2.2,att:35,por:2.5,cad:1.3,choc:13,pts:5,min:4,poids:1.6},
 {id:'colosse',n:'Colosse de brique',pv:2600,v:3.1,r:1.9,h:6.2,att:45,por:4.2,cad:1.6,choc:15,tir:{k:2,v:26,deg:28,dist:80,cad:2.4,n:3},pts:40,min:5,poids:0}];
export const PROJ=[{n:'os',r:.35,g:0},{n:'feu',r:.5,g:0},{n:'bloc',r:.8,g:9}];
export const BONUS=[
 {id:'chocolatine',n:'Chocolatine, +25 santé',c:'#d9944a',pv:25,ret:18},{id:'saucisse',n:'Saucisse de Toulouse, +60 santé',c:'#c2513a',pv:60,ret:35},
 {id:'armure',n:'Croix occitane, +50 armure',c:'#e0b43c',arm:50,ret:28},{id:'quad',n:'Violette de feu, dégâts ×4 !',c:'#a24bff',quad:15,ret:80},
 ...ARMES.slice(1).map((a,i)=>({id:'a'+(i+1),n:a.n,c:a.c,arme:i+1,ret:22}))];
export const MODES={horde:'Horde',arene:'Arène'},MAXJ=8,TICK=20,SCORE=100;
