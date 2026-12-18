{
gsap.registerPlugin(ScrollTrigger);
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const ARR='<svg><use href="#arr"/></svg>';

/* ---------- assets (strict order 01–10) ---------- */
const FILES=[
 ['01','assets/01_tower_exterior.jpg',351195],['02','assets/02_entrance_door.jpg',324332],
 ['03','assets/03_living_hall_360.jpg',574488],['04','assets/04_kitchen_360.jpg',483084],
 ['05','assets/05_kitchen_island_360.jpg',458170],['06','assets/06_sky_balcony_360.jpg',710261],
 ['07','assets/07_master_bedroom_360.jpg',566528],['08','assets/08_guest_bedroom_360.jpg',553204],
 ['09','assets/09_master_bathroom_360.jpg',488859],['10','assets/10_powder_room_360.jpg',606071]];
const SRC={}, IMG={};
async function loadOne([id,src,size],onBytes){
  try{const r=await fetch(src);if(!r.ok||!r.body)throw 0;
    const rd=r.body.getReader(),parts=[];let got=0;
    for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;onBytes(id,Math.min(got,size))}
    SRC[id]=URL.createObjectURL(new Blob(parts,{type:'image/jpeg'}));
  }catch(e){SRC[id]=src}
  onBytes(id,size);
  const im=new Image();im.decoding='async';im.src=SRC[id];
  await im.decode().catch(()=>new Promise(r=>{im.onload=im.onerror=r}));IMG[id]=im;
}
function preloadHero(){
  const [id,src,size]=FILES[0],shown={v:0},pct=$('#pct'),bar=$('#bar');
  const draw=()=>{pct.textContent=Math.round(shown.v);bar.style.transform=`scaleX(${shown.v/100})`};
  const onBytes=(_,b)=>{gsap.to(shown,{v:b/size*100,duration:.35,overwrite:true,onUpdate:draw})};
  return loadOne([id,src,size],onBytes).then(()=>new Promise(r=>gsap.to(shown,{v:100,duration:.25,overwrite:true,onUpdate:draw,onComplete:r})));
}
let tourAssetsReady=null;
function preloadTourAssets(){
  if(!tourAssetsReady){
    tourAssetsReady=Promise.all(FILES.slice(1).map(f=>loadOne(f,()=>{}))).then(()=>{buildTextures()});
  }
  return tourAssetsReady;
}

/* ---------- Lenis + ScrollTrigger ---------- */
const lenis=new Lenis({lerp:.085,wheelMultiplier:.9});
lenis.on('scroll',ScrollTrigger.update);
gsap.ticker.add(t=>lenis.raf(t*1000));gsap.ticker.lagSmoothing(0);
lenis.stop();
$$('a[href="#top"]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();lenis.scrollTo(0)}));

/* ---------- cover-fit helper ---------- */
function cover(el,box,iw,ih,fx){
  const W=box.clientWidth,H=box.clientHeight,s=Math.max(W/iw,H/ih),w=iw*s,h=ih*s;
  const left=Math.min(0,Math.max(W-w,W/2-fx*w));
  Object.assign(el.style,{width:w+'px',height:h+'px',left:left+'px',top:(H-h)/2+'px'});
}
const stage=$('#stage'),frame=$('#frame'),lframe=$('#lframe');
const fitAll=()=>{cover(frame,stage,2688,1512,stage.clientWidth/stage.clientHeight<1.1?0.68:0.5);cover(lframe,$('#lobby'),2688,1512,0.5)};
addEventListener('resize',fitAll);

/* ---------- level overlay (22 residential floors visible on the full tower) ---------- */
const svg=$('#floors'),tip=$('#tip'),prompt=$('#prompt');
const VISIBLE=22;
const interp=(a,b,t,c=0)=>{const tc=t+c*t*(1-t);return +(a+(b-a)*tc).toFixed(1)};
const bounds=[];
for(let i=0;i<=VISIBLE;i++){
  if(i===0)bounds.push([1526,1352,2012,1378,2118,1392]);
  else if(i===1)bounds.push([1526,1303,2012,1318,2118,1335]);
  else if(i===VISIBLE)bounds.push([1640,244,2012,102,2118,175]);
  else{
    const t=(i-2)/19;
    bounds.push([interp(1526,1542,t),interp(1250,344,t,.014),2012,interp(1254,163,t,.014),2118,interp(1274,232,t,.014)]);
  }
}
let polys='';
for(let n=1;n<=VISIBLE;n++){
  const [xl0,yl0,xc0,yc0,xr0,yr0]=bounds[n-1],[xl1,yl1,xc1,yc1,xr1,yr1]=bounds[n];
  const pts=n===VISIBLE
    ?`${xl0},${yl0} ${xc0},${yc0} ${xr0},${yr0} ${xr1},${yr1} ${xc1},${yc1} ${xl1},${yl1} 1640,274 ${xl0},316`
    :`${xl0},${yl0} ${xc0},${yc0} ${xr0},${yr0} ${xr1},${yr1} ${xc1},${yc1} ${xl1},${yl1}`;
  const label=n===VISIBLE?'Penthouse 22':`Level ${n}`;
  polys+=`<polygon class="fl" data-f="${n}" points="${pts}" tabindex="0" role="button" aria-label="${label}, 3,150 square feet"/>`;
}
svg.innerHTML=polys;
let sel=null,level=22;
const lvlName=n=>+n===VISIBLE?`Penthouse ${n}`:`Level ${n}`;
const tipHTML=n=>`<b>${lvlName(n)}</b><span>3,150 Sq. Ft. Sky Pavilion • West Sunset Aspect</span>`;
svg.addEventListener('pointermove',e=>{const p=e.target.closest('.fl');
  $$('.fl.on').forEach(el=>el!==p&&el.classList.remove('on'));
  if(p&&e.pointerType==='mouse'){p.classList.add('on');tip.innerHTML=tipHTML(p.dataset.f);gsap.to(tip,{opacity:1,x:e.clientX,y:e.clientY,duration:.25,overwrite:'auto'})}
  else gsap.to(tip,{opacity:0,duration:.2})});
svg.addEventListener('pointerleave',()=>{$$('.fl.on').forEach(el=>el.classList.remove('on'));gsap.to(tip,{opacity:0,duration:.2})});
function select(n){
  if(sel===n){enterLobby(n);return}
  sel=n;
  $$('.fl.sel').forEach(el=>el.classList.remove('sel'));
  svg.querySelector(`[data-f="${n}"]`)?.classList.add('sel');
  $$('.chip[data-l]').forEach(c=>c.classList.toggle('on',+c.dataset.l===n));
  $('#pTxt').textContent=`Step Inside ${lvlName(n)}`;
  gsap.fromTo(prompt,{autoAlpha:0,y:24,scale:.94},{autoAlpha:1,y:0,scale:1,duration:.7,ease:'expo.out',overwrite:true});
}
svg.addEventListener('click',e=>{const p=e.target.closest('.fl');if(p)select(+p.dataset.f)});
svg.addEventListener('keydown',e=>{const p=e.target.closest('.fl');if(p&&(e.key==='Enter'||e.key===' ')){e.preventDefault();select(+p.dataset.f)}});
prompt.addEventListener('click',()=>sel&&enterLobby(sel));
$$('.chip[data-l]').forEach(c=>c.addEventListener('click',()=>select(+c.dataset.l)));

/* ---------- scroll storytelling ---------- */
function setupScroll(){
  if($('#prog'))gsap.to('#prog',{scaleX:1,ease:'none',scrollTrigger:{trigger:document.documentElement,start:'top top',end:'bottom bottom',scrub:true}});
  gsap.to('#par',{scale:1.09,yPercent:2.5,xPercent:-1.2,ease:'none',scrollTrigger:{trigger:'#hero',start:'top top',end:'bottom bottom',scrub:true}});
  gsap.to('#c0>div',{autoAlpha:0,y:-60,ease:'none',scrollTrigger:{trigger:'#c0',start:'center 40%',end:'bottom 15%',scrub:true}});
  ['#c1','#c2','#c3'].forEach(id=>{
    gsap.from($(id).querySelectorAll('.num,h2,p,.facts div,.mats li,.chip'),{y:34,autoAlpha:0,stagger:.07,duration:1,ease:'expo.out',scrollTrigger:{trigger:id,start:'top 62%',toggleActions:'play none none reverse'}});
  });
  $$('.rv').forEach(el=>gsap.from(el,{y:44,autoAlpha:0,duration:1.1,ease:'expo.out',scrollTrigger:{trigger:el,start:'top 86%'}}));
  gsap.from('.rc',{y:50,autoAlpha:0,stagger:.08,duration:1.1,ease:'expo.out',scrollTrigger:{trigger:'#roomCards',start:'top 85%'}});
}

/* ---------- rooms ---------- */
const ROOMS={
 living:{name:'Main Living Hall',short:'Living Hall',tex:'03',startU:.42,uUp:.52,plan:[42,10,90,85],
   text:'Curved bouclé sofas face a travertine wall, with the sunset framed by glass on two sides.',
   narration:'Welcome to the Main Living Hall. Curved bouclé sofas face a Roman travertine wall, with sunset views framed by glass on two sides.',
   pins:[{u:.924,v:.55,label:'Kitchen & Dining',to:'kitchen'},
         {u:.078,v:.56,label:'Sky Balcony',to:'balcony'},
         {u:.612,v:.53,label:'Master Suite',to:'master'},
         {u:.762,v:.6,label:'Guest Suite & Restroom',to:'guest'}]},
 kitchen:{name:'Open-Concept Kitchen',short:'Kitchen',tex:'04',startU:.5,uUp:.205,plan:[134,10,62,58],
   text:'Smoked walnut cabinetry wraps a curved quartzite island lit by a single bronze pendant.',
   narration:'Here is the Open-Concept Kitchen. Smoked walnut cabinetry wraps a curved Taj Mahal quartzite island lit by a brushed bronze pendant.',
   pins:[{u:.5,v:.64,label:'Island & Espresso Bar',to:'island'},
         {u:.955,v:.6,label:'Return to Living Hall',to:'living',back:1}]},
 island:{name:'Quartzite Island & Espresso Bar',short:'Island',tex:'05',startU:.5,uUp:.2,plan:[134,70,62,25],
   text:'Taj Mahal quartzite with a flush induction hob, and a lit espresso niche beside it.',
   narration:'At the Quartzite Island and Espresso Bar, enjoy a flush induction hob, seamless stone waterfall edges, and a backlit espresso niche.',
   pins:[{u:.64,v:.58,label:'Back to Kitchen',to:'kitchen',back:1},
         {u:.955,v:.6,label:'Return to Living Hall',to:'living',back:1}]},
 balcony:{name:'Cantilevered Sky Balcony',short:'Balcony',tex:'06',startU:.19,uUp:.37,plan:[6,10,34,150],
   text:'A curved glass rail and travertine deck, open to the river and the setting sun.',
   narration:'Step onto the Cantilevered Sky Balcony, featuring a travertine deck, planted sky greenery, and a curved glass balustrade open to the setting sun.',
   pins:[{u:.62,v:.56,label:'Return to Living Hall',to:'living',back:1}]},
 master:{name:'Master Bedroom Suite',short:'Master Suite',tex:'07',startU:.5,uUp:.06,plan:[42,112,58,48],
   text:'A walnut-and-travertine headboard wall, with a corner of floor-to-ceiling glass.',
   narration:'Welcome to the Master Bedroom Suite, anchored by a smoked walnut and travertine headboard wall with panoramic corner glass.',
   pins:[{u:.75,v:.52,label:'En-Suite Spa Bath',to:'mbath'},
         {u:.06,v:.58,label:'Return to Living Hall',to:'living',back:1}]},
 mbath:{name:'En-Suite Spa Bathroom',short:'Spa Bath',tex:'09',startU:.45,uUp:.235,plan:[102,112,30,48],
   text:'A freestanding tub at the window, twin travertine vanities and a fluted-glass rain shower.',
   narration:'Inside the En-Suite Spa Bathroom, a freestanding soaking tub sits by the window alongside twin travertine vanities and a fluted-glass rain shower.',
   pins:[{u:.967,v:.55,label:'Back to Master Suite',to:'master',back:1}]},
 guest:{name:'Guest Bedroom Suite',short:'Guest Suite',tex:'08',startU:.45,uUp:.905,plan:[134,112,42,48],
   text:'A quiet second suite with a lit glass wardrobe and a writing desk at the window.',
   narration:'This is the Guest Bedroom Suite, a tranquil second suite with an illuminated glass wardrobe and a writing desk beside the window.',
   pins:[{u:.975,v:.56,label:'Guest Powder Room',to:'powder'},
         {u:.903,v:.5,label:'Return to Living Hall',to:'living',back:1}]},
 powder:{name:'Guest Powder Room',short:'Powder Room',tex:'10',startU:.5,uUp:.29,plan:[178,112,18,48],
   text:'Fluted walnut, a carved travertine basin and a frosted window glowing with dusk light.',
   narration:'Finally, the Guest Powder Room pairs fluted smoked walnut walls with a carved travertine basin and a frosted window glowing with dusk light.',
   pins:[{u:.04,v:.6,label:'Back to Guest Suite',to:'guest',back:1}]}
};
const ORDER=['living','kitchen','island','balcony','master','mbath','guest','powder'];

/* room cards */
$$('.rc').forEach(c=>c.addEventListener('click',()=>enterDirect(22,c.dataset.room)));

/* ---------- Three.js: one context, one sphere ---------- */
const glWrap=$('#gl');
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));glWrap.appendChild(renderer.domElement);
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(75,1,.1,1100);
const geo=new THREE.SphereGeometry(500,128,80);geo.scale(-1,1,1);
const mat=new THREE.ShaderMaterial({
  uniforms:{tA:{value:null},tB:{value:null},mixv:{value:0},offA:{value:0},offB:{value:0},warm:{value:0}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:'uniform sampler2D tA,tB;uniform float mixv,offA,offB,warm;varying vec2 vUv;void main(){vec4 a=texture2D(tA,vec2(vUv.x+offA,vUv.y));vec4 b=texture2D(tB,vec2(vUv.x+offB,vUv.y));vec4 c=mix(a,b,smoothstep(0.,1.,mixv));c.rgb=mix(c.rgb,c.rgb*vec3(1.12,1.02,.86)+vec3(.10,.06,.0),warm);gl_FragColor=c;}'
});
scene.add(new THREE.Mesh(geo,mat));
const TEX={};
function buildTextures(){
  const an=renderer.capabilities.getMaxAnisotropy();
  ORDER.forEach(k=>{const id=ROOMS[k].tex,t=new THREE.Texture(IMG[id]);t.wrapS=THREE.RepeatWrapping;t.anisotropy=an;t.needsUpdate=true;TEX[id]=t;renderer.initTexture(t)});
  mat.uniforms.tA.value=mat.uniforms.tB.value=TEX['03'];
}
const resize=()=>{renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};
addEventListener('resize',resize);resize();

const S={u:.42,lat:0,fov:75,vu:0,vl:0};
const base=()=>cam.aspect<1?92:75;
const dir=(u,v,r=1)=>{const th=v*Math.PI,ph=u*Math.PI*2;return new THREE.Vector3(Math.cos(ph)*Math.sin(th)*r,Math.cos(th)*r,Math.sin(ph)*Math.sin(th)*r)};
const shortest=(from,to)=>from+(((to-from)%1)+1.5)%1-.5;
let mode='tower',cur='living',busy=false,dragging=false;
const pinsEl=$('#pins');let pinEls=[];
const v3=new THREE.Vector3(),fwd=new THREE.Vector3();
function render(){
  if(mode!=='tour')return;
  if(!dragging&&(Math.abs(S.vu)>1e-6||Math.abs(S.vl)>1e-6)){S.u+=S.vu;S.lat+=S.vl;S.vu*=.92;S.vl*=.92}
  S.lat=Math.max(-1.35,Math.min(1.35,S.lat));
  cam.fov=S.fov;cam.updateProjectionMatrix();cam.lookAt(dir(S.u,.5-S.lat/Math.PI));
  renderer.render(scene,cam);cam.getWorldDirection(fwd);
  placePins();updateCone();
}
gsap.ticker.add(render);

/* hotspot projection: on-screen pills + edge-pinned arrows, never overlapping */
function placePins(){
  const W=innerWidth,H=innerHeight,off=mat.uniforms.offA.value,top=W<780?70:84,bot=W<900?150:96,items=[];
  pinEls.forEach(o=>{
    const {el,p}=o;if(!o.w)o.w=el.offsetWidth+40;
    v3.copy(dir(p.u-off,p.v,100));
    const front=v3.dot(fwd)>0,c=v3.clone().applyMatrix4(cam.matrixWorldInverse);
    v3.project(cam);
    let x=(v3.x*.5+.5)*W,y=(-v3.y*.5+.5)*H;
    if(front&&x>16&&x<W-16&&y>top&&y<H-bot){
      const flip=x>W-o.w;el.classList.remove('edge');el.classList.toggle('rt',flip);
      items.push({el,x,y,w:o.w,flip,edge:false});return;
    }
    let dx=c.x,dy=-c.y;if(!front&&Math.abs(dx)<1e-3)dx=1e-3;
    const len=Math.hypot(dx,dy)||1;dx/=len;dy/=len;
    const cx=W/2,cy=(top+H-bot)/2,hw=W/2-o.w/2-36,hh=(H-bot-top)/2-26;
    const t=Math.min(Math.abs(dx)>1e-4?hw/Math.abs(dx):1e9,Math.abs(dy)>1e-4?hh/Math.abs(dy):1e9);
    el.classList.add('edge');el.classList.toggle('rt',dx>0);
    el.style.setProperty('--a',Math.atan2(dy,dx)*180/Math.PI+'deg');
    items.push({el,x:cx+dx*t,y:cy+dy*t,w:o.w,edge:true});
  });
  // resolve overlaps: boxes that share horizontal space are pushed apart vertically
  const box=i=>i.edge?[i.x-i.w/2,i.x+i.w/2]:i.flip?[i.x-i.w+15,i.x+15]:[i.x-15,i.x-15+i.w];
  items.sort((a,b)=>a.y-b.y);
  for(let k=0;k<3;k++)for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){
    const a=items[i],b=items[j],[a1,a2]=box(a),[b1,b2]=box(b);
    if(a1<b2&&b1<a2&&Math.abs(b.y-a.y)<50){const m=(50-Math.abs(b.y-a.y))/2;a.y-=m;b.y+=m}
  }
  items.forEach(i=>i.el.style.transform=i.edge?`translate3d(${i.x}px,${i.y}px,0) translate(-50%,-50%)`
    :i.flip?`translate3d(${i.x}px,${i.y}px,0) translate(calc(-100% + 15px),-50%)`:`translate3d(${i.x}px,${i.y}px,0) translate(-15px,-50%)`);
}
function setPins(room){
  pinsEl.innerHTML='';
  pinEls=ROOMS[room].pins.map(p=>{const el=document.createElement('button');el.type='button';el.className='pin'+(p.back?' back':'');
    el.innerHTML=`<span class="ar glass">${ARR}</span><span class="d"></span><span class="lb glass"><span></span>${ARR}</span>`;
    el.querySelector('.lb span').textContent=(p.back?'← ':'')+p.label+(p.back?'':' →');
    el.querySelector('.lb span').textContent=p.label;
    el.setAttribute('aria-label',p.label);
    el.addEventListener('click',e=>{e.stopPropagation();stopAuto();goRoom(p.to,p)});
    pinsEl.appendChild(el);return{el,p,w:0}});
  requestAnimationFrame(()=>pinEls.forEach(o=>o.w=o.el.offsetWidth+40));
  gsap.fromTo(pinEls.map(o=>o.el),{opacity:0},{opacity:1,stagger:.1,duration:.7,delay:.15});
}
/* back pins show the arrow before the label */
const fixBack=()=>$$('.pin.back .lb').forEach(lb=>lb.prepend(lb.querySelector('svg')));

/* drag / inertia / zoom */
let last=null,pinch=null,hasDragged=false;const ptrs=new Map();
function dragged(){if(hasDragged)return;hasDragged=true;pinsEl.classList.remove('nudge');gsap.to('#dragHint',{autoAlpha:0,y:10,duration:.5})}
function resetHint(){hasDragged=false;pinsEl.classList.add('nudge');gsap.fromTo('#dragHint',{autoAlpha:0,y:14},{autoAlpha:1,y:0,duration:.9,delay:.6,ease:'expo.out'})}
glWrap.addEventListener('pointerdown',e=>{stopAuto();dragged();glWrap.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,e);dragging=true;last={x:e.clientX,y:e.clientY};S.vu=S.vl=0});
glWrap.addEventListener('pointermove',e=>{
  if(!ptrs.has(e.pointerId))return;ptrs.set(e.pointerId,e);
  if(ptrs.size===2){const [a,b]=[...ptrs.values()],d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);if(pinch)S.fov=Math.max(35,Math.min(105,S.fov*pinch/d));pinch=d;return}
  if(!last||busy)return;
  const k=(S.fov*cam.aspect)/360/innerWidth,kv=(S.fov*Math.PI/180)/innerHeight;
  const du=-(e.clientX-last.x)*k,dl=(e.clientY-last.y)*kv;
  S.u+=du;S.lat+=dl;S.vu=du;S.vl=dl;last={x:e.clientX,y:e.clientY};
});
const up=e=>{ptrs.delete(e.pointerId);if(ptrs.size<2)pinch=null;if(!ptrs.size){dragging=false;last=null}};
glWrap.addEventListener('pointerup',up);glWrap.addEventListener('pointercancel',up);
$('#tour').addEventListener('wheel',e=>{e.preventDefault();if(busy)return;gsap.to(S,{fov:Math.max(35,Math.min(105,S.fov+e.deltaY*.04)),duration:.6,ease:'power2.out',overwrite:'auto'})},{passive:false});

/* ---------- mini floorplan with live FOV cone ---------- */
const plan=$('#plan');
plan.innerHTML=`<rect x="1" y="1" width="238" height="170" rx="6" fill="none" stroke="rgba(223,211,195,.25)"/>
<rect x="42" y="97" width="154" height="13" fill="rgba(250,247,242,.03)"/>
<rect x="198" y="97" width="36" height="38" rx="2" fill="rgba(250,247,242,.03)" stroke="rgba(223,211,195,.2)"/><text class="rl" x="216" y="119">Lift</text>`+
ORDER.map(k=>{const [x,y,w,h]=ROOMS[k].plan;return `<rect class="rm" data-r="${k}" x="${x}" y="${y}" width="${w}" height="${h}" rx="3"><title>${ROOMS[k].name}</title></rect><text class="rl" x="${x+w/2}" y="${y+h/2+3}">${k==='mbath'?'Bath':k==='powder'?'WC':ROOMS[k].short.replace(' Suite','')}</text>`}).join('')+
`<g id="cone"><path id="conePath" fill="url(#cg)"/><circle r="3.4" fill="#FAF7F2" stroke="#D4A359" stroke-width="1.5"/></g>
<defs><radialGradient id="cg" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="scale(34)"><stop offset="0" stop-color="#D4A359" stop-opacity=".85"/><stop offset="1" stop-color="#D4A359" stop-opacity="0"/></radialGradient></defs>`;
plan.addEventListener('click',e=>{const r=e.target.closest('.rm');if(r){stopAuto();goRoom(r.dataset.r)}});
let lastHf=0;
function updateCone(){
  const R=ROOMS[cur],[x,y,w,h]=R.plan,off=mat.uniforms.offA.value;
  const heading=((S.u+off)-R.uUp)*360;
  const hf=2*Math.atan(Math.tan(S.fov*Math.PI/360)*cam.aspect)*180/Math.PI;
  if(Math.abs(hf-lastHf)>.5){lastHf=hf;const a=Math.min(hf,150)/2*Math.PI/180,r=34;
    $('#conePath').setAttribute('d',`M0 0 L${(Math.sin(-a)*r).toFixed(2)} ${(-Math.cos(a)*r).toFixed(2)} A${r} ${r} 0 0 1 ${(Math.sin(a)*r).toFixed(2)} ${(-Math.cos(a)*r).toFixed(2)}Z`)}
  $('#cone').setAttribute('transform',`translate(${x+w/2} ${y+h/2}) rotate(${heading})`);
}
function markPlan(){$$('.rm').forEach(r=>r.classList.toggle('on',r.dataset.r===cur));$('#mapLvl').textContent=lvlName(level)}

/* ---------- dock ---------- */
const dock=$('#dock'),pillsEl=$('#pills');
pillsEl.innerHTML=ORDER.map(k=>`<button class="pill" type="button" data-r="${k}">${ROOMS[k].short}</button>`).join('');
pillsEl.addEventListener('click',e=>{const b=e.target.closest('.pill');if(!b)return;stopAuto();goRoom(b.dataset.r)});
$('#exit').addEventListener('click',exitTower);
function crumb(last){$('#crumb').innerHTML=`<span>Tower</span><i>›</i><span>${lvlName(level)}</span><i>›</i><b>${last}</b>`;gsap.fromTo('#crumb b',{autoAlpha:0,x:-8},{autoAlpha:1,x:0,duration:.6})}
function hud(){
  crumb(ROOMS[cur].short);
  $$('.pill').forEach(b=>{b.classList.toggle('on',b.dataset.r===cur);if(b.dataset.r===cur)b.scrollIntoView({inline:'center',block:'nearest',behavior:'smooth'})});
  $('#rtSub').textContent=`${lvlName(level)} · Sky Pavilion`;$('#rtName').textContent=ROOMS[cur].name;
  gsap.fromTo('#rt>*',{y:22,autoAlpha:0},{y:0,autoAlpha:1,stagger:.08,duration:.9,ease:'expo.out'});
  markPlan();
}
function arrive(room){cur=room;setPins(room);fixBack();hud();busy=false}

/* ---------- room transitions (single sphere, texture crossfade) ---------- */
function goRoom(to,pin){
  if(busy||to===cur||mode!=='tour')return Promise.resolve();
  busy=true;pinsEl.classList.add('off');S.vu=S.vl=0;
  const u=mat.uniforms,R=ROOMS[to];
  const tl=gsap.timeline({onComplete:()=>{pinsEl.classList.remove('off');arrive(to)}});
  if(pin){ // look toward the doorway first, then push through it
    tl.to(S,{u:shortest(S.u,pin.u-u.offA.value),lat:(.5-pin.v)*Math.PI*.6,duration:.9,ease:'power2.inOut'});
  }
  tl.add(()=>{u.tB.value=TEX[R.tex];u.offB.value=R.startU-S.u;u.mixv.value=0})
    .to(S,{fov:48,lat:0,duration:1.1,ease:'power2.in'})
    .to(u.warm,{value:.55,duration:.6,ease:'sine.in'},'<.3')
    .to(u.mixv,{value:1,duration:1,ease:'power1.inOut'},'<.15')
    .add(()=>{u.tA.value=u.tB.value;u.offA.value=u.offB.value;u.mixv.value=0;pinsEl.innerHTML='';pinEls=[];cur=to;markPlan()})
    .to(u.warm,{value:0,duration:.9,ease:'sine.out'})
    .to(S,{fov:base(),duration:1.1,ease:'power3.out'},'<');
  return tl;
}

/* ---------- stage transitions ---------- */
function bloomAt(x,y){gsap.set('#bloom',{'--bx':x+'px','--by':y+'px','--r':'40px'});return Math.hypot(innerWidth,innerHeight)*2.6}
function showDock(lobbyMode){dock.classList.toggle('lobbyMode',lobbyMode);gsap.to(dock,{autoAlpha:1,duration:.6});gsap.fromTo(dock,{y:30},{y:0,duration:.9,ease:'expo.out'})}
function divePoint(n){
  const p=svg.querySelector(`[data-f="${n}"]`);
  if(!p)return [innerWidth*.68,innerHeight*.5];
  const r=p.getBoundingClientRect();
  return [r.left+r.width/2,r.top+r.height/2];
}
function enterLobby(n){
  if(mode!=='tower'||busy)return;busy=true;level=n;stopAuto();
  lenis.stop();gsap.to(tip,{autoAlpha:0,duration:.2});
  const [px,py]=divePoint(n),st=stage.getBoundingClientRect(),big=bloomAt(px,py);
  $('#lobbySub').textContent=`${lvlName(n)} · Sky Pavilion`;
  gsap.timeline()
    .to(prompt,{autoAlpha:0,y:20,duration:.3},0)
    .set('#dive',{transformOrigin:`${px-st.left}px ${py-st.top}px`},0)
    .to('#dive',{scale:3.2,duration:.9,ease:'power2.inOut'},0)
    .to('#bloom',{autoAlpha:1,'--r':big+'px',duration:.6,ease:'power2.in'},.32)
    .add(()=>{mode='lobby';gsap.set('#lobby',{autoAlpha:1});$('#lobby').setAttribute('aria-hidden','false');gsap.set('#push',{scale:1.12,transformOrigin:'50% 55%'});crumb('Private Lobby');showDock(true)},.95)
    .to('#bloom',{autoAlpha:0,duration:1.2,ease:'power2.out'},1)
    .to('#push',{scale:1,duration:2.4,ease:'expo.out'},1)
    .fromTo('#lobbyTitle>*',{y:20,autoAlpha:0},{y:0,autoAlpha:1,stagger:.1,duration:.9,ease:'expo.out'},1.3)
    .fromTo('#handle',{autoAlpha:0,scale:.8},{autoAlpha:1,scale:1,duration:.8,ease:'back.out(2)'},1.6)
    .add(()=>{gsap.set('#dive',{scale:1});busy=false},1.8);
}
async function openDoor(){
  if(mode!=='lobby'||busy)return;busy=true;
  await preloadTourAssets();
  const r=$('#handle .d').getBoundingClientRect(),hx=r.left+r.width/2,hy=r.top+r.height/2,big=bloomAt(hx,hy);
  const R=ROOMS.living,u=mat.uniforms;
  gsap.timeline()
    .to('#handle,#lobbyTitle',{autoAlpha:0,duration:.3},0)
    .set('#push',{transformOrigin:`${hx}px ${hy}px`},0)
    .to('#push',{scale:2.8,duration:1,ease:'power2.in'},0)
    .to('#bloom',{autoAlpha:1,'--r':big+'px',duration:.6,ease:'power2.in'},.45)
    .add(()=>startTour('living'),1.05)
    .to('#bloom',{autoAlpha:0,duration:1.3,ease:'power2.out'},1.1)
    .to(S,{fov:()=>base(),duration:1.7,ease:'expo.out'},1.1)
    .add(()=>{gsap.set('#lobby',{autoAlpha:0});gsap.set('#push',{scale:1})},1.2);
}
$('#handle').addEventListener('click',openDoor);
function startTour(room){
  const R=ROOMS[room],u=mat.uniforms;
  u.tA.value=TEX[R.tex];u.offA.value=0;u.mixv.value=0;u.warm.value=0;S.u=R.startU;S.lat=0;S.fov=104;S.vu=S.vl=0;
  mode='tour';gsap.set('#tour',{autoAlpha:1});$('#tour').setAttribute('aria-hidden','false');$('#lobby').setAttribute('aria-hidden','true');
  pinsEl.innerHTML='';pinEls=[];
  dock.classList.remove('lobbyMode');gsap.to(dock,{autoAlpha:1,duration:.5});
  gsap.fromTo('#map',{autoAlpha:0,x:20},{autoAlpha:1,x:0,duration:.9,delay:.6,ease:'expo.out'});
  cur=room;render();arrive(room);resetHint();busy=false;
}
async function enterDirect(n,room){
  if(mode!=='tower'||busy)return;busy=true;level=n;lenis.stop();
  await preloadTourAssets();
  const big=bloomAt(innerWidth/2,innerHeight/2);
  gsap.timeline()
    .to('#bloom',{autoAlpha:1,'--r':big+'px',duration:.7,ease:'power2.in'})
    .add(()=>startTour(room))
    .to('#bloom',{autoAlpha:0,duration:1.2,ease:'power2.out'})
    .to(S,{fov:()=>base(),duration:1.6,ease:'expo.out'},'<');
}
function exitTower(){
  if(mode==='tower'||busy)return;busy=true;stopAuto();
  gsap.timeline()
    .to('#veil',{autoAlpha:1,duration:.55})
    .add(()=>{mode='tower';gsap.set(['#tour','#lobby','#map',dock],{autoAlpha:0});$('#tour').setAttribute('aria-hidden','true');$('#lobby').setAttribute('aria-hidden','true');
      pinsEl.innerHTML='';pinEls=[];$$('.fl.sel,.chip.on').forEach(el=>el.classList.remove('sel','on'));sel=null})
    .fromTo('#dive',{scale:1.2},{scale:1,duration:1.4,ease:'expo.out'})
    .to('#veil',{autoAlpha:0,duration:.9},'<')
    .add(()=>{busy=false;lenis.start()},'-=.7');
}

/* ---------- guided auto-tour & audio guide ---------- */
const STEPS=['living','kitchen','island','balcony','master','mbath','guest','powder'];
let auto=false,runId=0,panTw=null,voiceOn=true,audioCtx=null,activeUtter=null,speechRes=null,speechTimer=null,spokenRoom=null,speechPromise=Promise.resolve();
const autoBtn=$('#auto'),voiceBtn=$('#voice'),card=$('#card');
const speechAPI=typeof window!=='undefined'&&'speechSynthesis' in window?window.speechSynthesis:null;
if(speechAPI)speechAPI.getVoices();
function unlockAudio(){
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)return;
  if(!audioCtx)audioCtx=new AC();
  if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});
}
function playChime(){
  if(!voiceOn)return;
  unlockAudio();
  if(!audioCtx)return;
  const now=audioCtx.currentTime;
  [329.63,493.88,659.25].forEach((freq,i)=>{
    const osc=audioCtx.createOscillator(),gain=audioCtx.createGain();
    osc.type='sine';osc.frequency.setValueAtTime(freq,now+i*.06);
    gain.gain.setValueAtTime(.0001,now+i*.06);
    gain.gain.exponentialRampToValueAtTime(.026,now+i*.06+.04);
    gain.gain.exponentialRampToValueAtTime(.0001,now+i*.06+1.1);
    osc.connect(gain);gain.connect(audioCtx.destination);
    osc.start(now+i*.06);osc.stop(now+i*.06+1.15);
  });
}
function pickVoice(){
  if(!speechAPI)return null;
  const vs=speechAPI.getVoices().filter(v=>/^en/i.test(v.lang));
  return vs.find(v=>/natural|google|samantha|daniel|serena|aria|jenny/i.test(v.name))||vs[0]||null;
}
function resolveSpeechWait(){
  clearTimeout(speechTimer);speechTimer=null;
  if(speechRes){const r=speechRes;speechRes=null;r()}
}
function stopSpeech(){
  resolveSpeechWait();
  activeUtter=null;spokenRoom=null;
  if(speechAPI)speechAPI.cancel();
}
function muteSpeech(){
  if(speechAPI&&speechAPI.speaking&&!speechAPI.paused)speechAPI.pause();
  resolveSpeechWait();
}
function resumeSpeech(){
  if(!speechAPI||!activeUtter||!speechAPI.paused||spokenRoom!==cur)return false;
  speechPromise=new Promise(resolve=>{
    speechRes=resolve;
    const finish=()=>{clearTimeout(speechTimer);speechTimer=null;activeUtter=null;if(speechRes===resolve){speechRes=null;resolve()}};
    activeUtter.onend=finish;activeUtter.onerror=finish;
    speechTimer=setTimeout(finish,12000);
    speechAPI.resume();
  });
  return true;
}
function speakRoom(k){
  stopSpeech();
  if(!voiceOn||!speechAPI){speechPromise=Promise.resolve();return speechPromise}
  spokenRoom=k;
  playChime();
  const txt=ROOMS[k].narration||ROOMS[k].text;
  speechPromise=new Promise(resolve=>{
    speechRes=resolve;
    const finish=()=>{clearTimeout(speechTimer);speechTimer=null;activeUtter=null;if(speechRes===resolve){speechRes=null;resolve()}};
    const u=new SpeechSynthesisUtterance(txt);
    const v=pickVoice();if(v)u.voice=v;
    u.lang='en-US';u.rate=.94;u.pitch=1;u.volume=1;
    u.onend=finish;u.onerror=finish;
    activeUtter=u;
    speechTimer=setTimeout(finish,Math.max(10000,txt.split(' ').length*650));
    speechAPI.speak(u);
  });
  return speechPromise;
}
function showCard(k,dur){$('#cardH').textContent=ROOMS[k].name;$('#cardP').textContent=ROOMS[k].text;
  gsap.fromTo(card,{autoAlpha:0,y:16},{autoAlpha:1,y:0,duration:.8,ease:'expo.out'});gsap.fromTo('#cardBar',{scaleX:0},{scaleX:1,duration:dur,ease:'none'})}
const hideCard=()=>gsap.to(card,{autoAlpha:0,y:10,duration:.4});
async function runAuto(){
  const id=++runId,alive=()=>auto&&id===runId&&mode==='tour';
  while(alive()){
    for(const k of [...STEPS.slice(STEPS.indexOf(cur)),...STEPS.slice(0,STEPS.indexOf(cur))].concat([])){
      if(!alive())return;
      hideCard();
      if(cur!==k){await goRoom(k);if(!alive())return}
      const words=(ROOMS[k].narration||ROOMS[k].text).split(' ').length;
      const dur=voiceOn&&speechAPI?Math.max(7,Math.ceil(words/2.2)):7;
      showCard(k,dur);
      speakRoom(k);
      panTw=gsap.to(S,{u:S.u+.32,lat:0,duration:dur,ease:'sine.inOut'});
      await panTw;
      while(voiceOn&&activeUtter&&alive())await speechPromise;
    }
  }
}
function stopAuto(){stopSpeech();if(!auto)return;auto=false;runId++;panTw&&panTw.kill();autoBtn.setAttribute('aria-pressed','false');hideCard()}
autoBtn.addEventListener('click',()=>{if(auto){stopAuto();return}if(busy)return;unlockAudio();auto=true;autoBtn.setAttribute('aria-pressed','true');dragged();
  gsap.fromTo(autoBtn,{scale:.94},{scale:1,duration:.5,ease:'back.out(3)'});runAuto()});
voiceBtn.addEventListener('click',()=>{
  voiceOn=!voiceOn;
  voiceBtn.setAttribute('aria-pressed',String(voiceOn));
  const lbl=voiceOn?'Mute voice narration':'Resume voice narration';
  voiceBtn.setAttribute('aria-label',lbl);voiceBtn.setAttribute('title',lbl);
  if(!voiceOn){muteSpeech();return}
  unlockAudio();
  if(auto&&mode==='tour'&&!busy){
    if(!resumeSpeech()&&spokenRoom!==cur)speakRoom(cur);
  }
});
addEventListener('pagehide',stopSpeech);

/* ---------- viewing form ---------- */
let viewOpen=false;
function openView(){viewOpen=true;if(mode==='tower')lenis.stop();const m=$('#mV');gsap.set(m,{autoAlpha:1});
  gsap.fromTo(m.querySelector('.bk'),{autoAlpha:0},{autoAlpha:1,duration:.4});
  gsap.fromTo(m.querySelector('.panel'),{y:40,autoAlpha:0},{y:0,autoAlpha:1,duration:.8,ease:'expo.out'});setTimeout(()=>$('#vName').focus(),300)}
function closeView(){viewOpen=false;gsap.to('#mV',{autoAlpha:0,duration:.4});if(mode==='tower')lenis.start()}
$('#ctaTop').addEventListener('click',openView);$('#ctaBottom').addEventListener('click',openView);
$('#mV').addEventListener('click',e=>{if(e.target.closest('[data-close]'))closeView()});
$('#vForm').addEventListener('submit',e=>{e.preventDefault();const d=$('#vDone');
  d.textContent=`Thank you, ${$('#vName').value.split(' ')[0]}. This demo page doesn't send requests yet — connect the form to your booking system to receive them.`;
  d.style.display='block';gsap.from(d,{y:10,autoAlpha:0,duration:.5})});

addEventListener('keydown',e=>{
  if(e.key==='Escape'){if(viewOpen)closeView();else if(mode!=='tower')exitTower()}
  if(mode==='tour'&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){stopAuto();dragged();gsap.to(S,{u:S.u+(e.key==='ArrowLeft'?-.06:.06),duration:.8,ease:'power2.out'})}
});

/* ---------- boot ---------- */
preloadHero().then(()=>{
  preloadTourAssets();
  $('#ldtxt').textContent='Welcome to SOLARIS';
  fitAll();setupScroll();
  gsap.timeline()
    .to('#loader .in',{autoAlpha:0,y:-20,duration:.5,ease:'power2.in'})
    .to('#loader',{yPercent:-100,duration:1.1,ease:'expo.inOut'})
    .from('#par',{scale:1.16,duration:2.2,ease:'expo.out'},'-=.7')
    .from('#site',{y:-40,autoAlpha:0,duration:1,ease:'expo.out'},'-=1.8')
    .from('#c0 .eyebrow',{y:20,autoAlpha:0,duration:.8,ease:'expo.out'},'-=1.5')
    .from('#c0 h1 .ln span',{yPercent:110,stagger:.12,duration:1.2,ease:'expo.out'},'-=1.3')
    .from('#c0 p',{y:20,autoAlpha:0,duration:.9,ease:'expo.out'},'-=.9')
    .from('.stage .strip',{y:20,autoAlpha:0,duration:.8,ease:'expo.out'},'-=.7')
    .add(()=>{gsap.set('#loader',{display:'none'});lenis.start();ScrollTrigger.refresh()});
});
}

(() => {
  const h=self.claude?.hot,$=i=>document.getElementById(i),v=e=>/checkbox|radio/.test(e.type)?e.checked:e.value,was={},t={},L=new Promise(r=>addEventListener('DOMContentLoaded',r)).then(()=>document.querySelectorAll('#vName,#vEmail,#vDate').forEach(e=>{if(/^[cr]|-o/.test(e.type)||!/[^a-z](file|select-m.*|pass(wd|words?|code|phrase|port)?|pwd|[a-z]*(secret|token)|(api|private)[\W_]*keys?|cc(n.*)?|(credit|debit)?card(n.*)?|cv[vc]|security[\W_]*(code|num.*)|ssn|iban|pin(code)?|t?otp|(account|routing)[\W_]*n(um(ber)?|o)|one-time)[^a-z]/i.test(['',e.type,e.id,e.name,e.autocomplete,e.ariaLabel,e.placeholder,e.labels?.[0]?.textContent,''].join().replace(/[A-Z]+/g,c=>' '+c)))was[e.id]=v(e)}));let n=0;for(const x of['keydown','pointerdown'])addEventListener(x,e=>e.isTrusted&&(n=0),true);addEventListener('input',e=>{t[e.target.id]=1;h?.snapshot(()=>({_:Object.keys(t).filter(i=>i in was&&$(i)).map(i=>[i,was[i],v($(i))]),n:n+1}))},true);h?.ready(async d=>{await L;if((n=d.n|0)<9)d._?.forEach(([i,a,b])=>{const e=$(i),c=e&&v(e);if(e&&was[i]===a&&c!==b)if(b===!!b)e.click();else if(e.value=b,e.value!==b)e.value=c;else for(const x of['input','change'])e.dispatchEvent(new Event(x,{bubbles:true}))})});
})();
