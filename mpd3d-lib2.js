/*! MPD3D · biblioteca de equipos 3D (three.js r147+) — diseñado por Victor Garcia
 * Uso:  const K = MPD3D(THREE, scene);  K.chokeCXP(0,0,0);  K.gateV(-5,-2.7,0,'x','MGV1');
 * Todas las piezas se crean en la escena dada y regresan su grupo (y controles cuando aplica).
 * Equipos:
 *  chokeCXP(x,y,z[,rx])  Choke MPD tipo CXP3 API 16C (entrada lateral, nariz y asiento) → {g,set(u%,tapado),path,top,seat,nose(),ind,act,inlet,sleeve}
 *  chokeInline(x,y,z)    El mismo choke montado en línea recta con bloques (la línea sigue en .end)
 *  choke(x,y,z)          Choke tipo globo/nariz en línea (versión anterior)
 *  block(x,y,z,caras)    Bloque forjado del manifold; caras = [[±1,0,0],...] bridadas, las demás con tapa ciega
 *  gateV(x,y,z,eje,nom)  Válvula de compuerta con volante e indicador → {g,set(abierta),open,pos}
 *  psv(x,y,z,escala)     PSV en corte con resorte y disco → {g,set(levante 0–1),out(),in()}
 *  triplex(x,y,z,rotY,s) Bomba triplex de lodo
 *  rcdModel(x,y,z)       RCD con ensamble de baleros y salida lateral
 *  rigEnv({floorY,cranes,hull,hullTop,legs,rack,wellbay}) entorno del jack-up: casco, patas, torre, top drive animado con lingada, malacate, cabina, iron roughneck, pipe rack, grúas → {S,E,tdUpdate(dt)}
 *  mgsModel(C)          MGS a escala de celda: patín, recipiente, venteo, pierna de lodo, escalera y plataforma
 *  seaSky({seaY,sun}) mar con oleaje y cielo con degradado → {G,update(t,cam)}
 *  panel(x,y,z)          Panel/controlador con pantalla y 3 luces → {g,scr,leds}
 *  mgsV(x,y,z)           Separador lodo-gas vertical
 *  gauge(p,max)          Manómetro → {g,set(valor)}
 *  pipe(a,b,mat,r), flange(p,eje), lathe(perfil,mat), boltRing(...), pc(psi)=color por presión
 * Estilo CAD:
 *  setupView(renderer)   Tono ACES + ambiente de estudio (reflejos metálicos) + luces + retícula
 *  cad(raiz)             Aristas técnicas en todo lo construido (llamar al final)
 *  rev(perfil,mat,achurado,[a0,a1])  Sólido de revolución con corte de un cuarto y caras achuradas
 *  cutBox(w,h,d,mat)     Cuerpo forjado con corte de un cuarto y caras achuradas
 */
(function(root){
function MPD3D(T,sc){
const V3=(...a)=>new T.Vector3(...a);
const M=(c,o={})=>new T.MeshStandardMaterial({color:c,metalness:.4,roughness:.45,...o});
const glass=(c,op=.2)=>new T.MeshStandardMaterial({color:c,transparent:true,opacity:op,depthWrite:false,metalness:.1,roughness:.2,side:T.DoubleSide});
const add=(g,m,p,par=sc)=>{const o=new T.Mesh(g,m);if(p)o.position.set(...p);par.add(o);return o};
function pipe(a,b,mat,r=.42){const A=V3(...a),B=V3(...b),L=A.distanceTo(B),m=new T.Mesh(new T.CylinderGeometry(r,r,L,28,1,true),mat);m.position.copy(A).add(B).multiplyScalar(.5);m.quaternion.setFromUnitVectors(V3(0,1,0),B.clone().sub(A).normalize());sc.add(m);return m}
function flange(p,ax='x',r=.66){const f=add(new T.CylinderGeometry(r,r,.16,28),M(0x8796a8),p);if(ax==='x')f.rotation.z=Math.PI/2;if(ax==='z')f.rotation.x=Math.PI/2;return f}
const pc=p=>new T.Color().setHSL((140-130*Math.max(0,Math.min(1,p/600)))/360,.75,(52-8*Math.max(0,Math.min(1,p/600)))/100);
function gauge(p,max,face='z'){const g=new T.Group();g.position.set(...p);sc.add(g);add(new T.CylinderGeometry(.06,.06,.5,8),M(0x8796a8),[0,-.25,0],g);
 const d=add(new T.CylinderGeometry(.42,.42,.12,28),M(0xf2f4f7),[0,.3,0],g);d.rotation.x=Math.PI/2;const r=add(new T.TorusGeometry(.42,.05,8,28),M(0x2a2f36),[0,.3,.06],g);
 const nd=new T.Mesh(new T.BoxGeometry(.04,.34,.02),new T.MeshBasicMaterial({color:0xe04545}));nd.geometry.translate(0,.15,0);nd.position.set(0,.3,.08);g.add(nd);
 if(face==='x')g.rotation.y=-Math.PI/2;return {g,set:v=>{nd.rotation.z=-(-2.2+4.4*Math.max(0,Math.min(1,v/max)))}}}
/* ===== Choke MPD tipo nariz (needle & seat), cuerpo en línea tipo globo, mostrado en corte ===== */
/* ---------- Estilo CAD: paleta metálica, aristas, cortes con achurado ---------- */
const STEEL=()=>M(0xc9ced8,{metalness:.92,roughness:.28,side:T.DoubleSide}),DARK=()=>M(0x3a3f4a,{metalness:.8,roughness:.4}),PAINT=c=>M(c||0xb8281c,{metalness:.35,roughness:.42,side:T.DoubleSide}),RUBBER=()=>M(0x1b1b1d,{metalness:0,roughness:.85});
function hatchTex(bg,ln){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,64,64);x.strokeStyle=ln;x.lineWidth=5;for(let i=-64;i<=128;i+=16){x.beginPath();x.moveTo(i,64);x.lineTo(i+64,0);x.stroke()}const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(3,3);if(T.sRGBEncoding)t.encoding=T.sRGBEncoding;return t}
const HCACHE={};const HATCH=k=>HCACHE[k]||(HCACHE[k]=new T.MeshStandardMaterial({map:hatchTex(...({steel:['#dfe3ea','#5d6576'],paint:['#d9806f','#7a1a10'],dark:['#9aa1ad','#3a3f4a'],rubber:['#4a4a4e','#111114']}[k]||['#dfe3ea','#5d6576'])),metalness:.1,roughness:.7,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1}));
const EDGE=new T.LineBasicMaterial({color:0x0b0e14,transparent:true,opacity:.55});
function edges(root,ang=28){const L=[];root.traverse(m=>{if(m.isMesh&&!m.userData.edged&&!m.userData.noEdge&&!(m.material&&m.material.transparent&&m.material.opacity<.6)&&m.geometry.attributes.position.count<20000)L.push(m)});
 for(const m of L){m.userData.edged=1;const e=new T.LineSegments(new T.EdgesGeometry(m.geometry,ang),EDGE);e.raycast=()=>{};e.userData.noEdge=1;m.add(e)}return root}
function rev(prof,mat,hk='steel',cut=[0,Math.PI/2],seg=72){const g=new T.Group();const P=prof.map(([r,y])=>new T.Vector2(Math.max(1e-4,r),y));
 if(!cut){g.add(new T.Mesh(new T.LatheGeometry(P,seg),mat));return g}
 const len=Math.PI*2-(cut[1]-cut[0]);g.add(new T.Mesh(new T.LatheGeometry(P,Math.round(seg*len/(Math.PI*2)),cut[1],len),mat));
 const sh=new T.Shape(P.map(p=>new T.Vector2(p.x,p.y)));const cg=new T.ShapeGeometry(sh);
 for(const ph of [cut[0],cut[1]]){const c=new T.Mesh(cg,HATCH(hk));c.rotation.y=ph-Math.PI/2;c.userData.noEdge=1;g.add(c)}return g}
function cutBox(w,h,d,mat,hk='paint',rg=.42,bb=.27){const g=new T.Group();
 const top=new T.Mesh(new T.BoxGeometry(w,h/2,d),mat);top.position.y=h/4;g.add(top);const bk=new T.Mesh(new T.BoxGeometry(w,h/2,d/2),mat);bk.position.set(0,-h/4,-d/4);g.add(bk);
 const a0=Math.asin(bb/rg),xa=Math.sqrt(rg*rg-bb*bb);
 const s1=new T.Shape();s1.moveTo(-w/2,-h/2);s1.lineTo(w/2,-h/2);s1.lineTo(w/2,-bb);s1.lineTo(xa,-bb);s1.absarc(0,0,rg,-a0,-Math.PI+a0,true);s1.lineTo(-w/2,-bb);s1.closePath();
 const c1=new T.Mesh(new T.ShapeGeometry(s1,24),HATCH(hk));c1.position.z=.002;c1.userData.noEdge=1;g.add(c1);
 const s2=new T.Shape();s2.moveTo(-w/2,d/2);s2.lineTo(w/2,d/2);s2.lineTo(w/2,bb);s2.lineTo(xa,bb);s2.absarc(0,0,rg,a0,Math.PI-a0,false);s2.lineTo(-w/2,bb);s2.closePath();
 const c2=new T.Mesh(new T.ShapeGeometry(s2,24),HATCH(hk));c2.rotation.x=Math.PI/2;c2.position.y=-.002;c2.userData.noEdge=1;g.add(c2);
 /* fondo oscuro de la cavidad (para que se vea lo que está adentro) */
 const CM=new T.MeshStandardMaterial({color:0x14181e,metalness:.3,roughness:.8,side:T.DoubleSide});const d1=new T.Mesh(new T.CircleGeometry(rg,40,Math.PI,Math.PI),CM);d1.position.z=.003;d1.userData.noEdge=1;g.add(d1);
 const d2=new T.Mesh(new T.CircleGeometry(rg,40,0,Math.PI),CM);d2.rotation.x=Math.PI/2;d2.position.y=-.003;d2.userData.noEdge=1;g.add(d2);return g}
function setupView(R,opt={}){if(T.ColorManagement&&'legacyMode' in T.ColorManagement)T.ColorManagement.legacyMode=false;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=opt.exposure||.95;if(T.sRGBEncoding)R.outputEncoding=T.sRGBEncoding;
 const room=new T.Scene();room.add(new T.Mesh(new T.BoxGeometry(30,14,30),new T.MeshBasicMaterial({color:0x2a2e36,side:T.BackSide})));
 for(const [p,sz,c] of [[[0,6.8,0],[18,.2,10],0xffffff],[[-14.8,3,0],[.2,6,12],0xdfe8ff],[[14.8,4,4],[.2,4,8],0xfff1e0],[[0,2,-14.8],[14,4,.2],0xcfd8e8]]){const m=new T.Mesh(new T.BoxGeometry(...sz),new T.MeshBasicMaterial({color:c}));m.position.set(...p);room.add(m)}
 const pm=new T.PMREMGenerator(R);sc.environment=pm.fromScene(room,.04).texture;
 const d=new T.DirectionalLight(0xffffff,1.3);d.position.set(60,120,80);sc.add(d);sc.add(new T.HemisphereLight(0xbcc8e0,0x2a2018,.5));
 if(opt.grid!==false){const gr=new T.GridHelper(opt.gridSize||40,opt.gridDiv||40,0x2c3a5c,0x1c2742);gr.position.y=opt.gridY??-3;sc.add(gr)}return sc}
function lathe(pts,mat,seg=36){return new T.Mesh(new T.LatheGeometry(pts.map(([r,y])=>new T.Vector2(r,y)),seg),mat)}
function boltRing(par,p,ax,R,n=8,len=.32){for(let k=0;k<n;k++){const a=k/n*Math.PI*2;const b=add(new T.CylinderGeometry(.045,.045,len,8),DARK(),null,par);const nut=add(new T.CylinderGeometry(.075,.075,.08,6),DARK(),null,par);
 if(ax==='x'){b.rotation.z=Math.PI/2;b.position.set(p[0],p[1]+Math.sin(a)*R,p[2]+Math.cos(a)*R);nut.rotation.z=Math.PI/2;nut.position.set(p[0]+len/2,p[1]+Math.sin(a)*R,p[2]+Math.cos(a)*R)}
 else{b.position.set(p[0]+Math.cos(a)*R,p[1],p[2]+Math.sin(a)*R);nut.position.set(p[0]+Math.cos(a)*R,p[1]+len/2,p[2]+Math.sin(a)*R)}}}
function choke(x,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);sc.add(g);
 /* cuerpo forjado (transparente para ver por dentro) + aristas */
 const bodyG=new T.BoxGeometry(1.8,2.0,1.35);bodyG.translate(0,-.35,0);const body=new T.Mesh(bodyG,new T.MeshStandardMaterial({color:0xaab6c3,metalness:.55,roughness:.35,transparent:true,opacity:.2,depthWrite:false,side:T.DoubleSide}));g.add(body);
 g.add(new T.LineSegments(new T.EdgesGeometry(bodyG),new T.LineBasicMaterial({color:0x8fa3b8})));
 /* bridas de entrada y salida con espárragos */
 for(const sx of [-1,1]){const hub=add(new T.CylinderGeometry(.42,.5,.4,28),STEEL(),[sx*1.1,0,0],g);hub.rotation.z=Math.PI/2;const fl=add(new T.CylinderGeometry(.68,.68,.16,32),STEEL(),[sx*1.32,0,0],g);fl.rotation.z=Math.PI/2;boltRing(g,[sx*1.32,0,0],'x',.56)}
 /* pasajes internos: entrada → galería → asiento → cámara inferior → subida → salida */
 const cav=new T.MeshStandardMaterial({color:0x3a4656,transparent:true,opacity:.35,depthWrite:false,side:T.DoubleSide});
 const PTH=[[-1.3,0],[-.55,0],[-.2,-.02],[0,-.12],[0,-.42],[0,-.8],[.08,-1.0],[.45,-1.02],[.6,-.85],[.62,-.3],[.7,0],[1.3,0]].map(([a,b])=>V3(a,b,0));
 g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(PTH,false,'centripetal'),120,.25,18,false),cav));
 add(new T.SphereGeometry(.42,24,16),cav,[0,-.08,0],g);
 /* asiento de carburo de tungsteno (anillo con orificio) y tuerca retenedora */
 const seat=lathe([[.12,-.55],[.33,-.55],[.33,-.25],[.2,-.25],[.12,-.33]],M(0x5d6670,{metalness:.8,roughness:.25}));g.add(seat);
 const ret=lathe([[.33,-.25],[.4,-.25],[.4,-.15],[.33,-.15]],M(0xc0862a,{metalness:.6,roughness:.4}));g.add(ret);
 /* bonete, tuerca hexagonal, yugo y actuador */
 add(new T.CylinderGeometry(.62,.62,.22,6),STEEL(),[0,.75,0],g);add(new T.CylinderGeometry(.42,.48,.6,28),STEEL(),[0,1.15,0],g);boltRing(g,[0,.68,0],'y',.52,6,.3);
 add(new T.CylinderGeometry(.5,.5,.1,28),STEEL(),[0,1.5,0],g);for(const dx of [-.38,.38])add(new T.BoxGeometry(.1,1.1,.14),STEEL(),[dx,2.05,0],g);add(new T.CylinderGeometry(.5,.5,.1,28),STEEL(),[0,2.6,0],g);
 const act=add(new T.CylinderGeometry(.62,.62,1.15,32),M(0x1f5fa8,{metalness:.45,roughness:.4}),[0,3.2,0],g);for(const dy of [2.66,3.74])add(new T.CylinderGeometry(.66,.66,.08,32),DARK(),[0,dy,0],g);
 for(const dz of [-1,1]){const pt=add(new T.CylinderGeometry(.06,.06,.3,10),M(0xc0862a),[0,3.2+dz*.3,.66],g);pt.rotation.x=Math.PI/2}
 add(new T.BoxGeometry(.5,.28,.02),M(0xdfe6ee),[0,3.2,-.63],g);
 /* escala del indicador de posición (en el yugo) */
 const scl=add(new T.BoxGeometry(.04,.9,.22),M(0xf2f4f7),[.44,2.05,.0],g);for(let i=0;i<=4;i++)add(new T.BoxGeometry(.06,.015,.22),new T.MeshBasicMaterial({color:i%2?0x888888:0x111111}),[.47,1.62+i*.215,0],g);
 /* conjunto móvil: vástago + nariz cónica + puntero */
 const mv=new T.Group();g.add(mv);
 add(new T.CylinderGeometry(.07,.07,2.4,14),M(0xd9e2ea,{metalness:.8,roughness:.2}),[0,1.3,0],mv);
 const nose=lathe([[0,-.46],[.03,-.44],[.11,-.28],[.2,-.08],[.24,.05],[.24,.55],[0,.55]],M(0xe3e9ef,{metalness:.6,roughness:.18,emissive:0x223344,emissiveIntensity:.25}));mv.add(nose);
 const ptr=add(new T.BoxGeometry(.32,.05,.05),new T.MeshBasicMaterial({color:0xff6a1a}),[.28,1.62,0],mv);
 const deb=[];for(let i=0;i<16;i++){const d=add(new T.DodecahedronGeometry(.05+Math.random()*.05),M(0x6b4a2a,{roughness:.9}),[(Math.random()-.5)*.5,-.15+Math.random()*.2,(Math.random()-.5)*.4],g);d.visible=false;deb.push(d)}
 const LIFT=.86;
 return {g,set:(u,pl=false)=>{mv.position.y=Math.max(0,Math.min(1,u/100))*LIFT;deb.forEach(d=>d.visible=pl)},top:V3(x,y+3.9,z),
  path:PTH.map(p=>p.clone().add(V3(x,y,z))),seat:V3(x,y-.4,z),nose:()=>V3(x,y+mv.position.y-.1,z),ind:V3(x+.5,y+2.05,z),act:V3(x,y+3.2,z)}}
/* ===== Choke MPD tipo CXP3 (API 16C): cuerpo en ángulo, entrada LATERAL, salida axial, nariz que se mueve sobre el eje ===== */
function chokeCXP(x,y=0,z=0,rx=-Math.PI/2){const g=new T.Group();g.position.set(x,y,z);g.rotation.x=rx;sc.add(g);
 const body=cutBox(1.7,1.7,1.7,PAINT(0x9aa3ae),'steel');g.add(body);
 /* cara de entrada lateral (-z) con espárragos y tuercas (items 12-13) */
 const fin=add(new T.CylinderGeometry(.62,.62,.12,32),STEEL(),[0,0,-.9],g);fin.rotation.x=Math.PI/2;for(let k=0;k<8;k++){const a=k/8*Math.PI*2,st=add(new T.CylinderGeometry(.045,.045,.5,8),DARK(),[Math.cos(a)*.5,Math.sin(a)*.5,-1.05],g);st.rotation.x=Math.PI/2;const n=add(new T.CylinderGeometry(.08,.08,.09,6),DARK(),[Math.cos(a)*.5,Math.sin(a)*.5,-1.22],g);n.rotation.x=Math.PI/2}
 /* pasajes internos */
 const cav=new T.MeshStandardMaterial({color:0x22262d,metalness:.5,roughness:.6,side:T.BackSide});
 const inB=add(new T.CylinderGeometry(.27,.27,.85,24,1,true),cav,[0,0,-.43],g);inB.rotation.x=Math.PI/2;const axB=add(new T.CylinderGeometry(.27,.27,1.7,24,1,true),cav,[0,0,0],g);axB.rotation.z=Math.PI/2;add(new T.SphereGeometry(.41,24,16),cav,[0,0,0],g);
 /* asiento de carburo (3) + o-ring/anillo (4,5) + camisa de desgaste retenedora (2) */
 const AX=o=>{o.rotation.z=-Math.PI/2;return o};
 g.add(AX(rev([[.11,.32],[.3,.32],[.3,.62],[.11,.62],[.16,.4],[.11,.32]],M(0x5d6670,{metalness:.85,roughness:.22,side:T.DoubleSide}),'dark',[Math.PI/2,Math.PI])));
 const or1=add(new T.TorusGeometry(.31,.03,8,28),M(0x111111),[.36,0,0],g);or1.rotation.y=Math.PI/2;const or2=add(new T.TorusGeometry(.31,.03,8,28),M(0x111111),[.58,0,0],g);or2.rotation.y=Math.PI/2;
 g.add(AX(rev([[.2,.62],[.34,.62],[.34,1.5],[.2,1.5],[.2,.62]],M(0x8a6a3a,{metalness:.6,roughness:.35,side:T.DoubleSide}),'steel',[Math.PI/2,Math.PI])));
 /* niple/brida de salida axial (+x) */
 const ob=add(new T.CylinderGeometry(.45,.5,.75,28),STEEL(),[1.2,0,0],g);ob.rotation.z=Math.PI/2;const of=add(new T.CylinderGeometry(.68,.68,.16,32),STEEL(),[1.6,0,0],g);of.rotation.z=Math.PI/2;boltRing(g,[1.6,0,0],'x',.56);
 /* bonete (9) + tuerca hex (11) del lado del actuador (-x) */
 const bn=add(new T.CylinderGeometry(.48,.52,.55,28),STEEL(),[-1.1,0,0],g);bn.rotation.z=Math.PI/2;const hx=add(new T.CylinderGeometry(.66,.66,.25,6),STEEL(),[-.95,0,0],g);hx.rotation.z=Math.PI/2;
 /* gantry (15) y actuador eléctrico (14) con reductor y volante */
 for(const [dy,dz] of [[.42,.42],[.42,-.42],[-.42,.42],[-.42,-.42]])add(new T.BoxGeometry(1.4,.09,.09),M(0x6f7c8a,{metalness:.6}),[-2.05,dy,dz],g);
 const plA=add(new T.BoxGeometry(.1,1.05,1.05),M(0x6f7c8a,{metalness:.6}),[-1.38,0,0],g),plB=add(new T.BoxGeometry(.12,1.1,1.1),M(0x6f7c8a,{metalness:.6}),[-2.75,0,0],g);
 add(new T.BoxGeometry(.9,1.1,1.1),M(0x2b3a4c,{metalness:.4,roughness:.45}),[-3.25,0,0],g);
 const mot=add(new T.CylinderGeometry(.36,.36,1.9,24),M(0xc9d3de,{metalness:.5,roughness:.35}),[-3.25,-.1,1.4],g);mot.rotation.x=Math.PI/2;for(let i=0;i<10;i++)add(new T.BoxGeometry(.05,.78,.05),M(0x9aa6b3),[-3.25+.38*Math.cos(i/10*Math.PI*2)*0,-.1+.38*Math.sin(i/10*Math.PI*2),1.4+.38*Math.cos(i/10*Math.PI*2)],g).rotation.x=Math.PI/2;
 const hw=add(new T.TorusGeometry(.55,.05,10,36),DARK(),[-3.25,-.95,0],g);hw.rotation.x=Math.PI/2;for(let k=0;k<4;k++){const sp=add(new T.BoxGeometry(1.1,.04,.04),DARK(),[-3.25,-.95,0],g);sp.rotation.y=k*Math.PI/4}add(new T.CylinderGeometry(.05,.05,.35,8),DARK(),[-3.25,-.75,0],g);
 /* escala del indicador (en el gantry) */
 add(new T.BoxGeometry(1.2,.04,.22),M(0xf2f4f7),[-2.05,-.5,0],g);for(let i=0;i<=4;i++)add(new T.BoxGeometry(.015,.05,.22),new T.MeshBasicMaterial({color:i%2?0x888888:0x111111}),[-2.6+i*.27,-.53,0],g);
 /* conjunto móvil: vástago + nariz (tip hacia +x) + puntero */
 const mv=new T.Group();g.add(mv);
 const stem=add(new T.CylinderGeometry(.07,.07,2.6,14),M(0xd9e2ea,{metalness:.8,roughness:.2}),[-1.55,0,0],mv);stem.rotation.z=Math.PI/2;
 mv.add(AX(lathe([[0,.66],[.03,.62],[.12,.46],[.22,.24],[.27,.08],[.27,-.5],[0,-.5]],M(0xf4f7fb,{metalness:.55,roughness:.16,emissive:0x3a5068,emissiveIntensity:.55,side:T.DoubleSide}))));
 /* punta de carburo (zona que estrangula) resaltada */
 mv.add(AX(lathe([[0,.67],[.03,.63],[.12,.47],[.17,.36],[0,.36]],M(0xff8a3d,{metalness:.4,roughness:.3,emissive:0xff6a1a,emissiveIntensity:.45,side:T.DoubleSide}))));
 add(new T.BoxGeometry(.05,.32,.05),new T.MeshBasicMaterial({color:0xff6a1a}),[-2.05,-.68,0],mv);
 const deb=[];for(let i=0;i<16;i++){const d=add(new T.DodecahedronGeometry(.05+Math.random()*.05),M(0x6b4a2a,{roughness:.9}),[.15+Math.random()*.2,(Math.random()-.5)*.4,(Math.random()-.5)*.4],g);d.visible=false;deb.push(d)}
 const LIFT=.9,W=v=>v.clone().applyEuler(g.rotation).add(V3(x,y,z));
 return {g,set:(u,pl=false)=>{mv.position.x=-Math.max(0,Math.min(1,u/100))*LIFT;deb.forEach(d=>d.visible=pl)},top:V3(x-2,y+2.6,z),
  path:[[0,0,-1.1],[0,0,-.4],[-.1,0,0],[.3,0,0],[.6,0,0],[1.6,0,0]].map(a=>W(V3(...a))),seat:W(V3(.45,0,0)),nose:()=>W(V3(.3+mv.position.x,0,0)),ind:W(V3(-2.05,-.6,0)),act:W(V3(-3.25,0,0)),sleeve:W(V3(1.05,0,0)),inlet:W(V3(0,0,-1.2))}}
/* bloque del manifold MPD (cubo forjado con caras bridadas) */
function block(x,y,z,faces){const g=new T.Group();g.position.set(x,y,z);sc.add(g);add(new T.BoxGeometry(1.3,1.3,1.3),STEEL(),[0,0,0],g);
 for(const f of faces){const v=V3(...f),fl=add(new T.CylinderGeometry(.58,.58,.12,32),STEEL(),v.clone().multiplyScalar(.71).toArray(),g);fl.quaternion.setFromUnitVectors(V3(0,1,0),v);for(let k=0;k<8;k++){const a=k/8*Math.PI*2,q=new T.Quaternion().setFromUnitVectors(V3(0,1,0),v),o=V3(Math.cos(a)*.48,0,Math.sin(a)*.48).applyQuaternion(q);add(new T.CylinderGeometry(.06,.06,.08,6),DARK(),v.clone().multiplyScalar(.79).add(o).toArray(),g).quaternion.copy(q)}}
 for(const f of [[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]].filter(f=>!faces.some(q=>q+''===f+'')))add(new T.CylinderGeometry(.42,.42,.06,28),DARK(),V3(...f).multiplyScalar(.66).toArray(),g).quaternion.setFromUnitVectors(V3(0,1,0),V3(...f));
 return g}
/* choke CXP3 montado en línea recta: bloque → subida → choke → bloque → bajada → bloque (la línea sigue a x+3.85) */
function chokeInline(x,y=0,z=0){const H=2.7;block(x,y,z,[[-1,0,0],[0,1,0]]);pipe([x,y+.65,z],[x,y+H-1.25,z],STEEL(),.3);const ch=chokeCXP(x,y+H,z);
 block(x+3.2,y+H,z,[[-1,0,0],[0,-1,0]]);pipe([x+1.6,y+H,z],[x+2.55,y+H,z],STEEL(),.3);pipe([x+3.2,y+H-.65,z],[x+3.2,y+.65,z],STEEL(),.3);block(x+3.2,y,z,[[0,1,0],[1,0,0]]);
 const path=[V3(x,y,z),...ch.path,V3(x+3.2,y+H,z),V3(x+3.2,y,z),V3(x+3.85,y,z)];return {...ch,path,end:x+3.85,start:x-.65}}
/* válvula de compuerta con volante e indicador (flujo a lo largo de 'x' o 'z') */
function gateV(x,y,z,ax='x',name=''){const g=new T.Group();g.position.set(x,y,z);if(ax==='z')g.rotation.y=Math.PI/2;sc.add(g);
 const bd=add(new T.BoxGeometry(.8,.8,.7),M(0xc9302c,{metalness:.35,roughness:.45}),[0,0,0],g);
 for(const sx of [-1,1]){const h=add(new T.CylinderGeometry(.3,.34,.3,24),M(0xc9302c),[sx*.5,0,0],g);h.rotation.z=Math.PI/2;const f=add(new T.CylinderGeometry(.55,.55,.12,28),STEEL(),[sx*.68,0,0],g);f.rotation.z=Math.PI/2;boltRing(g,[sx*.68,0,0],'x',.45,8,.24)}
 add(new T.CylinderGeometry(.3,.34,.6,24),M(0xc9302c),[0,.7,0],g);add(new T.CylinderGeometry(.36,.36,.08,24),STEEL(),[0,1.0,0],g);
 const st=add(new T.CylinderGeometry(.045,.045,.9,10),M(0xd9e2ea,{metalness:.8}),[0,1.35,0],g);
 const hw=new T.Group();hw.position.y=1.55;g.add(hw);add(new T.TorusGeometry(.42,.045,10,32),M(0xe8eef3,{metalness:.4}),null,hw).rotation.x=Math.PI/2;for(let k=0;k<3;k++){const sp=add(new T.BoxGeometry(.84,.04,.04),M(0xe8eef3),null,hw);sp.rotation.y=k*Math.PI/3}
 const led=add(new T.SphereGeometry(.13,14,10),new T.MeshBasicMaterial({color:0x2fd27a}),[0,2.0,0],g);
 const hit=[bd,...g.children];hit.forEach(o=>o.userData.gv=name);
 let open=true;return {g,name,get open(){return open},set(o){open=o;led.material.color.setHex(o?0x2fd27a:0xe04545);st.position.y=o?1.45:1.25;hw.position.y=o?1.75:1.45},pos:V3(x,y,z)}}
/* ===== Bomba triplex de lodo (fluid end, power end, motor, amortiguador) ===== */
function triplex(x,y,z,ry=0,s=1){const g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry;g.scale.setScalar(s);sc.add(g);
 add(new T.BoxGeometry(4.2,.25,2),M(0x34465c),[0,-.85,0],g);
 add(new T.BoxGeometry(1.9,1.4,1.6),M(0x2f6db0,{metalness:.35,roughness:.5}),[-.6,-.05,0],g);add(new T.CylinderGeometry(.75,.75,1.62,28),M(0x2f6db0,{metalness:.35,roughness:.5}),[-.95,.2,0],g).rotation.x=Math.PI/2;
 for(const dz of [-.5,0,.5]){add(new T.BoxGeometry(.75,.75,.42),M(0xb7c1cc,{metalness:.65,roughness:.35}),[.85,-.05,dz],g);add(new T.CylinderGeometry(.16,.16,.12,16),DARK(),[.85,.38,dz],g);add(new T.CylinderGeometry(.16,.16,.12,16),DARK(),[1.27,-.05,dz],g).rotation.z=Math.PI/2}
 add(new T.CylinderGeometry(.22,.22,1.6,20),M(0x9aa6b3),[.85,-.55,0],g).rotation.x=Math.PI/2;add(new T.CylinderGeometry(.18,.18,1.5,20),M(0x9aa6b3),[.85,.55,0],g).rotation.x=Math.PI/2;
 add(new T.SphereGeometry(.38,24,16),M(0x2a2f36),[.85,.95,.55],g);add(new T.CylinderGeometry(.1,.1,.4,12),M(0x9aa6b3),[.85,.65,.55],g);
 const mot=add(new T.CylinderGeometry(.55,.55,1.3,24),M(0x2a3f58),[-1.9,.25,0],g);mot.rotation.z=Math.PI/2;for(let i=0;i<8;i++)add(new T.BoxGeometry(1.1,.05,.08),M(0x34465c),[-1.9,.25+Math.sin(i/8*Math.PI*2)*.56,Math.cos(i/8*Math.PI*2)*.56],g);
 return g}
/* ===== RCD con ensamble de baleros y salida lateral ===== */
function rcdModel(x,y,z){const g=new T.Group();g.position.set(x,y,z);sc.add(g);
 add(new T.CylinderGeometry(1.0,1.0,.18,32),STEEL(),[0,-1.1,0],g);boltRing(g,[0,-1.1,0],'y',.88,10,.3);
 add(new T.CylinderGeometry(.9,.9,1.9,32),M(0xf08a1c,{metalness:.35,roughness:.45}),[0,-.15,0],g);
 add(new T.CylinderGeometry(.98,.98,.22,32),DARK(),[0,.85,0],g);add(new T.CylinderGeometry(.75,.8,.5,32),M(0x2a2f36),[0,1.2,0],g);add(new T.CylinderGeometry(.5,.5,.25,28),M(0xf08a1c),[0,1.55,0],g);
 for(let k=0;k<4;k++){const a=k/4*Math.PI*2;add(new T.BoxGeometry(.18,.4,.18),M(0xffb347),[Math.cos(a)*.95,.85,Math.sin(a)*.95],g)}
 const o=add(new T.CylinderGeometry(.42,.42,.5,24),STEEL(),[1.1,0,0],g);o.rotation.z=Math.PI/2;const f=add(new T.CylinderGeometry(.62,.62,.14,28),STEEL(),[1.38,0,0],g);f.rotation.z=Math.PI/2;boltRing(g,[1.38,0,0],'x',.5);
 const o2=add(new T.CylinderGeometry(.42,.42,.4,24),STEEL(),[-1.05,0,0],g);o2.rotation.z=Math.PI/2;add(new T.CylinderGeometry(.62,.62,.18,28),DARK(),[-1.3,0,0],g).rotation.z=Math.PI/2;
 return g}
/* ===== Controlador / panel de control ===== */
function panel(x,y,z){const g=new T.Group();g.position.set(x,y,z);sc.add(g);
 add(new T.BoxGeometry(2,1.5,.6),M(0x34465c,{metalness:.3,roughness:.5}),[0,0,0],g);add(new T.BoxGeometry(2.1,.12,.7),M(0x2a2f36),[0,.8,0],g);
 add(new T.CylinderGeometry(.08,.08,1.6,10),M(0x8796a8),[0,-1.55,0],g);add(new T.BoxGeometry(.8,.08,.6),M(0x2a2f36),[0,-2.35,0],g);
 const scr=add(new T.PlaneGeometry(1.35,.78),new T.MeshBasicMaterial({color:0x0d1a2a}),[-.2,.1,.31],g);
 const leds=[0x2fd27a,0xffb347,0xe04545].map((c,i)=>add(new T.SphereGeometry(.07,12,8),new T.MeshBasicMaterial({color:c}),[.75,.35-i*.25,.31],g));
 return {g,scr,leds}}
/* ===== Separador MGS (vertical) ===== */
function mgsV(x,y,z){const g=new T.Group();g.position.set(x,y,z);sc.add(g);
 add(new T.CylinderGeometry(1,1,3.4,32),M(0xd9483b,{metalness:.3,roughness:.5}),[0,1.2,0],g);add(new T.SphereGeometry(1,32,16,0,Math.PI*2,0,Math.PI/2),M(0xd9483b,{metalness:.3,roughness:.5}),[0,2.9,0],g);
 add(new T.CylinderGeometry(.16,.16,2.5,14),M(0x9aa6b3),[0,5,0],g);for(const [dx,dz] of [[-.8,-.8],[.8,-.8],[-.8,.8],[.8,.8]])add(new T.CylinderGeometry(.08,.08,1.2,10),M(0x8796a8),[dx,-1.1,dz],g);
 add(new T.CylinderGeometry(.22,.22,1.4,14),M(0x9aa6b3),[0,-.8,1.3],g);return g}
/* ===== Entorno del equipo (jack-up): torre/mástil, top drive, malacate, cabina del perforador y grúas. Devuelve {S: estructura, E: equipos} ===== */
function rigEnv(o={}){const fy=o.floorY??16.8,S=new T.Group(),E=new T.Group(),TAGS=[];
 const bm=(g,a,b,w,mat)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),m=new T.Mesh(new T.BoxGeometry(w,A.distanceTo(B),w),mat);m.position.copy(A).add(B).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.clone().sub(A).normalize());g.add(m);return m};
 const bx=(g,w,h,d,mat,x,y,z)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);g.add(m);return m};
 const cy=(g,r,h,mat,x,y,z,ax)=>{const m=new T.Mesh(new T.CylinderGeometry(r,r,h,28),mat);m.position.set(x,y,z);if(ax==='x')m.rotation.z=Math.PI/2;if(ax==='z')m.rotation.x=Math.PI/2;g.add(m);return m};
 /* torre: celosía de 4 patas; la cara +x (puerta en V) queda abierta abajo */
 const DW=M(0xd8dde4,{metalness:.5,roughness:.45}),H=o.H??26,b0=5,b1=1.6,at=y=>b0+(b1-b0)*y/H,CO=[[1,1],[1,-1],[-1,-1],[-1,1]],LV=[0,4.5,9,13.5,18,22,H];
 for(const [sx,sz] of CO)bm(S,[sx*b0,fy,sz*b0],[sx*b1,fy+H,sz*b1],.34,DW);
 LV.forEach((y,n)=>{const r=at(y);for(let c=0;c<4;c++){const [ax,az]=CO[c],[cx,cz]=CO[(c+1)%4];if(!(n===0&&c===0))bm(S,[ax*r,fy+y,az*r],[cx*r,fy+y,cz*r],.16,DW);if(n<LV.length-1&&!(c===0&&n<2)){const y2=LV[n+1],r2=at(y2);bm(S,[ax*r,fy+y,az*r],[cx*r2,fy+y2,cz*r2],.1,DW)}}});
 bx(S,4.2,1.3,4.2,DARK(),0,fy+H+.65,0);
 /* top drive con riel guía, bloque viajero, líneas de perforación, elevador y lingada; ciclo: perfora · desconecta · sube · toma lingada · emboca · enrosca */
 const TD=PAINT(0xe07a1f),SL=15.5,yLow=fy+2.9,yC=fy+1+SL+1.9,yTop=fy+19,crown=fy+H;
 bm(E,[0,fy+2,-1.35],[0,fy+H-.5,-1.35],.28,DARK());
 const TG=new T.Group();E.add(TG);const QL=new T.Group();TG.add(QL);
 bx(TG,1.4,2.3,1.2,TD,0,1.2,0);cy(TG,.55,1.2,TD,0,2.9,0);bx(TG,.35,1.0,.6,DARK(),0,1.2,-.9);bx(TG,1.0,1.7,.7,DARK(),0,4.6,0);
 const gn=new T.Mesh(new T.TorusGeometry(.4,.08,8,20,Math.PI),STEEL());gn.position.set(0,3.5,.55);gn.rotation.y=Math.PI/2;TG.add(gn);
 cy(QL,.22,1.6,STEEL(),0,-.4,0);bx(QL,.06,.5,.46,PAINT(0xf2f2f2),.2,-.4,0);for(const s of [-1,1])bm(TG,[s*.55,.2,0],[s*.45,-1.85,0],.08,STEEL());const el=new T.Mesh(new T.TorusGeometry(.42,.1,10,24),STEEL());el.rotation.x=Math.PI/2;el.position.y=-1.9;TG.add(el);
 const LM=M(0x22262c),LNS=[-2,-1,0,1,2].map(n=>{const m=new T.Mesh(new T.CylinderGeometry(.022,.022,1,6),LM);E.add(m);return [m,n]});
 const pipeG=(len)=>{const g=new T.Group();cy(g,.2,len,STEEL(),0,-len/2,0);for(const y of [0,-len/3,-2*len/3]){cy(g,.27,.45,STEEL(),0,y-.22,0)}bx(g,.04,len*.98,.1,PAINT(0xf2f2f2),.2,-len/2,0);return g};
 const ST=pipeG(SL);E.add(ST);const STR=pipeG(SL);STR.position.y=fy+1;E.add(STR);
 const P0=new T.Vector3();let ph=0,rot=0;
 const RH=new T.Mesh(new T.BufferGeometry(),M(0x18191b,{roughness:.8}));RH.userData.noEdge=1;E.add(RH);
 function setTD(y){TG.position.y=y;{const A=new T.Vector3(SPt[0]-.6,SPt[1]-.1,SPt[2]+.6),B=new T.Vector3(.35,y+3.55,.45),Mx=A.clone().lerp(B,.5);Mx.y=Math.min(A.y,B.y)-3.2;RH.geometry.dispose();RH.geometry=new T.TubeGeometry(new T.CatmullRomCurve3([A,Mx,B]),40,.12,10,false)}for(const [m,n] of LNS){const A=new T.Vector3(n*.14,y+5.45,0),B=new T.Vector3(n*.3,crown,0),L=A.distanceTo(B);m.position.copy(A).add(B).multiplyScalar(.5);m.scale.y=L;m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize())}}
 function tdUpdate(dt,run=true){if(run)ph=(ph+dt/34)%1;const k=ph,e=x=>x<0?0:x>1?1:x*x*(3-2*x);let y,sv=true,sp=0;
  if(k<.35){y=yC+(yLow-yC)*(k/.35);sp=3}else if(k<.42){y=yLow+.4*e((k-.35)/.07);sv=false;sp=k<.38?-2:0}else if(k<.62){y=yLow+.4+(yTop-yLow-.4)*e((k-.42)/.2);sv=false}else if(k<.68){y=yTop;sv=k>.65}else if(k<.85){y=yTop+(yC-yTop)*e((k-.68)/.17)}else{y=yC;sp=9}
  rot+=sp*dt;setTD(y);QL.rotation.y=rot;ST.visible=sv;ST.position.y=y-1.9;ST.rotation.y=k<.35||k>.85?rot:0;STR.rotation.y=k<.35?rot:0;STR.visible=!(k<.35)}

 /* peine (fingerboard) con lingadas paradas en el setback */
 {const FB=fy+16.6,PL=M(0x8d939c,{metalness:.8,roughness:.35}),TJ=M(0xb9c0c9,{metalness:.9,roughness:.25}),YB=PAINT(0xd9a520);
  for(const s of [-1,1]){bx(E,1.9,.14,2.9,DARK(),-2.6,fy+.07,s*2.5);bx(E,.25,.25,3.2,YB,-3.55,FB,s*2.5);for(let q=0;q<7;q++){const z=s*(1.1+q*.48);bx(E,2.3,.1,.08,YB,-2.4,FB,z)}
   for(let q=0;q<6;q++)for(const x of [-3.1,-2.6,-2.1]){const z=s*(1.34+q*.48),A=[x-.35,fy+.2,z],B=[x,FB+.5,z];bm(E,A,B,.34,PL);for(const u of [.33,.66])bm(E,[A[0]+(B[0]-A[0])*u,A[1]+(B[1]-A[1])*u-.2,z],[A[0]+(B[0]-A[0])*u,A[1]+(B[1]-A[1])*u+.2,z],.44,TJ)}}
  bx(E,1.6,.12,1.2,PAINT(0xd9a520),-1.2,FB+1.4,0);TAGS.push(['Peine y lingadas (setback)',new T.Vector3(-2.6,FB+1,4.2)])}
 /* manifold del stand pipe: cabezales, válvulas de compuerta y manómetros; stand pipe subiendo por la pata de la torre */
 const VLV=(g,x,y,z,ax)=>{bx(g,.36,.44,.36,PAINT(0xb8281c),x,y,z);cy(g,.04,.4,STEEL(),x,y+.42,z);const hw=new T.Mesh(new T.TorusGeometry(.18,.03,6,16),PAINT(0xb8281c));hw.rotation.x=Math.PI/2;hw.position.set(x,y+.64,z);g.add(hw)};
 {const g=new T.Group();g.position.set(10,fy,-7);E.add(g);const SP=PAINT(0x9aa6b3);bx(g,4.4,.2,1.5,DARK(),0,.1,0);
  for(const x of [-1.6,1.6])cy(g,.15,2.3,SP,x,1.35,0);for(const y of [.9,2.0]){cy(g,.13,3.2,SP,0,y,0,'x');VLV(g,-.75,y-.22,0);VLV(g,.75,y-.22,0)}
  for(const x of [-1.6,1.6]){const gg=new T.Mesh(new T.CylinderGeometry(.16,.16,.08,16),M(0xf2f2f2));gg.rotation.x=Math.PI/2;gg.position.set(x,2.75,.2);g.add(gg);cy(g,.04,.25,STEEL(),x,2.6,0)}
  TAGS.push(['Manifold del stand pipe',new T.Vector3(10,fy+3.4,-7)])}
 const SPm=PAINT(0x9aa6b3),SPt=[3.25,fy+14.2,-3.25];bm(E,[8.4,fy+2.3,-7],[5.4,fy+2.3,-7],.15,SPm);bm(E,[5.4,fy+2.3,-7],[5.4,fy+2.3,-5.4],.15,SPm);bm(E,[5.4,fy+2.3,-5.4],SPt,.15,SPm);
 {const gnk=new T.Mesh(new T.TorusGeometry(.4,.15,8,16,Math.PI),SPm);gnk.position.set(SPt[0]-.28,SPt[1],SPt[2]+.28);gnk.rotation.y=-Math.PI/4;E.add(gnk);TAGS.push(['Stand pipe',new T.Vector3(4.6,fy+9,-4.6)])}
 /* choke manifold del equipo: placa, cabezales, válvulas de compuerta, dos chokes (manual e hidráulico) y buffer tank */
 if(o.chokeMan!==false){const [cx,cz]=o.chokeMan||[12.5,5.6],g=new T.Group();g.position.set(cx,fy,cz);E.add(g);const PL=PAINT(0x7a2a24),PP=PAINT(0x9aa6b3);
  bx(g,6.4,.12,4.6,PL,0,.06,0);for(const z of [-1.5,0,1.5])cy(g,.14,5.6,PP,0,.75,z,'x');for(const x of [-2.4,2.4])cy(g,.16,3.4,PP,x,.75,0,'z');
  for(const z of [-1.5,0,1.5])for(const x of [-1.6,-.5,.6,1.7])VLV(g,x,.53,z);
  for(const [x,z,hyd] of [[-.5,-.75,0],[.6,.75,1]]){bx(g,.5,.55,.5,PAINT(0x34465c),x,.75,z);if(hyd){cy(g,.22,.6,PAINT(0xe07a1f),x,1.3,z)}else{cy(g,.05,.5,STEEL(),x,1.25,z);const w=new T.Mesh(new T.TorusGeometry(.22,.035,6,16),PAINT(0x34465c));w.rotation.x=Math.PI/2;w.position.set(x,1.5,z);g.add(w)}}
  cy(g,.55,1.6,PAINT(0x6b7480),2.9,.95,1.7);for(const x of [-2.4,2.4]){const gg=new T.Mesh(new T.CylinderGeometry(.14,.14,.07,16),M(0xf2f2f2));gg.position.set(x,1.25,0);g.add(gg);cy(g,.03,.4,STEEL(),x,1.0,0)}
  TAGS.push(['Choke manifold del equipo',new T.Vector3(cx,fy+2.2,cz)])}
 /* placa del manifold del stand pipe */
 bx(E,4.8,.05,1.9,PAINT(0x6b6a3a),10,fy+.025,-7);
 /* manifold de cementación: válvulas de tapón (lo-torc) y uniones giratorias */
 {const g=new T.Group();g.position.set(14.2,fy,-7);E.add(g);const BL=PAINT(0x2f5d8a),PP=PAINT(0x9aa6b3);bx(g,3.2,.2,1.5,DARK(),0,.1,0);for(const x of [-1.4,1.4])bx(g,.12,1.4,1.3,BL,x,.8,0);
  cy(g,.11,2.8,PP,0,.95,0,'x');cy(g,.11,2.8,PP,0,.95,.45,'x');for(const x of [-.8,0,.8])for(const z of [0,.45]){bx(g,.26,.3,.26,BL,x,.95,z);bx(g,.5,.05,.06,M(0x22262c),x,1.16,z)}
  for(const x of [-.4,.4]){const sw=new T.Mesh(new T.TorusGeometry(.25,.07,8,14,Math.PI),PP);sw.position.set(x,1.2,-.25);sw.rotation.y=Math.PI/2;g.add(sw)}
  bm(g,[-1.4,.95,0],[-2.9,.95,0],.1,PP);TAGS.push(['Manifold de cementación',new T.Vector3(14.2,fy+2.2,-7)])}
 /* llave de enrosque (iron roughneck) estacionada en el piso */
 {const IR=PAINT(0xb8281c),g=new T.Group();g.position.set(2.6,fy,3.8);E.add(g);TAGS.push(['Iron roughneck',new T.Vector3(2.6,fy+3,3.8)]);bx(g,1.4,.35,1.4,DARK(),0,.18,0);cy(g,.3,1.8,IR,0,1.25,0);const a=bm(g,[0,2,0],[1.4,1.5,-1.4],.32,IR);bx(g,1.1,1.5,.9,IR,1.6,1.3,-1.6).rotation.y=Math.PI/4;cy(g,.32,.5,DARK(),1.6,1.9,-1.6)}
 /* malacate (drawworks) detrás de la torre, con tambor y línea rápida */
 const DWK=PAINT(0x34465c);bx(E,5,.3,2.6,DARK(),0,fy+.15,-6.6);bx(E,1.1,2,2.2,DWK,-2.2,fy+1.3,-6.6);bx(E,1.1,2,2.2,DWK,2.2,fy+1.3,-6.6);cy(E,.75,3.2,M(0x9aa6b3,{metalness:.8}),0,fy+1.4,-6.6,'x');
 for(const s of [-1,1])cy(E,.55,1.4,DWK,s*3.2,fy+1.1,-6.6,'x');bx(E,3.3,.9,1.2,DWK,0,fy+.75,-7.4);
 bm(E,[0,fy+2.15,-6.6],[-.7,fy+H,-1.2],.06,M(0x22262c));
 /* cabina del perforador (doghouse) */
 const CB=PAINT(0x2f5d8a),cx0=6.8,cz0=-1.8;bx(E,3,.2,3.2,DARK(),cx0,fy+.1,cz0);bx(E,3.2,.2,3.4,DWK,cx0,fy+3.05,cz0);
 for(const [dx,dz] of [[-1.45,-1.55],[-1.45,1.55],[1.45,-1.55],[1.45,1.55]])bx(E,.12,2.85,.12,CB,cx0+dx,fy+1.6,cz0+dz);
 bx(E,.1,2.85,3.1,CB,cx0+1.45,fy+1.6,cz0);bx(E,.08,1.0,3.1,CB,cx0-1.45,fy+.65,cz0);
 const GL=glass(0x8fd3ff,.28);bx(E,.04,1.7,3.1,GL,cx0-1.45,fy+2.05,cz0);bx(E,2.8,1.7,.04,GL,cx0,fy+2.05,cz0-1.55);bx(E,2.8,2.85,.08,CB,cx0,fy+1.6,cz0+1.55);
 bx(E,.7,.9,.7,M(0x1d2430),cx0+.1,fy+.65,cz0);for(const s of [-1,1])bx(E,.5,.8,.9,M(0x1d2430),cx0-.4,fy+.6,cz0+s*.95);bx(E,.04,.4,.5,new T.MeshBasicMaterial({color:0x1f6fb5}),cx0-.66,fy+1.2,cz0+.95);
 /* casco del jack-up y patas de celosía triangular con sus jackhouses */
 if(o.hull){const [x0,x1,z0,z1]=o.hull,HT=o.hullTop??0,HD=o.hullD??8,HC=PAINT(0x6b7480);HC.userData.solid=1;bx(S,x1-x0,HD,z1-z0,HC,(x0+x1)/2,HT-HD/2-.25,(z0+z1)/2);bx(S,x1-x0+.05,1.6,z1-z0+.05,(()=>{const m=PAINT(0x8a2a22);m.userData.solid=1;return m})(),(x0+x1)/2,HT-HD+.55,(z0+z1)/2);
  const LG=PAINT(0xc9a23a);LG.userData.solid=1;const yb=o.legB??-48,yt=o.legT??(HT+32),r=2.3;
  for(const [lx,lz] of o.legs||[]){const P3=[0,1,2].map(n=>{const a=n/3*Math.PI*2+Math.PI/2;return [lx+Math.cos(a)*r,lz+Math.sin(a)*r]});
   for(const [px,pz] of P3)bm(S,[px,yb,pz],[px,yt,pz],.5,LG);
   for(let y=yb;y<yt;y+=3)for(let n=0;n<3;n++){const [ax,az]=P3[n],[cx,cz]=P3[(n+1)%3];bm(S,[ax,y,az],[cx,y,cz],.14,LG);bm(S,[ax,y,az],[cx,Math.min(yt,y+3),cz],.12,LG)}
   bx(S,7,5.5,7,HC,lx,HT+2.75,lz);bx(S,7.4,.4,7.4,DARK(),lx,HT+5.7,lz)}}
 /* plataforma de pozos (jacket fijo): patas, arriostramiento, conductores de los otros pozos con su cabezal y árbol, y el revestimiento del pozo activo hasta el lecho marino */
 if(o.wellbay){const W=o.wellbay,[x0,x1,z0,z1]=W.ext,yd=W.y??0,sb=W.seabed??-48,JC=PAINT(0xd9b23a);JC.userData.solid=1;const CN=PAINT(0x5c6672);CN.userData.solid=1;
  const LV2=[yd-1,yd-14,yd-28,sb+2],bat=4,cor=[[x0+.4,z0+.4,-1,-1],[x1-.4,z0+.4,1,-1],[x1-.4,z1-.4,1,1],[x0+.4,z1-.4,-1,1]],pt=(c,y)=>[c[0]+c[2]*bat*(yd-y)/(yd-sb),y,c[1]+c[3]*bat*(yd-y)/(yd-sb)];
  for(const c of cor)bm(S,pt(c,yd-.3),pt(c,sb-1),.7,JC);
  for(let n=0;n<LV2.length;n++)for(let q=0;q<4;q++){const a=cor[q],b=cor[(q+1)%4];bm(S,pt(a,LV2[n]),pt(b,LV2[n]),.32,JC);if(n<LV2.length-1){bm(S,pt(a,LV2[n]),pt(b,LV2[n+1]),.22,JC);bm(S,pt(b,LV2[n]),pt(a,LV2[n+1]),.22,JC)}}
  for(const [gx,gz] of [[x0,z0],[x1,z0],[x0,z1],[x1,z1]]);bx(S,x1-x0,.7,.5,DARK(),(x0+x1)/2,yd-.55,z0+.3);bx(S,x1-x0,.7,.5,DARK(),(x0+x1)/2,yd-.55,z1-.3);bx(S,.5,.7,z1-z0,DARK(),x0+.3,yd-.55,(z0+z1)/2);bx(S,.5,.7,z1-z0,DARK(),x1-.3,yd-.55,(z0+z1)/2);
  const all=[...(W.wells||[]),W.main];
  for(const w of all){const [wx,wz]=w,isM=w===W.main,top=isM?yd-1.2:yd+.05;cy(S,.5,top-sb+3,CN,wx,(top+sb-3)/2,wz);
   for(const y of LV2.slice(1,3)){const g=new T.Mesh(new T.TorusGeometry(.62,.1,8,20),JC);g.rotation.x=Math.PI/2;g.position.set(wx,y,wz);S.add(g)}
   const mud=new T.Mesh(new T.CylinderGeometry(.9,1.3,.6,20),M(0x8a7a5a,{roughness:.95}));mud.position.set(wx,sb+.2,wz);S.add(mud)}
  if(W.main){const [mx,mz]=W.main;cy(S,.62,.5,CN,mx,yd-1.45,mz)}
  for(const [wx,wz] of W.wells||[]){const g=new T.Group();g.position.set(wx,yd,wz);S.add(g);const GY=PAINT(0x8a95a3),RD=PAINT(0xb8281c);
   cy(g,.75,.18,GY,0,.14,0);cy(g,.55,.55,GY,0,.5,0);cy(g,.72,.16,GY,0,.85,0);cy(g,.45,.6,GY,0,1.2,0);cy(g,.6,.14,GY,0,1.55,0);
   bx(g,.55,.7,.55,RD,0,1.95,0);cy(g,.06,.5,STEEL(),.45,1.95,0,'x');const hw=new T.Mesh(new T.TorusGeometry(.2,.035,6,16),RD);hw.rotation.y=Math.PI/2;hw.position.set(.72,1.95,0);g.add(hw);
   bx(g,.5,.5,.5,RD,0,2.55,0);cy(g,.18,.7,GY,0,2.55,.5,'z');cy(g,.3,.1,GY,0,2.55,.88,'z');cy(g,.3,.25,GY,0,2.95,0)}}

 /* pipe rack con tubería en el cantiliver */
 if(o.rack){const [rx,ry,rz]=o.rack,Lp=10,g=new T.Group();TAGS.push(['Pipe rack',new T.Vector3(rx,ry+2.6,rz)]);g.position.set(rx,ry,rz);E.add(g);const BM=PAINT(0x34465c),PP=PAINT(0x9a2016);
  for(const x of [-4,0,4]){bx(g,.35,.45,5.2,BM,x,.22,0);for(const s of [-1,1])bx(g,.25,1.9,.25,BM,x,1,s*2.5)}
  let row=0;for(const n of [9,8,7,6]){for(let q=0;q<n;q++){const z=(q-(n-1)/2)*.48;cy(g,.22,Lp,PP,0,.67+row*.42,z,'x')}row++}}
 /* grúas de pedestal en la cubierta principal */
 const crane=(x,z,yaw)=>{const g=new T.Group();g.position.set(x,0,z);E.add(g);const Y=PAINT(0xd98c1c);cy(g,1.1,12,Y,0,6,0);cy(g,1.5,.4,DARK(),0,12.2,0);
  const h=new T.Group();h.position.y=12.4;h.rotation.y=yaw;g.add(h);bx(h,4,2.6,3,Y,-.6,1.3,0);bx(h,1.3,1.6,1.2,glass(0x8fd3ff,.35),1.8,1.4,1.2);bm(h,[-1.6,2.6,.9],[0,5.5,0],.18,DARK());bm(h,[-1.6,2.6,-.9],[0,5.5,0],.18,DARK());
  const L=22,el=.62,tip=[1.2+L*Math.cos(el),1+L*Math.sin(el),0];for(const s of [-1,1])bm(h,[1.2,1,s*.7],[tip[0],tip[1],s*.18],.16,Y);for(const s of [-1,1])bm(h,[1.2,1.8,s*.5],[tip[0],tip[1]+.3,s*.12],.12,Y);
  for(let n=1;n<10;n++){const u=n/10,px=1.2+L*Math.cos(el)*u,py=1+L*Math.sin(el)*u,w=.7-.52*u;bm(h,[px,py,-w],[px,py,w],.07,Y);bm(h,[px,py,-w],[px+L*Math.cos(el)/10,py+L*Math.sin(el)/10+.5,w],.06,Y)}
  bm(h,[0,5.5,0],[tip[0],tip[1]+.3,0],.04,M(0x22262c));bm(h,[tip[0],tip[1],0],[tip[0],tip[1]-9,0],.04,M(0x22262c));bx(h,.5,.7,.4,PAINT(0xb8281c),tip[0],tip[1]-9.3,0)};
 for(const [x,z,yw] of o.cranes||[])crane(x,z,yw);
 tdUpdate(0,false);
 TAGS.push(['Top drive',{get:()=>new T.Vector3(1.2,TG.position.y+1.5,0)}],['Malacate',new T.Vector3(0,fy+3,-6.6)],['Cabina del perforador',new T.Vector3(6.8,fy+3.6,-1.8)],['Manguera del kelly',new T.Vector3(2.2,fy+11,-2)]);
 edges(S);edges(E);return {S,E,tdUpdate,tags:TAGS}}
/* ===== MGS a escala del armador (coordenadas de celda C=2.4: y=0 centro de celda, piso en -C/2): patín con plataforma, recipiente alto, venteo, pierna de lodo, escalera y plataforma superior con barandal ===== */
function mgsModel(C=2.4){const g=new T.Group(),H=C/2,RD=PAINT(0xd9483b),DK=DARK(),SK=PAINT(0x34465c),YL=PAINT(0xd9a520),ST=STEEL();
 const cyl=(r,h,m,x,y,z)=>{const o=new T.Mesh(new T.CylinderGeometry(r,r,h,32),m);o.position.set(x,y,z);g.add(o);return o},box=(w,h,d,m,x,y,z)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);g.add(o);return o};
 const bar=(a,b,w,m)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),o=new T.Mesh(new T.CylinderGeometry(w,w,A.distanceTo(B),8),m);o.position.copy(A).add(B).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.clone().sub(A).normalize());g.add(o);return o};
 box(C*.96,.18,C*.96,SK,0,-H+.09,0);for(const [sx,sz] of [[-1,-1],[1,-1],[-1,1],[1,1]])cyl(.07,.5,DK,sx*.55,-H+.43,sz*.55);
 const y0=-.5,y1=5.4,R=.85;cyl(R,y1-y0,RD,0,(y0+y1)/2,0);for(const [y,s] of [[y0,-1],[y1,1]]){const h=new T.Mesh(new T.SphereGeometry(R,32,12,0,Math.PI*2,s>0?0:Math.PI/2,Math.PI/2),RD);h.scale.y=.45;h.position.y=y;g.add(h)}
 for(const y of [.6,2.6,4.6])cyl(R+.04,.1,DK,0,y,0);
 cyl(.16,5.2,ST,0,y1+.35+2.6,0);cyl(.24,.12,DK,0,y1+.42,0);const gn=new T.Mesh(new T.TorusGeometry(.35,.16,10,20,Math.PI),ST);gn.position.set(.35,y1+5.95,0);g.add(gn);cyl(.16,.5,ST,.7,y1+5.7,0);
 bar([.5,-.4,.5],[.82,-.4,.82],.13,ST);bar([.82,-.4,.82],[.82,1.5,.82],.13,ST);bar([.82,1.5,.82],[1.05,1.5,1.05],.13,ST);cyl(.17,.08,DK,.82,1.5,.82);
 const sg=box(.08,1.6,.12,new T.MeshStandardMaterial({color:0x8fd3ff,metalness:.1,roughness:.2}),0,1.4,0);sg.position.set(Math.cos(-Math.PI/4)*(R+.06)*-1,1.4,Math.sin(-Math.PI/4)*(R+.06));sg.rotation.y=Math.PI/4;
 const gg=new T.Mesh(new T.CylinderGeometry(.13,.13,.06,16),M(0xf2f2f2));gg.rotation.x=Math.PI/2;gg.position.set(-.35,3.2,R+.03);g.add(gg);
 const lx=-.68,lz=-.68;for(const s of [-1,1])bar([lx+s*.18,-H+.18,lz-s*.18],[lx+s*.18,y1+.6,lz-s*.18],.035,YL);for(let y=-H+.5;y<y1+.5;y+=.35)bar([lx-.18,y,lz+.18],[lx+.18,y,lz-.18],.025,YL);
 const pf=new T.Mesh(new T.RingGeometry(R,R+.5,40),new T.MeshStandardMaterial({color:0x4d5a6a,metalness:.5,roughness:.6,side:T.DoubleSide}));pf.rotation.x=-Math.PI/2;pf.position.y=y1-.1;g.add(pf);
 const rl=new T.Mesh(new T.TorusGeometry(R+.48,.035,6,48),YL);rl.rotation.x=Math.PI/2;rl.position.y=y1+.9;g.add(rl);const rl2=rl.clone();rl2.position.y=y1+.45;g.add(rl2);
 for(let q=0;q<10;q++){const a=q/10*Math.PI*2;if(Math.abs(a-Math.PI*1.25)<.4)continue;bar([Math.cos(a)*(R+.48),y1-.1,Math.sin(a)*(R+.48)],[Math.cos(a)*(R+.48),y1+.9,Math.sin(a)*(R+.48)],.03,YL)}
 edges(g);return g}
/* ===== Mar y cielo: domo de cielo con degradado y sol, mar con oleaje animado y niebla al horizonte → {G, update(t)} ===== */
function seaSky(o={}){const G=new T.Group(),seaY=o.seaY??-14,R=o.R??900,sun=new T.Vector3(...(o.sun||[.5,.35,-.6])).normalize();
 const sky=new T.Mesh(new T.SphereGeometry(R,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{sun:{value:sun}},
  vertexShader:'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 sun;varying vec3 vD;void main(){float h=clamp(vD.y,-.1,1.);vec3 zen=vec3(.13,.36,.66),hor=vec3(.78,.87,.94),sea=vec3(.55,.7,.8);vec3 c=h>0.?mix(hor,zen,pow(h,.55)):mix(hor,sea,clamp(-h*10.,0.,1.));float s=max(dot(vD,sun),0.);c+=vec3(1.,.93,.75)*(pow(s,700.)*2.+pow(s,12.)*.25);gl_FragColor=vec4(c,1.);}'}));
 sky.renderOrder=-10;sky.userData.noEdge=1;G.add(sky);
 const sm=new T.ShaderMaterial({uniforms:{t:{value:0},sun:{value:sun},cp:{value:new T.Vector3()}},
  vertexShader:'uniform float t;varying vec3 vW;varying vec3 vN;float w(vec2 p){return .55*sin(p.x*.06+t*.9)+.35*sin(p.y*.085-t*1.1+p.x*.02)+.18*sin((p.x+p.y)*.17+t*1.7)+.08*sin(p.x*.41-p.y*.33+t*2.6);}void main(){vec3 p=position;vec2 q=vec2(p.x,-p.y);float h=w(q),e=.6;float hx=w(q+vec2(e,0.))-h,hz=w(q+vec2(0.,e))-h;vN=normalize(vec3(-hx/e,1.,-hz/e));vec4 W=modelMatrix*vec4(p.x,p.y,h,1.);vW=W.xyz;gl_Position=projectionMatrix*viewMatrix*W;}',
  fragmentShader:'uniform vec3 sun;uniform vec3 cp;varying vec3 vW;varying vec3 vN;void main(){vec3 v=normalize(cp-vW);vec3 n=normalize(vN);float f=pow(1.-max(dot(n,v),0.),3.);vec3 deep=vec3(.02,.17,.27),shal=vec3(.05,.33,.42),skyc=vec3(.62,.78,.9);vec3 c=mix(mix(deep,shal,clamp(n.y*1.-.5,0.,1.)),skyc,f*.85);vec3 hv=normalize(sun+v);c+=vec3(1.,.95,.8)*pow(max(dot(n,hv),0.),220.)*.7;float d=length(cp.xz-vW.xz);c=mix(c,vec3(.78,.87,.94),clamp((d-180.)/600.,0.,1.));gl_FragColor=vec4(c,.86);}',transparent:true,side:T.DoubleSide});
 const sea=new T.Mesh(new T.PlaneGeometry(R*1.8,R*1.8,220,220),sm);sea.rotation.x=-Math.PI/2;sea.position.y=seaY;sea.userData.noEdge=1;sea.renderOrder=2;G.add(sea);
 if(o.seabedY!=null){const sb=new T.Mesh(new T.CircleGeometry(R*.9,64),new T.MeshStandardMaterial({color:0x6f7866,roughness:1}));sb.rotation.x=-Math.PI/2;sb.position.y=o.seabedY-.4;sb.userData.noEdge=1;G.add(sb)}
 return {G,update(t,cam){sm.uniforms.t.value=t;if(cam)sm.uniforms.cp.value.copy(cam.position)}}}
/* PSV en corte (entrada abajo, descarga lateral +x) */
function psv(x,y,z,s=1){const g=new T.Group();g.position.set(x,y,z);g.scale.setScalar(s);sc.add(g);
 const PB=PAINT(0xb8281c);g.add(rev([[.32,-1.25],[.42,-1.25],[.42,-1.1],[.34,-1.05],[.34,-.75],[.62,-.55],[.76,-.2],[.76,.25],[.6,.5],[.48,.6],[.48,.75],[.25,.75],[.25,.45],[.5,.3],[.52,-.2],[.4,-.45],[.27,-.6],[.27,-1.25],[.32,-1.25]],PB,'paint',[-Math.PI/4,Math.PI/4]));
 const noz=add(new T.CylinderGeometry(.22,.26,.7,20),M(0x9aa6b3),[0,-.45,0],g);
 add(new T.CylinderGeometry(.32,.36,.75,28),PB,[.95,0,0],g).rotation.z=Math.PI/2;add(new T.CylinderGeometry(.55,.55,.12,28),STEEL(),[1.35,0,0],g).rotation.z=Math.PI/2;
 const bn=rev([[.46,.75],[.5,.75],[.5,.9],[.44,.95],[.38,2.6],[.42,2.65],[.42,2.8],[.2,2.8],[.2,2.72],[.32,2.66],[.36,.95],[.4,.9],[.4,.82],[.46,.75]],PB,'paint',[-Math.PI/4,Math.PI/4]);g.add(bn);
 add(new T.CylinderGeometry(.16,.2,.4,12),M(0x8796a8),[0,3,0],g);add(new T.CylinderGeometry(.06,.06,.5,10),M(0x2a2f36),[0,3.35,0],g);
 const disc=add(new T.CylinderGeometry(.32,.32,.12,24),M(0xc9d3de,{metalness:.7}),[0,-.05,0],g);const stem=add(new T.CylinderGeometry(.05,.05,1.8,10),M(0xc9d3de),[0,1,0],g);
 const sp=new T.Group();g.add(sp);{const pts=[];for(let i=0;i<=160;i++){const a=i/160*Math.PI*2*8;pts.push(V3(Math.cos(a)*.27,i/160,Math.sin(a)*.27))}add(new T.TubeGeometry(new T.CatmullRomCurve3(pts),300,.04,6,false),M(0x2fd27a,{metalness:.3}),null,sp)}
 const plt=add(new T.CylinderGeometry(.3,.3,.07,20),M(0x8796a8),[0,2.62,0],g);const low=add(new T.CylinderGeometry(.3,.3,.07,20),M(0x8796a8),[0,.3,0],g);
 /* set(levante 0-1, compresión del resorte 0-1: tornillo de ajuste de la BPV) */
 let L0=0;const set=(l,c=0)=>{L0=l;const d=l*.35,tp=2.62-c*.8;plt.position.y=tp;disc.position.y=-.05+d;stem.position.y=1+d;low.position.y=.3+d;sp.position.y=.34+d;sp.scale.y=Math.max(.25,tp-.04-(.34+d))};set(0);
 return {g,set,disc,out:()=>V3(x+1.35*s,y,z),in:()=>V3(x,y-1.25*s,z)}}
/* Coriolis montado VERTICAL (bandera) · flujo hacia arriba: la línea sube por el cuerpo y los dos tubos en U quedan de lado (+x).
   Sin flujo, los recortes caen de regreso a la línea en lugar de asentarse en los tubos. s = escala. tick(t,amp) vibra los tubos en oposición. */
function coriolisV(x,y=0,z=0,s=1){const g=new T.Group();g.position.set(x,y,z);g.scale.setScalar(s);sc.add(g);const ST=STEEL(),BODY=PAINT(0x6f7b88);
 const pp=(a,b,r,m)=>{const A=V3(...a),B=V3(...b),L=A.distanceTo(B),c=new T.Mesh(new T.CylinderGeometry(r,r,L,28),m);c.position.copy(A).add(B).multiplyScalar(.5);c.quaternion.setFromUnitVectors(V3(0,1,0),B.clone().sub(A).normalize());g.add(c);return c};
 pp([0,-1.4,0],[0,1.4,0],.26,ST);for(const yy of [-1.4,1.4]){const f=add(new T.CylinderGeometry(.62,.62,.14,32),ST,[0,yy,0],g);boltRing(g,[0,yy,0],'y',.5)}
 /* múltiple/divisor de flujo (cuerpo) */
 pp([0,-1.05,0],[0,1.05,0],.42,BODY);for(const yy of [-1.05,1.05])add(new T.SphereGeometry(.42,24,14),BODY,[0,yy,0],g);
 /* tubos de medición gemelos (en U acostada hacia +x) */
 const tubes=[];for(const dz of [-.17,.17]){const cv=new T.CatmullRomCurve3([[.2,-.75],[1.2,-.75],[2.2,-.68],[2.75,-.3],[2.85,0],[2.75,.3],[2.2,.68],[1.2,.75],[.2,.75]].map(([a,b])=>V3(a,b,dz)),false,'centripetal');
  const m=new T.Mesh(new T.TubeGeometry(cv,80,.1,14,false),M(0xd9e2ea,{metalness:.75,roughness:.22}));const tg=new T.Group();tg.add(m);g.add(tg);tubes.push(tg)}
 /* bobina impulsora (drive) y pick-offs */
 add(new T.CylinderGeometry(.1,.1,.42,16),M(0x2f7fd0,{metalness:.4}),[2.86,0,0],g).rotation.x=Math.PI/2;
 for(const yy of [-.72,.72]){add(new T.CylinderGeometry(.09,.09,.42,16),M(0xd67a2a,{metalness:.4}),[1.6,yy,0],g).rotation.x=Math.PI/2}
 /* carcasa en corte (cuarto frontal removido) */
 const hs=new T.Shape();hs.moveTo(.3,-.95);hs.lineTo(2.3,-.95);hs.quadraticCurveTo(3.25,-.95,3.25,0);hs.quadraticCurveTo(3.25,.95,2.3,.95);hs.lineTo(.3,.95);
 const shell=new T.Mesh(new T.ExtrudeGeometry(hs,{depth:.62,bevelEnabled:false}),M(0x8f9aa6,{metalness:.6,roughness:.35,transparent:true,opacity:.28,depthWrite:false,side:T.DoubleSide}));shell.position.z=-.31;shell.userData.noEdge=1;g.add(shell);
 /* transmisor */
 pp([-.42,.3,0],[-.75,.3,0],.07,ST);const tx=new T.Mesh(new T.CylinderGeometry(.3,.3,.42,28),M(0x2d5fa0,{metalness:.5,roughness:.35}));tx.rotation.z=Math.PI/2;tx.position.set(-.96,.3,0);g.add(tx);
 const gl=add(new T.CircleGeometry(.24,28),M(0x18402a,{emissive:0x2fd27a,emissiveIntensity:.35}),[-1.18,.3,0],g);gl.rotation.y=-Math.PI/2;
 /* flecha de flujo */
 const ar=new T.Mesh(new T.ConeGeometry(.16,.4,16),M(0x2fd27a,{emissive:0x2fd27a,emissiveIntensity:.4}));ar.position.set(-.55,-1.0,0);g.add(ar);
 const P=[[0,-1.6],[0,-.75],[.2,-.75],[1.2,-.75],[2.2,-.68],[2.75,-.3],[2.85,0],[2.75,.3],[2.2,.68],[1.2,.75],[.2,.75],[0,.75],[0,1.6]].map(([a,b])=>V3(x+a*s,y+b*s,z));
 return {g,tubes,path:P,tick:(t,amp=1)=>{tubes.forEach((tg,i)=>{tg.rotation.y=(i?1:-1)*.012*amp*Math.sin(t*.02)})},inlet:V3(x,y-1.6*s,z),outlet:V3(x,y+1.6*s,z)}}
/* ---------- columna en corte tipo CAD (cuarto frontal removido con achurado) ---------- */
const SCUT=[Math.PI*1.5,Math.PI*2],RED=0xb8281c,GRYB=0x8a95a3;
function revC(prof,col,hk){return rev(prof,typeof col==='number'?PAINT(col):col,hk||'paint',SCUT,72)}
function bolts(g,y,R,n){const D=DARK();for(let k=0;k<n;k++){const a=(k+.5)/n*Math.PI*2,x=Math.sin(a)*R,z=Math.cos(a)*R;if(x<.02&&z>-.02)continue;const st=new T.Mesh(new T.CylinderGeometry(.04,.04,.36,8),D);st.position.set(x,y,z);g.add(st);for(const s of [-1,1]){const nt=new T.Mesh(new T.CylinderGeometry(.075,.075,.08,6),D);nt.position.set(x,y+s*.16,z);g.add(nt)}}}
const SMC={};function stackModel(t,C=2.4){if(SMC[t+C])return cl(SMC[t+C]);const g=new T.Group(),RUB=RUBBER(),STl=STEEL(),H=C/2;
 if(t==='wh'){g.add(revC([[.45,-H],[1.2,-H],[1.2,-H+.2],[.95,-H+.2],[.92,H-.28],[1.15,H-.28],[1.15,H],[.45,H]],GRYB,'steel'));bolts(g,H-.14,1.02,12);bolts(g,-H+.1,1.08,12)}
 else if(t==='dsp'||t==='dsa'){const top=t==='dsa'?1.0:1.15,ri=t==='dsa'?.4:.45;g.add(revC([[.45,-H],[1.15,-H],[1.15,-H+.25],[.9,-H+.25],[.86,H-.25],[top,H-.25],[top,H],[ri,H],[ri,H-.3],[.45,-H+.3]],GRYB,'steel'));bolts(g,H-.12,top-.13,t==='dsa'?10:12);bolts(g,-H+.12,1.02,12)}
 else if(t==='ann'){/* anular: cuerpo con cabeza esférica, pistón (azul) y elemento de empaque (negro) */
  g.add(revC([[.45,-H],[1.1,-H],[1.1,-H+.2],[1.28,-H+.3],[1.32,-.1],[1.22,.45],[1.0,.8],[.72,.95],[.95,.95],[.95,H],[.45,H],[.45,.86],[.82,.74],[1.1,.32],[1.14,-.78],[.6,-.78],[.6,-.95],[.45,-.95]],RED));
  g.add(revC([[.62,-.76],[1.12,-.76],[1.12,-.36],[.96,-.36],[.96,.04],[.78,.04],[.62,-.3]],0x3f7fc4,'steel'));
  g.add(revC([[.47,.06],[.95,.06],[1.06,.3],[.82,.7],[.47,.58]],RUB,'rubber'));bolts(g,H-.13,.85,10);bolts(g,-H+.1,1.0,12)}
 else if(t==='ram'){/* arietes dobles: cuerpo en corte, dos juegos de arietes, bonetes y cilindros */
  const b=cutBox(2.1,C*.78,1.25,PAINT(RED),'paint',.45,.32);g.add(b);
  for(const y of [-.42,.42]){for(const s of [-1,1]){const rm=new T.Mesh(new T.BoxGeometry(.55,.32,.62),STEEL());rm.position.set(s*.5,y,0);g.add(rm);const pk=new T.Mesh(new T.BoxGeometry(.08,.32,.62),RUB);pk.position.set(s*.2,y,0);g.add(pk);
   const bn=new T.Mesh(new T.CylinderGeometry(.42,.42,.35,28),PAINT(RED));bn.rotation.z=Math.PI/2;bn.position.set(s*1.22,y,0);g.add(bn);const cy=new T.Mesh(new T.CylinderGeometry(.3,.3,.55,24),PAINT(0x9a2016));cy.rotation.z=Math.PI/2;cy.position.set(s*1.66,y,0);g.add(cy);const lk=new T.Mesh(new T.CylinderGeometry(.08,.08,.3,12),STEEL());lk.rotation.z=Math.PI/2;lk.position.set(s*2.04,y,0);g.add(lk)}}
  for(const y of [-H+.08,H-.08]){const f=revC([[.45,y-.09],[1.0,y-.09],[1.0,y+.09],[.45,y+.09]],RED);g.add(f)}bolts(g,H-.08,.88,10);bolts(g,-H+.08,.88,10)}
 else if(t==='rcd'){/* cuerpo de la RCD: brida inferior, salida lateral, junta bridada, alojamiento del bowl y brida superior para la campana */
  g.add(revC([[.75,-H],[1.15,-H],[1.15,-H+.22],[.95,-H+.22],[.95,.12],[1.27,.12],[1.27,.42],[1.06,.42],[1.06,H-.25],[1.15,H-.25],[1.15,H],[.88,H],[.88,.02],[.75,-.08]],RED));
  bolts(g,.27,1.16,20);bolts(g,H-.12,1.02,14);bolts(g,-H+.11,1.05,14);
  for(const a of [.6,2.2]){const pt=new T.Mesh(new T.CylinderGeometry(.07,.07,.25,10),STEEL());pt.rotation.z=Math.PI/2;pt.position.set(Math.cos(a)*1.12,.7,Math.sin(a)*1.12);g.add(pt)}}
 else if(t==='bell'){/* campana bridada: carrete con boca acampanada */
  g.add(revC([[.62,-H],[1.15,-H],[1.15,-H+.22],[.8,-H+.22],[.8,.55],[.95,.85],[1.1,H],[.98,H],[.82,.9],[.66,.55],[.62,-H+.3]],GRYB,'steel'));bolts(g,-H+.11,1.02,14)}
 else if(t==='div'){/* diverter: alojamiento con elemento empacador y salida a la flow line; arriba, la mesa rotaria */
  g.add(revC([[.62,-H],[1.15,-H],[1.15,-H+.22],[1.2,-H+.3],[1.25,.62],[.62,.62]],0x2f6db0,'paint'));
  g.add(revC([[.64,-.4],[1.0,-.4],[1.0,.3],[.64,.3]],RUB,'rubber'));
  const tb=new T.Mesh(new T.CylinderGeometry(1.5,1.5,.28,40),DARK());tb.position.y=.8;g.add(tb);const rt=new T.Mesh(new T.CylinderGeometry(.62,.62,.3,32),STEEL());rt.position.y=.82;g.add(rt);bolts(g,-H+.11,1.02,14)}
 edges(g);SMC[t+C]=g;return cl(g)}
function cl(g){const c=g.clone();c.traverse(o=>{if(o.isMesh&&!o.userData.noEdge)o.material=o.material.clone()});return c}
/* ---------- insertos de la RCD (posición instalada; y=0 es la celda de la RCD) ---------- */
const IMC={};function insModel(k,C=2.4){if(IMC[k+C])return cl(IMC[k+C]);const g=new T.Group(),RUB=RUBBER(),STl=STEEL(),H=C/2,GR=0x9aa3ae;
 if(k==='brg'){/* ensamble de baleros, pieza completa (sin corte): cuerpo de rodamientos FIJO asegurado por el clamp; GIRAN con la sarta el elemento sellante inferior (negro) y el coffee pot (rojo) con el sello superior adentro */
  const FL=(p,m)=>rev(p.concat([p[0]]),m,'steel',null,128);
  g.add(FL([[.5,.3],[.86,.3],[.86,.56],[.83,.6],[.83,.76],[.86,.8],[.86,.97],[.5,.97]],PAINT(0x5a6f8a)));
  const R=new T.Group();R.name='rot';g.add(R);
  R.add(FL([[.22,.32],[.5,.32],[.5,1.0],[.22,1.0]],STEEL()));
  {const pr=[[.22,.32],[.64,.32],[.64,.2]];for(let n=1;n<=24;n++){const u=n/24;pr.push([.64-.37*Math.pow(u,1.25),.2-u*1.1])}pr.push([.26,-.93],[.22,-.95]);R.add(FL(pr,RUB))}
  const RD=PAINT(RED);
  R.add(FL([[.22,.97],[.62,.97],[.62,1.17],[.5,1.2],[.5,1.27],[.58,1.3],[.58,1.98],[.52,2.06],[.3,2.08],[.22,2.08]],RD));
  const W=M(0xf2f2f2),OK=M(0xff8a2a,{emissive:0x552200});
  for(let q=0;q<10;q++){const a=q/10*Math.PI*2,b=new T.Mesh(new T.CylinderGeometry(.035,.035,.06,6),STEEL());b.rotation.x=Math.PI/2;b.position.set(Math.sin(a)*.625,1.07,Math.cos(a)*.625);b.lookAt(0,1.07,0);b.rotateX(Math.PI/2);R.add(b)}
  for(let q=0;q<3;q++){const a=q/3*Math.PI*2+.4,st=new T.Mesh(new T.BoxGeometry(.08,.55,.02),OK);st.position.set(Math.sin(a)*.585,1.62,Math.cos(a)*.585);st.rotation.y=a;R.add(st)}
  const lb=new T.Mesh(new T.BoxGeometry(.06,.1,.02),W);lb.position.set(.3,1.75,.5);lb.rotation.y=Math.atan2(.3,.5);R.add(lb);
  for(const s of [-1,1]){const ey=new T.Mesh(new T.TorusGeometry(.07,.022,8,16),STEEL());ey.position.set(s*.42,2.11,0);R.add(ey)}
  const dp=new T.Mesh(new T.CylinderGeometry(.2,.2,4.2,24),STl);dp.position.y=.7;g.add(dp);const tj=new T.Mesh(new T.CylinderGeometry(.27,.27,.3,24),STl);tj.position.y=2.45;g.add(tj)}
 else if(k==='tp'){g.add(revC([[.0,-.35],[.86,-.35],[.86,.9],[.3,.9],[.3,1.05],[0,1.05]],GR,'steel'));for(const y of [.05,.45])g.add(revC([[.82,y],[.9,y],[.9,y+.1],[.82,y+.1]],RUB,'rubber'));const ls=new T.Mesh(new T.CylinderGeometry(.16,.16,.9,20),STl);ls.position.y=1.45;g.add(ls)}
 else if(k==='snub'){g.add(revC([[.3,.92],[.86,.92],[.86,-.04],[.6,-.14],[.3,-.14]],0x6f7a88,'steel'));for(const y0 of [-.14,-.55])g.add(revC([[.16,y0],[.58,y0],[.44,y0-.38],[.16,y0-.4]],RUB,'rubber'));
  g.add(revC([[.32,.92],[.42,.92],[.42,1.9],[.62,1.9],[.62,2.05],[.32,2.05]],0xe07a1f,'paint'));const tb=new T.Mesh(new T.CylinderGeometry(.13,.13,4,20),STl);tb.position.y=.6;g.add(tb)}
 else if(k==='log'){g.add(revC([[.22,.92],[.86,.92],[.86,.1],[.6,0],[.22,0]],0x6f7a88,'steel'));g.add(revC([[.08,0],[.4,0],[.3,-.5],[.08,-.5]],RUB,'rubber'));
  g.add(revC([[.1,.92],[.18,.92],[.18,2.1],[.1,2.1]],0xe07a1f,'paint'));const gh=new T.Mesh(new T.BoxGeometry(.5,.35,.5),DARK());gh.position.y=2.25;g.add(gh);const cb=new T.Mesh(new T.CylinderGeometry(.025,.025,4.4,8),M(0x111111));cb.position.y=.4;g.add(cb)}
 else if(k==='wb'){g.add(revC([[.78,-.1],[.86,-.1],[.86,.92],[.78,.92]],GR,'steel'))}
 edges(g);IMC[k+C]=g;return cl(g)}
/* ===== Modelos del estándar IWCF-L4: se construyen con el motor IWCF3D (iwcf3d.js) y se copian a esta escena =====
   K.iwcf(clave,{cut:true,close:0,edges:true}) → Group con una subgrupo por pieza (name = clave de la pieza).
   Claves: annular, rams, stack, manifold, mgs, accum, panel, rcd, mpdman, mpdsys, cxp3, plugv, cormf, gatev, mpump, rig */
const IWC={v:null,cache:new Map(),mats:new Map(),tex:new Map()};
function iwcfReady(){return !!(window.IWCF3D&&window.IWCF3D.Viewer)}
function iwcfViewer(){if(IWC.v)return IWC.v;const d=document.createElement('div');d.style.cssText='position:fixed;left:-40px;top:-40px;width:16px;height:16px;overflow:hidden;pointer-events:none;opacity:0;z-index:-1';document.body.appendChild(d);IWC.v=new window.IWCF3D.Viewer(d);IWC.v.active=false;return IWC.v}
function iwTex(t){if(!t||!t.image)return null;let o=IWC.tex.get(t.uuid);if(o)return o;o=t.image instanceof HTMLCanvasElement?new T.CanvasTexture(t.image):new T.Texture(t.image);o.needsUpdate=true;o.wrapS=t.wrapS===1000?T.RepeatWrapping:t.wrapS===1002?T.MirroredRepeatWrapping:T.ClampToEdgeWrapping;o.wrapT=t.wrapT===1000?T.RepeatWrapping:t.wrapT===1002?T.MirroredRepeatWrapping:T.ClampToEdgeWrapping;o.repeat.set(t.repeat.x,t.repeat.y);o.offset.set(t.offset.x,t.offset.y);o.rotation=t.rotation;o.center.set(t.center.x,t.center.y);if(t.colorSpace==='srgb'&&T.sRGBEncoding)o.encoding=T.sRGBEncoding;o.anisotropy=4;IWC.tex.set(t.uuid,o);return o}
function iwMat(m){if(!m)return null;let o=IWC.mats.get(m.uuid);if(o)return o;const c=x=>new T.Color(x.r,x.g,x.b),sd=m.side===2?T.DoubleSide:m.side===1?T.BackSide:T.FrontSide;
 if(m.isLineBasicMaterial)o=new T.LineBasicMaterial({color:c(m.color),transparent:m.transparent,opacity:m.opacity,depthWrite:m.depthWrite});
 else if(m.isMeshBasicMaterial)o=new T.MeshBasicMaterial({color:c(m.color),map:iwTex(m.map),transparent:m.transparent,opacity:m.opacity,side:sd,depthWrite:m.depthWrite});
 else o=new T.MeshStandardMaterial({color:c(m.color),emissive:m.emissive?c(m.emissive):new T.Color(0),emissiveIntensity:m.emissiveIntensity??1,metalness:m.metalness??.3,roughness:m.roughness??.6,map:iwTex(m.map),transparent:m.transparent,opacity:m.opacity,side:sd,depthWrite:m.depthWrite,flatShading:!!m.flatShading,polygonOffset:!!m.polygonOffset,polygonOffsetFactor:m.polygonOffsetFactor||0,polygonOffsetUnits:m.polygonOffsetUnits||0});
 IWC.mats.set(m.uuid,o);return o}
function iwGeo(g){const o=new T.BufferGeometry();for(const [k,a] of Object.entries(g.attributes)){if(!a.array)continue;o.setAttribute(k,new T.BufferAttribute(a.array,a.itemSize,a.normalized))}if(g.index)o.setIndex(new T.BufferAttribute(g.index.array,1));for(const gr of g.groups||[])o.addGroup(gr.start,gr.count,gr.materialIndex);return o}
function iwConv(s,gm){if(s.isInstancedMesh||s.isGridHelper||s.isCamera||s.isLight)return null;let o;const gk=s.geometry&&s.geometry.uuid;const geo=()=>{if(!gm.has(gk))gm.set(gk,iwGeo(s.geometry));return gm.get(gk)};
 if(s.isMesh){o=new T.Mesh(geo(),Array.isArray(s.material)?s.material.map(iwMat):iwMat(s.material));o.userData.edged=1}else if(s.isLineSegments){o=new T.LineSegments(geo(),iwMat(s.material));o.userData.noEdge=1}else if(s.isLine){o=new T.Line(geo(),iwMat(s.material))}else o=new T.Group();
 o.name=s.name||'';o.visible=s.visible;o.position.copy(s.position);o.quaternion.set(s.quaternion.x,s.quaternion.y,s.quaternion.z,s.quaternion.w);o.scale.copy(s.scale);o.renderOrder=s.renderOrder||0;
 const pt=s.userData&&s.userData.part;if(pt&&pt.key){o.userData.part=pt.key;o.userData.partName=pt.name;if(!o.name)o.name=pt.key}
 for(const ch of s.children){const c=iwConv(ch,gm);if(c)o.add(c)}return o}
function iwcf(key,o={}){if(!iwcfReady())throw new Error('Falta iwcf3d.js para los modelos IWCF');const ck=key+'|'+(o.cut??true)+'|'+(o.close??0)+'|'+(o.edges??true);let src=IWC.cache.get(ck);
 if(!src){const V=iwcfViewer();V.cut=o.cut??true;V.showEdges=o.edges??true;V.explode=0;V.load(key);if(o.close){V.close=o.close;V.rebuild('close')}src=iwConv(V.root,new Map());src.name='iwcf:'+key;src.userData.iwcf=key;for(const pt of V.parts)pt.clear();IWC.cache.set(ck,src);while(IWC.cache.size>(o.keep||4)){const [k0,old]=IWC.cache.entries().next().value;IWC.cache.delete(k0);old.traverse(m=>{if(m.geometry)m.geometry.dispose()})}}else{IWC.cache.delete(ck);IWC.cache.set(ck,src)}
 const g=src.clone();g.traverse(m=>{if(m.isMesh||m.isLineSegments){}});return g}
/* HCR (válvula hidráulica) con el estándar IWCF: válvula de compuerta IWCF + actuador hidráulico en medio corte */
function iwcfHCR(o={}){const cut=o.cut??true,g=iwcf('gatev',{cut,close:o.close||0});let pm=null,cm=null;g.traverse(m=>{if(m.isMesh&&m.userData.part==='body'){if(m.material.map&&!cm)cm=m.material;else if(!m.material.map&&!pm)pm=m.material}});pm=pm||PAINT(0xc0392b);cm=cm||HATCH('paint');
 g.traverse(m=>{if(m.userData.part==='hw')m.visible=false});const A=new T.Group();A.name='act';A.userData.part='act';A.userData.partName='Actuador hidráulico (cilindro de apertura y cierre)';
 const half=(prof,mat)=>{const P=prof.map(([r,y])=>new T.Vector2(Math.max(1e-4,r),y));const len=cut?Math.PI:Math.PI*2,st=cut?Math.PI/2:0;const m=new T.Mesh(new T.LatheGeometry(P,48,st,len),mat);m.userData.part='act';A.add(m);if(cut){const sh=new T.ShapeGeometry(new T.Shape(P));for(const ph of [st,st+len]){const c=new T.Mesh(sh,cm);c.rotation.y=ph-Math.PI/2;c.userData.part='act';c.userData.noEdge=1;A.add(c)}}};
 const dk=DARK();half([[1.7,34],[8.2,34],[8.2,36.2],[7,36.2],[7,48],[7.8,48],[7.8,50.4],[1.2,50.4],[1.2,48.8],[6,48.8],[6,37.4],[1.7,37.4]],pm);
 half([[0,38.4],[5.9,38.4],[5.9,40.4],[0,40.4]],dk);
 const rod=new T.Mesh(new T.CylinderGeometry(1.1,1.1,5,16),PAINT(0xd9a520));rod.position.y=52.4;rod.userData.part='act';A.add(rod);
 for(const [x,z] of [[5.6,-5.6],[-5.6,-5.6],[5.6,5.6],[-5.6,5.6]]){if(cut&&z>0)continue;const t=new T.Mesh(new T.CylinderGeometry(.45,.45,16,8),STEEL());t.position.set(x,42.2,z);A.add(t)}
 for(const y of [37.6,46.6]){const f=new T.Mesh(new T.CylinderGeometry(.9,.9,3.2,14),STEEL());f.rotation.z=Math.PI/2;f.position.set(8.4,y,-3);A.add(f);const n=new T.Mesh(new T.CylinderGeometry(1.2,1.2,1.2,6),dk);n.rotation.z=Math.PI/2;n.position.set(10.3,y,-3);A.add(n)}
 edges(A);g.add(A);g.userData.iwcf='hcr';return g}
/* ===== Pisos del jack-up (rejilla, barandales, escaleras, columnas y moon pool), igual que en el armador ===== */
const DTX0=(()=>{const cv=document.createElement('canvas');cv.width=cv.height=64;const x=cv.getContext('2d');x.fillStyle='#4d5a6a';x.fillRect(0,0,64,64);x.strokeStyle='#2b3440';x.lineWidth=3;for(let i=0;i<=64;i+=8){x.beginPath();x.moveTo(i,0);x.lineTo(i,64);x.stroke()}x.lineWidth=1.5;for(let i=0;i<=64;i+=16){x.beginPath();x.moveTo(0,i);x.lineTo(64,i);x.stroke()}const t=new T.CanvasTexture(cv);t.wrapS=t.wrapT=T.RepeatWrapping;return t})();

function stair(g,x,z,dx,dz,yT,yB,Y){const h=yT-yB,run=h*.9,n=Math.max(4,Math.round(h/.25)),w=1.1,px=-dz,pz=dx;
 for(const s of [-1,1]){const A=new T.Vector3(x+px*s*w/2,yT,z+pz*s*w/2),B=A.clone().add(new T.Vector3(dx*run,-h,dz*run));for(const [o,t] of [[0,.14],[1.0,.06]]){const a2=A.clone().setY(A.y+o),b2=B.clone().setY(B.y+o),m=new T.Mesh(new T.BoxGeometry(t,a2.distanceTo(b2),t),Y);m.position.copy(a2).add(b2).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b2.clone().sub(a2).normalize());g.add(m)}}
 for(let q=1;q<n;q++){const u=q/n,st=new T.Mesh(new T.BoxGeometry(Math.abs(dx)?.28:w,.05,Math.abs(dz)?.28:w),M(0x4d5a6a,{metalness:.5}));st.position.set(x+dx*run*u,yT-h*u,z+dz*run*u);g.add(st)}}
function rigDecks(DECKS,o={}){const C=o.C||2.4,STAIRS=o.stairs||[],deckGrp=new T.Group(),DMATS=[],DTX=DTX0;const inDeck=(d,i,j)=>i>=d.ext[0]&&i<=d.ext[1]&&j>=d.ext[2]&&j<=d.ext[3]&&!(d.mp&&i>=d.mp[0]&&i<=d.mp[1]&&j>=d.mp[2]&&j<=d.mp[3])&&!(d.holes&&d.holes.has(i+','+j));const Y=M(0xd9a520,{metalness:.35,roughness:.5});
 for(const d of DECKS){const [i0,i1,j0,j1]=d.ext,y=d.k*C-.11;d.holes=d.holes||new Set();const mt=new T.MeshStandardMaterial({map:DTX,metalness:.4,roughness:.7,transparent:true,opacity:d.op,depthWrite:d.op>.8});DMATS.push([mt,d.op]);
  const mk=(a0,a1,jj)=>{const w=(a1-a0+1)*C,geo=new T.BoxGeometry(w,.2,C),uv=geo.attributes.uv;for(let n=0;n<uv.count;n++)uv.setXY(n,uv.getX(n)*w/1.2,uv.getY(n)*2);const m=new T.Mesh(geo,mt);m.position.set((a0+a1)/2*C,y,jj*C);m.userData.noEdge=1;deckGrp.add(m)};
  for(let j=j0;j<=j1;j++){let st=null;for(let i=i0;i<=i1+1;i++){const on=i<=i1&&inDeck(d,i,j);if(on&&st===null)st=i;if(!on&&st!==null){mk(st,i-1,j);st=null}}}
  const curb=(x,z,ax)=>{const e=new T.Mesh(new T.BoxGeometry(ax?C:.12,.3,ax?.12:C),Y);e.position.set(x,d.k*C+.05,z);deckGrp.add(e)};
  for(const h of d.holes){const [hi,hj]=h.split(',').map(Number);if(hi<i0||hi>i1||hj<j0||hj>j1)continue;for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]])if(inDeck(d,hi+di,hj+dj)||(hi+di<i0||hi+di>i1||hj+dj<j0||hj+dj>j1)&&false)curb((hi+di/2)*C,(hj+dj/2)*C,!!dj)}
  if(d.mp&&d.mp[1]>d.mp[0]){const [a0,a1,b0,b1]=d.mp,u0=(a0-.5)*C,u1=(a1+.5)*C,v0=(b0-.5)*C,v1=(b1+.5)*C;for(const [a,b,c2,dd] of [[u0,v0,u1,v0],[u0,v1,u1,v1],[u0,v0,u0,v1],[u1,v0,u1,v1]]){const L=Math.hypot(c2-a,dd-b),e=new T.Mesh(new T.BoxGeometry(c2!==a?L:.12,.5,dd!==b?L:.12),Y);e.position.set((a+c2)/2,d.k*C+.14,(b+dd)/2);deckGrp.add(e)}d.mtp=new T.Vector3(u1-.3,d.k*C+.3,v1-.2)}
  const x0=(i0-.5)*C,x1=(i1+.5)*C,z0=(j0-.5)*C,z1=(j1+.5)*C,st=STAIRS.filter(s=>DECKS[s.from]===d);
  /* barandal perimetral, con paso libre donde baja una escalera */
  const gap=(x,z)=>st.some(s=>Math.hypot(x-s.x*C,z-s.z*C)<C*.7);
  for(let i=i0;i<=i1;i++)for(const [z,zz] of [[z0,j0],[z1,j1]]){const x=i*C;if(gap(x,z)||!inDeck(d,i,zz))continue;for(const hh of [.55,1.1]){const r=new T.Mesh(new T.BoxGeometry(C,.06,.06),Y);r.position.set(x,d.k*C+hh,z);deckGrp.add(r)}const p=new T.Mesh(new T.BoxGeometry(.08,1.1,.08),Y);p.position.set(x-C/2,d.k*C+.55,z);deckGrp.add(p)}
  for(let j=j0;j<=j1;j++)for(const [x,ii] of [[x0,i0],[x1,i1]]){const z=j*C;if(gap(x,z)||!inDeck(d,ii,j))continue;for(const hh of [.55,1.1]){const r=new T.Mesh(new T.BoxGeometry(.06,.06,C),Y);r.position.set(x,d.k*C+hh,z);deckGrp.add(r)}const p=new T.Mesh(new T.BoxGeometry(.08,1.1,.08),Y);p.position.set(x,d.k*C+.55,z-C/2);deckGrp.add(p)}
  for(const s of st)if(DECKS[s.to].k<d.k)stair(deckGrp,s.x*C,s.z*C,s.dir[0],s.dir[1],d.k*C,DECKS[s.to].k*C,Y);
  for(const [a,b] of (d.cols?d.cols.map(([u,v])=>[u*C,v*C]):[[x0,z0],[x1,z0],[x0,z1],[x1,z1]])){const yb=(d.on!=null?DECKS[d.on].k:0)*C,h=d.k*C-yb;if(h<=0)continue;const col=new T.Mesh(new T.BoxGeometry(.5,h,.5),M(0x7d8794,{metalness:.5}));col.position.set(a,yb+h/2,b);deckGrp.add(col)}
  d.tp=new T.Vector3(x0+.4,d.k*C+.25,z1-.2)}
 edges(deckGrp);deckGrp.userData.mats=DMATS;return deckGrp}
const lib={M,glass,add,V3,pipe,flange,pc,gauge,STEEL,DARK,PAINT,RUBBER,HATCH,edges,rev,cutBox,setupView,cad:(root=sc)=>edges(root),lathe,boltRing,choke,chokeCXP,block,gateV,triplex,rcdModel,panel,mgsV,psv,coriolisV,stackModel,insModel,rigEnv,seaSky,mgsModel,iwcf,iwcfReady,iwcfHCR,rigDecks};
try{lib.chokeInline=chokeInline}catch(e){}
return lib}
root.MPD3D=MPD3D;if(typeof module!=='undefined')module.exports=MPD3D})(typeof window!=='undefined'?window:globalThis);
