// The KeyGlow Dock in 3D: turn it, pull its levels apart, tap a part to name it.
// Needs THREE (r128), THREE.OrbitControls and window.DOCK (dock.js). Used by /dock/ and by the home page.
// dockViewer(view, side, heading) fills `view` with the stage and `side` with its controls; `heading` is the
// tag of the controls' group titles, so they sit at the right level of the page around them.
window.dockViewer = (view, side, heading = 'h2') => {
const T = THREE, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
// level: [key, name, groups]
const LEVELS=[['lights','LED strip and clamps',['strip','clamps']],['piano','Piano',['piano']],['lid','Lid and pegs',['lid','pegs']],['parts','Electronics',['parts']],['box','Box',['box','keys']],['screws','Screws and nuts',['bscrews','nuts','pscrews']]];
// group: height when fully apart, in mm
const LIFT={box:0,keys:46,parts:84,pscrews:136,pegs:158,lid:180,nuts:200,piano:246,strip:298,clamps:316,bscrews:-66};
// level: [group it rides with, where its tag points]
const TAG={lights:['strip',[-14,94,82]],piano:['piano',[-4,2,56]],lid:['lid',[-4,0,40]],parts:['parts',[4,4,30]],box:['box',[-6,-4,24]]};
// electronic part: [its name tag, where the tag sits in the open box, and where once the levels are apart and the lid is over it]
const PARTS={battery:['Battery',[87,140,32],[128,101,18]],speaker:['Speaker',[270,138,35],[290,102,18]],esp:['ESP32',[198,56,22],[215,20,20]],hub:['USB hub',[84,66,14],[95,58,-6]],boxleds:['LED strip',[314,60,10],[250,3,8]]};
const INFO={lid_nuts:['Lid seam nuts','3 M3 nuts. They sit in the bumps under the left lid.'],lid_screws:['Lid seam screws','3 M3 x 12 mm screws. They go sideways through the bumps under the lids and pull the two lid halves together.'],side_nuts:['Side screw nuts','3 M3 nuts. They sit in the bumps on the left half.'],side_screws:['Side screws','3 M3 x 12 mm screws. They go sideways through the bumps on the front wall, back wall and floor, and pull the two box halves together.'],spots:['Spots for felt stickers','8 shallow round spots under the box. The stickers lift it, so the speaker can be heard.'],piano_label:['PIANO label','Marks the hole for the two piano cables: power and sound.'],box_left:['Left half of the box','Holds the battery and the USB hub.'],box_right:['Right half of the box','Holds the speaker and the ESP32.'],logo:['KEYGLOW logo','Presses into the front of the box.'],computer:['COMPUTER label','Marks the hole for the USB-C cable that goes to a computer.'],keys:['Floor bow-tie keys','Press into the floor and line up the two box halves.'],battery:['Battery','Lies upside down at the back. The orange button lines up with the hole in the back wall.'],speaker:['JBL GO 2 speaker','A plain block at its real size. It lies logo down. Its buttons face the two holes in the back wall.'],cable_pc:['Computer cable','Runs from the hub, under the battery plugs, and out the COMPUTER hole at the back.'],cable_piano:['Piano cable','Runs from the battery, out the PIANO hole, to the USB port on the piano.'],cable_charge:['JBL charging cable','Runs from the battery to the speaker. It stays inside the box.'],cable_esp:['ESP32 power cable, USB-C','Runs from the battery to the ESP32.'],cable_led:['LED cable for the light strip','Comes down from the strip at the right clamp, goes in through the small hole in the right wall, and runs to the ESP32.'],cable_audio:['Audio cable','Runs from the speaker, out the PIANO hole, to the headphone jack on the piano.'],plugs:['Cable plugs','Show how much room the plugs need at the battery, the hub and the ESP32.'],boxleds:['Box LED strip, 8 mm','Stands in the channel along all four walls and lights the pink band.'],esp:['ESP32','Controls the LED strip.'],hub:['USB hub','Connects everything to the computer.'],lid_left:['Left half of the lid','Covers the battery and the hub, and holds up the piano.'],lid_right:['Right half of the lid','Covers the ESP32 and the speaker, and holds up the piano.'],peg_short:['Short pegs','Push into the left lid and press on the battery.'],peg_medium:['Medium pegs','Push into the right lid and press on the ESP32.'],peg_long:['Long peg','Pushes into the left lid and presses on the USB hub.'],piano:['Akai MPK mini play mk3','Its rubber feet sit in the four big holes of the lid.'],leds:['LED strip','Lies behind the keys and shows which one to play.'],clamp_left:['Left clamp','Holds the piano down and the end of the strip in place.'],clamp_right:['Right clamp','Holds the piano down and the wire end of the strip in place.'],box_screws:['Box screws, M3 x 12 mm','Go in from under the box and up into the nuts.'],nuts:['M3 nuts','Drop into the lid before the piano goes on.'],piano_screws:['Piano screws, M2.5 x 14 mm','Go up through the lid, with a washer, into the piano.']};
const VIEWS={Front:[0,-1,.12],Back:[0,1,.12],Left:[-1,0,.12],Right:[1,0,.12],Top:[0,-.001,1],Bottom:[0,-.001,-1]};

// the stage and the controls
const wait=el('div','dv-wait','Loading the 3D model'),tagBox=el('div','dv-tags'),info=el('div','dv-info');info.setAttribute('role','status');info.hidden=true;
view.append(wait,tagBox,info);
const modes={},seg=(title,...bs)=>{const b=el('div','dv-seg');for(const [k,name] of bs){modes[k]=el('button','dv-btn',name);b.append(modes[k])}const s=el('section');s.append(el(heading,'dv-h',title),b);side.append(s)};
seg('Show',['open','Open box'],['whole','Whole dock']);seg('Parts inside the box',['with','With parts'],['without','Without parts']);
const ex=el('input'),exLabel=el('label','dv-slider','Pull the levels apart');Object.assign(ex,{type:'range',min:0,max:100,value:0});exLabel.append(ex);side.append(exLabel);
const group=(title,box)=>{const s=el('section');s.append(el(heading,'dv-h',title),box);side.append(s)};
const levelsBox=el('div','dv-levels'),viewsBox=el('div','dv-views'),reset=el('button','dv-btn','Start over');
group('Levels, top to bottom',levelsBox);group('Look from',viewsBox);side.append(reset);

const scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,10,6000);cam.up.set(0,0,1);
const gl=new T.WebGLRenderer({antialias:true,alpha:true});gl.setPixelRatio(Math.min(devicePixelRatio,2));gl.outputEncoding=T.sRGBEncoding;view.prepend(gl.domElement);
gl.domElement.setAttribute('role','img');gl.domElement.setAttribute('aria-label','3D model of the dock with the piano on top');
scene.add(new T.HemisphereLight(0xffffff,0x9aa8a5,.78));
for(const [x,y,z,i] of [[-250,-350,500,.62],[400,250,150,.32],[0,0,-400,.18]]){const l=new T.DirectionalLight(0xffffff,i);l.position.set(x,y,z);scene.add(l)}
const orb=new T.OrbitControls(cam,gl.domElement);orb.enableDamping=!calm;orb.dampingFactor=.12;orb.minDistance=80;orb.maxDistance=3200;
const dec=(s,A)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new A(u.buffer)};
const groups={},pick=[],parts={};
for(const k in LIFT){groups[k]=new T.Group();scene.add(groups[k])}
for(const [id,lv,color,n,v,f] of window.DOCK){
  const g=new T.BufferGeometry(),q=dec(v,Int16Array),p=new Float32Array(q.length);for(let i=0;i<q.length;i++)p[i]=q[i]/60;
  g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex(new T.BufferAttribute(dec(f,n<65536?Uint16Array:Uint32Array),1));g.computeVertexNormals();
  const c=new T.Color(color).convertSRGBToLinear(),see=color==='#f2849c';
  const m=new T.Mesh(g,new T.MeshStandardMaterial({color:c,roughness:see?.35:.75,metalness:0,emissive:c.clone(),emissiveIntensity:color==='#ffd84a'?.7:see?.18:0}));
  m.userData={id};groups[lv].add(m);pick.push(m);(parts[id]=parts[id]||[]).push(m);
}
const on=Object.fromEntries(LEVELS.map(l=>[l[0],true])),lvBtn={};let p=0,sel=null,raf=0,fly=null;
const mid=t=>new T.Vector3(159.5,90,42+t*138),half=t=>205+t*62;
const dist=t=>{const a=Math.tan(cam.fov*Math.PI/360);return Math.max((170+t*300)/2.0/a*1.12,half(t)/a/cam.aspect*1.0)*1.06};
const tags={};for(const [k,name] of LEVELS)if(TAG[k]){const s=el('span','',name);tagBox.append(s);tags[k]=s}
const ptags={};for(const k in PARTS){const s=el('span','dv-part',PARTS[k][0]);tagBox.append(s);ptags[k]=s}
const wake=()=>{if(!raf)raf=requestAnimationFrame(tick)};
function tick(now){
  raf=0;let more=false;
  if(fly){const u=Math.min(1,(now-fly.t)/fly.d),e=u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;
    if(fly.p!==undefined){setP(fly.p0+(fly.p-fly.p0)*e,true);ex.value=p*100}
    const a=fly.a.clone().lerp(fly.b,e),d=fly.da+(fly.db-fly.da)*e,h=fly.ha+fly.dh*e;orb.target.copy(a);const r=fly.ea+(fly.eb-fly.ea)*e;
    cam.position.set(a.x+d*Math.cos(r)*Math.cos(h),a.y+d*Math.cos(r)*Math.sin(h),a.z+d*Math.sin(r));if(u<1)more=true;else fly=null}
  if(orb.update())more=true;
  gl.render(scene,cam);tagpos();if(more)wake();
}
function tagpos(){const w=view.clientWidth,h=view.clientHeight,v=new T.Vector3(),used=[];
  for(const k in tags){const s=tags[k],[g,a]=TAG[k];const show=p>.28&&on[k]&&k!=='parts';s.style.display=show?'':'none';if(!show)continue;
    v.set(...a);v.z+=groups[g].position.z;v.project(cam);const W=s.offsetWidth,H=s.offsetHeight;let x=Math.max(6,Math.min(w-W-6,(v.x+1)/2*w-W+18)),y=Math.max(4,Math.min(h-H-4,(1-v.y)/2*h-H/2));
    for(const [ux,uy,uw] of used)if(Math.abs(uy-y)<H+3&&x<ux+uw+4&&ux<x+W+4)y=uy+H+3;used.push([x,y,W]);s.style.transform=`translate(${x}px,${y}px)`}
  const seen=on.parts&&(p>.28||(!on.lid&&!on.piano&&(!on.box||cam.position.z>orb.target.z)));
  for(const k in ptags){const s=ptags[k];s.style.display=seen?'':'none';if(!seen)continue;
    v.set(...PARTS[k][p>.28&&on.lid?2:1]);v.z+=groups.parts.position.z;v.project(cam);const W=s.offsetWidth,H=s.offsetHeight,x=Math.max(6,Math.min(w-W-6,(v.x+1)/2*w-W/2)),y0=(1-v.y)/2*h-H/2;
    let y=y0;for(const o of [0,1,-1,2,-2,3,-3,4,-4]){y=Math.max(4,Math.min(h-H-4,y0+o*H*.6));if(!used.some(([ux,uy,uw])=>Math.abs(uy-y)<H+2&&x<ux+uw+3&&ux<x+W+3))break}   // the nearest free height
    used.push([x,y,W]);s.style.transform=`translate(${x}px,${y}px)`}}
function setP(t,quiet){const r=cam.position.distanceTo(orb.target)/dist(p),o=mid(p);p=t;for(const k in LIFT)groups[k].position.z=LIFT[k]*t;
  if(!quiet){const n=mid(t),dv=cam.position.clone().sub(orb.target).normalize();orb.target.add(n.sub(o));cam.position.copy(orb.target).addScaledVector(dv,r*dist(t))}}
function show(){const open=on.box&&!on.lid&&!on.piano&&!on.lights,whole=on.box&&on.lid&&on.piano;for(const [k,v] of [['open',open],['whole',whole],['with',on.parts],['without',!on.parts]])modes[k].setAttribute('aria-pressed',v);for(const [k,,gs] of LEVELS){for(const g of gs)groups[g].visible=on[k];lvBtn[k].setAttribute('aria-pressed',on[k])}if(sel&&!vis(parts[sel][0]))choose(null);wake()}
const vis=m=>m.parent.visible;
function choose(id){if(sel)for(const m of parts[sel]){m.material.emissive.copy(m.userData.e);m.material.emissiveIntensity=m.userData.i}
  sel=id;info.hidden=!id;if(id){for(const m of parts[id]){m.userData.e=m.material.emissive.clone();m.userData.i=m.material.emissiveIntensity;m.material.emissive.setHex(0x1766d6);m.material.emissiveIntensity=.55}
    info.replaceChildren(el('b','',INFO[id][0]),INFO[id][1])}wake()}
function go(dir,np){if(np===undefined&&fly&&fly.p!==undefined)np=fly.p;const v=cam.position.clone().sub(orb.target),d=v.length(),n=new T.Vector3(...dir).normalize(),q=np===undefined?p:np;
  let ha=Math.atan2(v.y,v.x),hb=Math.atan2(n.y,n.x),dh=((hb-ha+Math.PI*3)%(Math.PI*2))-Math.PI;
  let D=dist(q);if(Math.abs(n.x)>.9)D*=.72;
  fly={t:performance.now(),d:calm?1:700,a:orb.target.clone(),b:mid(q),da:d,db:D,ha,dh,ea:Math.asin(v.z/d),eb:Math.max(-1.5705,Math.min(1.5705,Math.asin(n.z))),p0:p,p:np};wake()}
for(const [k,name] of LEVELS){const r=el('div','dv-lv'),a=el('button','dv-btn',name),b=el('button','dv-btn','Only');lvBtn[k]=a;b.setAttribute('aria-label','Show only: '+name);
  a.onclick=()=>{on[k]=!on[k];show()};b.onclick=()=>{const solo=LEVELS.every(l=>on[l[0]]===(l[0]===k));for(const l of LEVELS)on[l[0]]=solo||l[0]===k;show()};r.append(a,b);levelsBox.append(r)}
for(const n in VIEWS){const b=el('button','dv-btn',n);b.onclick=()=>go(VIEWS[n]);viewsBox.append(b)}
ex.oninput=e=>{fly=null;if(!on.lid&&!on.piano&&p===0){only(LEVELS.map(l=>l[0]));show()}setP(e.target.value/100);wake()};
const HOME=[-.55,-1,.72],OPEN=[-.18,-.75,1];
const only=ks=>{for(const l of LEVELS)on[l[0]]=ks.includes(l[0])};
modes.open.onclick=()=>{only(on.parts?['box','parts']:['box']);show();go(OPEN,0)};
modes.whole.onclick=()=>{const q=on.parts;only(LEVELS.map(l=>l[0]));on.parts=q;show();go(HOME,0)};
for(const [k,v] of [['with',true],['without',false]])modes[k].onclick=()=>{on.parts=v;const hid=p<.1&&(on.lid||on.piano);if(hid)only(v?['box','parts']:['box']);show();if(hid)go(OPEN,0)};
reset.onclick=()=>{for(const l of LEVELS)on[l[0]]=true;show();choose(null);go(HOME,0)};
orb.addEventListener('change',wake);orb.addEventListener('start',()=>{fly=null;wake()});
let dn=null;gl.domElement.addEventListener('pointerdown',e=>dn=[e.clientX,e.clientY]);
gl.domElement.addEventListener('pointerup',e=>{if(!dn||Math.hypot(e.clientX-dn[0],e.clientY-dn[1])>6)return;const r=view.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),cam);
  const h=ray.intersectObjects(pick.filter(vis),false)[0];choose(h&&h.object.userData.id!==sel?h.object.userData.id:null)});
let first=true;
new ResizeObserver(()=>{const w=view.clientWidth,h=view.clientHeight,r=first?1:cam.position.distanceTo(orb.target)/dist(p);cam.aspect=w/h;cam.updateProjectionMatrix();gl.setSize(w,h,false);
  if(first){first=false;wait.remove();const d=new T.Vector3(...HOME).normalize();orb.target.copy(mid(0));cam.position.copy(mid(0)).addScaledVector(d,dist(0));show();if(!calm)setTimeout(()=>{if(!fly&&p===0&&on.lid&&on.piano){go(HOME,.75)}},900)}
  else cam.position.sub(orb.target).setLength(r*dist(p)).add(orb.target);wake()}).observe(view);
};
