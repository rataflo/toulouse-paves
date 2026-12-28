// Uniformes partagés + éclairage urbain précalculé (halo des lampes et ciel visible) injecté dans tous les matériaux
import * as THREE from 'three';
export const U={uMask2:{value:null},uTer:{value:null},uLamp:{value:0},uWet:{value:0},uRain:{value:0},uSnow:{value:0},uTime:{value:0},uLit:{value:0},uShop:{value:0},uClosed:{value:0},uLampCol:{value:new THREE.Color(1,.66,.36)}};
export const COMMON=`
uniform sampler2D uMask2,uTer;uniform float uLamp,uWet,uRain,uSnow,uTime,uLit,uShop,uClosed;uniform vec3 uLampCol;
float h11(float n){return fract(sin(n*127.1)*43758.5453);}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
vec2 cUV(vec2 p){return vec2((p.x+1150.)/2112.,1.-(p.y+850.)/2112.);}
float terY(vec2 p){return texture2D(uTer,(p+vec2(1150.,850.))/2115.2+.5/661.).r;}
`;
const LIGHT=`
{vec3 wn=inverseTransformDirection(normal,viewMatrix);vec3 cm=texture2D(uMask2,cUV(vWP.xz+wn.xz*1.3)).rgb;float hh=vWP.y-terY(vWP.xz);
float lh=max(hh-4.6,0.)/3.6;float lv=cm.g*1.275*exp(-lh*lh);
reflectedLight.indirectDiffuse+=diffuseColor.rgb*(1.-metalnessFactor)*uLampCol*lv*uLamp*(.55+.45*clamp(wn.y+.35,0.,1.));
float sv=mix(clamp(cm.b*1.275,0.,1.),1.,smoothstep(0.,22.,hh));float ao2=mix(.45,1.,sv);reflectedLight.indirectDiffuse*=mix(vec3(1.12,1.,.84),vec3(1.),min(uLamp,1.));reflectedLight.indirectDiffuse*=mix(1.,ao2,1.-.35*uLamp*lv);reflectedLight.indirectSpecular*=mix(.3,1.,sv);}
`;
export function patch(m,o={}){m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,o.uniforms||{});
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;'+(o.vPars||'')).replace('#include <project_vertex>',`#include <project_vertex>
 {vec4 w=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 w=instanceMatrix*w;
 #endif
 vWP=(modelMatrix*w).xyz;}`+(o.vMain||''));
 let f=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;'+COMMON+(o.fPars||''));
 if(o.color)f=f.replace('#include <map_fragment>','#include <map_fragment>\n'+o.color);
 if(o.rough)f=f.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+o.rough);
 if(o.metal)f=f.replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n'+o.metal);
 if(o.normal)f=f.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+o.normal);
 if(o.emissive)f=f.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+o.emissive);
 s.fragmentShader=f.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+LIGHT)};
 m.customProgramCacheKey=()=>o.key||'city';return m}
