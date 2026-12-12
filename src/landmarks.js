// Mossmere's four unique landmarks. All dimensions are in the town's world units.
import * as THREE from 'three';
import {astronomicalClock} from './astronomical.js';
import {starfallOrrery} from './starfall.js';

const TAU = Math.PI * 2, PI = Math.PI;
const ivory = 0xcebaa1, ashlar = 0xb09a7d, cream = 0xead4af, base = 0x8e7a66;
const dark = 0x352314, wood = 0x714123, bright = 0xd99a3b, gold = 0xf6c458;
const ruby = 0x75152a, red = 0x9d1637;
const navy = 0x252f3b, slate = [0x465368, 0x465765, 0x526174, 0x606b78, 0x636f83, 0x414c60];
const lakeSlate=[0x3a4d56,0x3f5267,0x516b77,0x536674,0x425e68,0x41515e];
const duskSlate=[0x454553,0x494451,0x4a5262,0x625562,0x5f6271,0x5a5d68];
const plum = [0x50394e, 0x643c60, 0x754e72, 0x80607d, 0x7b546e, 0x856776];

function rng(seed) {
  let i = 83;
  for (const c of String(seed)) i = Math.imul(i ^ c.charCodeAt(0), 16777619);
  return () => {
    i = (Math.imul(i, 1664525) + 1013904223) >>> 0;
    return i / 4294967296;
  };
}

const mats = new Map();
const cubeGeom = new THREE.BoxGeometry();
const ballGeom = new THREE.IcosahedronGeometry(1, 0);
const roundGeom = new THREE.IcosahedronGeometry(1, 1);
const octaGeom = new THREE.OctahedronGeometry(1, 0);
function mat(color, glow = 0) {
  if (color?.isMaterial) return color;
  const key = color + '/' + glow;
  if (!mats.has(key)) mats.set(key, new THREE.MeshLambertMaterial({
    color, emissive: glow || 0, emissiveIntensity: glow ? 0.72 : 0, flatShading: true
  }));
  return mats.get(key);
}
function mount(parent, obj, x = 0, y = 0, z = 0) {
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}
function group(parent, x, y, z, rot = 0) {
  const g = mount(parent, new THREE.Group(), x, y, z);
  g.rotation.y = rot;
  return g;
}
function mesh(p, geo, color, x, y, z) {
  const m = mount(p, new THREE.Mesh(geo, mat(color)), x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
function box(p, x, y, z, a, b, c, color) {
  const m = mesh(p, cubeGeom, color, x, y, z);
  m.scale.set(a, b, c);
  return m;
}
function ball(p, x, y, z, rx, ry, rz, color, detail = 0) {
  const m = mesh(p, detail === 2 ? octaGeom : detail ? roundGeom : ballGeom, color, x, y, z);
  m.scale.set(rx, ry, rz);
  return m;
}
function cyl(p, x, y, z, top, bottom, height, color, sides = 12, open = false) {
  return mesh(p, new THREE.CylinderGeometry(top, bottom, height, sides, 1, open, -PI / sides), color, x, y, z);
}
function beam(p, a, b, w, depth, color) {
  const u = new THREE.Vector3(...a), v = new THREE.Vector3(...b);
  const center = u.clone().lerp(v, .5);
  const m = box(p, center.x, center.y, center.z, w, v.distanceTo(u), depth, color);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), v.sub(u).normalize());
  return m;
}
function radial(p, a, r, y = 0) {
  return group(p, Math.sin(a) * r, y, Math.cos(a) * r, a);
}
function sides(p, count, radius, y, callback) {
  for (let i = 0; i < count; ++i) callback(radial(p, i * TAU / count, radius, y), i);
}
function poly(p, pts, depth, color, z = 0) {
  const s = new THREE.Shape();
  s.moveTo(...pts[0]);
  for (let i = 1; i < pts.length; ++i) s.lineTo(...pts[i]);
  s.closePath();
  const geometry = depth > 0
    ? new THREE.ExtrudeGeometry(s, {depth, bevelEnabled:false, steps:1, curveSegments:4})
    : new THREE.ShapeGeometry(s);
  return mesh(p, geometry, color, 0, 0, z);
}
function arch(p, width, height, depth, color, z, offset = 0) {
  const r = width / 2, spring = offset + height - r;
  const pts = [[-r,offset], [r,offset]];
  for (let i = 0; i <= 8; ++i) pts.push([r*Math.cos(i*PI/8), spring+r*Math.sin(i*PI/8)]);
  return poly(p,pts,depth,color,z);
}
function ring(p, x, y, z, radius, tube, color, segments = 20) {
  return mesh(p,new THREE.TorusGeometry(radius, tube, 4, segments),color,x,y,z);
}
function gemstone(p, x, y, z, size, color) {
  return ball(p,x,y,z,size*.62,size,size*.62,color,2);
}
function star(p,x,y,z,r,col) {
  const points = [];
  for (let i=0;i<8;i++) {
    const a=i*PI/4, len=i%2 ? r*.32 : r;
    points.push([x + len*Math.cos(a), y + len*Math.sin(a)]);
  }
  return poly(p,points,.03,col,z);
}
function animate(g, tick) {
  g.userData.dynamic = true;
  g.userData.tick = tick;
  return g;
}

// A course of slates or hand-cut blocks is one colored mesh. Individual
// projected faces, headers and edges remain physical geometry under the sun.
const offwhite = [0xcdbaa2,0xc2ad93,0xceb99b,0xd9c6a9,0xd6c3aa,0xbba78f,0xe1d1b5];
const limestone = [0xae9e8d,0xb3a791,0xbaaa93,0xc5b69e,0xcabca7,0xd9c6ac,0xc2bba5];
const roughStone = [0x827b73,0x918778,0x9d8d7e,0xa59887,0xa49c90,0xb3a897,0xb4aca3];
const wallJoint = 0x90806d;
const colorOf = (arr,r)=>arr[Math.floor(r()*arr.length)];
const masonryMat = new THREE.MeshLambertMaterial({vertexColors:true});
function course() {
  const positions=[], shades=[], idx=[];
  function face(a,b,c,d,color,from=1,to=1) {
    const i=positions.length/3;
    positions.push(...a,...b,...c,...d);
    shades.push(color.r*from,color.g*from,color.b*from,color.r*from,color.g*from,color.b*from,
      color.r*to,color.g*to,color.b*to,color.r*to,color.g*to,color.b*to);
    idx.push(i,i+1,i+2,i,i+2,i+3);
  }
  function finish(parent){
    if(!positions.length)return;
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(shades,3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return mesh(parent,geo,masonryMat,0,0,0);
  }
  return {face,finish};
}
function panels(p,random,width,height,rows,unit,palette,at,{roof=false,gap=.008,push=.024}={}) {
  const q=course(), dy=height/rows;
  for(let row=0;row<rows;row++) {
    let x=0;
    while(x<width-.001) {
      const len=(row%2&&x===0 ? .56 : 1)*unit*(.75+random()*.47);
      const right=width-x-len<unit*.38 ? width:x+len;
      const l=x+gap*.5, r=right-gap*.5, y=row*dy+gap*.49, v=(row+1)*dy-gap*.51;
      const thick=push*(.41+random()*.51), high=roof ? .004 : thick*.95;
      const a=at(l,y,thick),b=at(r,y,thick),c=at(r,v,high),d=at(l,v,high);
      const ink=new THREE.Color(colorOf(palette,random)).multiplyScalar(.888+random()*.186);
      q.face(a,b,c,d,ink,roof?1.164:.91,roof ? .896 : 1.05);
      if(roof)q.face(at(l,y,-.009),at(r,y,-.009),b,a,ink,.23,.62);
      else q.face(d,c,at(r,v,-.009),at(l,v,-.009),ink,1.12,.73);
      x=right;
    }
  }
  return q.finish(p);
}
function facade(p,random,w,h,z,y=0,palette=offwhite,size=.16) {
  return panels(p,random,w,h,Math.max(2,Math.round(h/size)),size*1.84,palette,
    (a,b,d)=>[a-w/2,y+b,z+d],{gap:.009,push:.027});
}
function dressedDrum(p,random,r0,r1,y0,h,n=12,palette=offwhite,size=.167) {
  const circ=TAU*r0, facet=TAU/n, ca=Math.cos(PI/n);
  const at=(a,b,d)=>{
    const theta=a/r0;
    const align=ca/Math.cos(((theta+facet*.5)%facet)-facet*.5);
    const r=((r0+(r1-r0)*b/h)*align+d);
    return [Math.sin(theta)*r,y0+b,Math.cos(theta)*r];
  };
  return panels(p,random,circ,h,Math.max(2,Math.round(h/size)),size*1.71,palette,at,{gap:.009,push:.039});
}
function agedGilt(p,x,y,z,r){
  const g=group(p,x,y,z);
  cyl(g,0,.037,0,r*.65,r*1.09,.14,0x7d522a,10);
  cyl(g,0,.116,0,r*.46,r*.86,.104,bright,10);
  ball(g,0,.201,0,r*.692,r*.724,r*.692,gold,1);
  cyl(g,0,.274,0,r*.477,r*.449,.064,0xc28938,10);
  cyl(g,0,.376,0,.012,r*.345,.20,bright,8);
  return g;
}
const lanternGlass = mat(0xffcd66,0xff820d);
function sconce(p,x,y,z,s=1) {
  const g=group(p,x,y,z);
  g.scale.setScalar(s);
  box(g,0,0,0,.081,.235,.072,0x482e21);
  beam(g,[0,-.077,.007],[0,.04,.206],.031,.035,0x663e1b);
  cyl(g,0,.144,.195,.071,.059,.152,lanternGlass,6);
  cyl(g,0,.259,.195,.018,.104,.086,0x8f5d2c,6);
  cyl(g,0,.043,.195,.082,.024,.061,0x502d20,6);
  for(const k of [-1,1])box(g,k*.061,.147,.213,.012,.153,.012,0x4c3124);
  ball(g,0,.313,.195,.028,.032,.028,gold);
}
function smallVine(p,x,y,z,h,random,spread=.18){
  const q=course();
  let u=x, v=z;
  for(let i=0;i<Math.ceil(h*16);i++){
    const j=i/(h*16), a=y-j*h;
    u=x+Math.sin(j*8.42+y)*spread*.36;
    for(let f=0;f<3;f++){
      const dx=(random()-.5)*spread*2*(1-.52*j);
      const d=(.024+random()*.054)*(1-.26*j);
      const lx=u+dx, lz=v+random()*.061, ly=a+random()*.073;
      const color=new THREE.Color(colorOf([0x2a4b20,0x44672b,0x587428,0x668127,0x768537,0x949536],random));
      const l=[lx-d,ly,lz],r=[lx+d,ly,lz+.01],t=[lx,ly+d*.99,lz-.03],b=[lx+dx*.19,ly-d*1.27,lz+.015];
      q.face(l,b,r,t,color,.72,1.14);
      q.face(r,b,l,t,color,.76,1.25);
    }
  }
  q.finish(p);
}
function flowerBox(p,x,y,z,w,random){
  const g=group(p,x,y,z);
  box(g,0,.045,0,w,.104,.183,0x71523c);
  box(g,0,.097,0,w+.042,.043,.208,0xac7851);
  for(let j=0;j<w*16;j++){
    const xx=(random()-.5)*(w-.04), yy=.153+random()*.067, zz=(random()-.5)*.135;
    ball(g,xx,yy,zz,.072,.089,.084,colorOf([0x3f5e1f,0x597d2b,0x667c2a],random));
    if(random()>.22) ball(g,xx,yy+.043,zz+.04,.038,.039,.043,colorOf([0xac2e57,0xe56986,0xe7a0bf,0xe7b9cc],random));
  }
}

const pane = mat(0xffac36,0xf86a02), seaGlass = mat(0x4ab6b5,0x17868f);
function windowArch(p, width, height, glass = pane, cross = true) {
  const rim=width*.177, bronze=0x42291b, recess=0x352b27;
  arch(p,width+rim*2.35,height+rim*1.21,.079,ashlar,-.031);
  arch(p,width+rim*1.36,height+rim*.71,0,recess,.052);
  arch(p,width+rim*.771,height+rim*.439,0,cream,.056);
  arch(p,width,height,0,bronze,.059);
  arch(p,width*.803,height-rim*1.27,0,glass,.064,rim*.63);
  box(p,0,.013,.062,width+rim*3.14,.074,.17,ashlar);
  box(p,0,.055,.087,width+rim*3.22,.033,.159,cream);
  const sash=Math.min(.028,width*.075);
  for(const side of [-1,1]) {
    box(p,side*(width/2+rim*.882),(height-width/2)*.50,.043,rim*.581,height-width/2,.069,limestone[3]);
    box(p,side*(width/2+rim*.745),height-width*.52,.043,rim*1.64,.051,.101,cream);
  }
  box(p,0,height*.489,.076,sash,height*.881,.033,bronze);
  box(p,0,height*.603,.074,width*.84,.025,.036,bronze);
  box(p,0,height*.314,.074,width*.84,.018,.029,bronze);
  if(cross&&width>.30) {
    for(const s of [-1,1]) {
      box(p,s*width*.205,height*.445,.078,.012,height*.711,.022,bronze);
      beam(p,[0,height*.626,.077],[s*width*.317,height*.85,.079],.014,.023,bronze);
    }
    box(p,0,height*.786,.081,width*.79,.014,.019,bronze);
  }
  const key=box(p,0,height+rim*.59,.077,width*.179,.091,.068,cream);
  key.rotation.z=.012;
}

function doorway(p, w, h, ornate = false) {
  const d = group(p,0,0,.02);
  const r = w/2;
  arch(d,w+.32,h+.16,.12,base,0);
  arch(d,w+.08,h+.04,.1,dark,.06);
  arch(d,w*.9,h-.06,0,wood,.166);
  const plankCount = ornate ? 15 : 10;
  for (let i=0;i<plankCount;i++) {
    const x = (i-(plankCount-1)/2)*w*.89/plankCount;
    const height = h - r - .04 + Math.sqrt((r*.89)**2 - x*x);
    box(d,x,height/2,.175,w*.82/plankCount,height,.016,i%2 ? 0x89512a : 0x744222);
  }
  box(d,0,h*.47,.19,.045,h*.94,.026,dark);
  for (const side of [-1,1]) {
    for (const f of [.141,.42,.657]) {
      box(d,side*w*.285,h*f,.20,w*.32,.037,.038,dark);
      ball(d,side*w*.15,h*f,.218,.022,.022,.018,bright);
      ball(d,side*w*.349,h*f,.218,.018,.018,.015,0x936127);
      const end=box(d,side*w*.119,h*f,.217,.05,.05,.018,0x4b3323);
      end.rotation.z=PI/4;
    }
    ring(d,side*w*.092,h*.39,.235,.043,.011,gold,8);
    for (let i=0;i<4;i++) {
      const step=(h-r)/4;
      box(d,side*(r+.08),(i+.5)*step,.12,.18,step-.012,.2,i%2 ? ashlar : ivory);
    }
  }
  for (let i=0;i<9;i++) {
    const a=(i+.5)*PI/9;
    const keystone=i===4;
    const b=box(d,(r+.092)*Math.cos(a),h-r+(r+.092)*Math.sin(a),.12,
      keystone ? .29 : .195, (r+.10)*PI/9-.014,keystone ? .28 : .20,keystone ? cream : i%2 ? ashlar : ivory);
    b.rotation.z = a;
  }
  if (ornate) {
    for(const side of [-1,1]) {
      const x=side*(r+.185);
      cyl(d,x,(h-r)*.5,.189,.045,.052,h-r,ashlar,8);
      cyl(d,x,h-r,.19,.083,.073,.084,cream,8);
      cyl(d,x,.083,.19,.064,.094,.153,base,8);
    }
  }
}
function banner(p,x,y,z,w,h,color=red) {
  const g = group(p,x,y,z);
  const shape = (r,v,c,at)=>poly(g,[[-r,0],[r,0],[r,-v*.8],[0,-v],[-r,-v*.8]],.012,c,at);
  shape(w/2,h,gold,0);
  shape(w*.446,h*.92,color,.014);
  box(g,0,0,0,w*1.24,.052,.052,bright);
  star(g,0,-h*.4,.035,w*.30,cream);
  ball(g,0,-h*.4,.064,w*.06,w*.06,w*.06,gold);
}
function flag(p,x,y,z,s,phase=0) {
  const g = group(p,x,y,z);
  g.scale.setScalar(s*.857);
  cyl(g,0,.57,0,.022,.028,1.2,bright,6);
  ball(g,0,1.21,0,.065,.077,.065,gold);
  const cloth = group(g,0,1.13,0,-.24);
  const fringe = [[0,.012],[.36,.054],[.73,.02],[1.51,.07],[1.02,-.13],[1.43,-.303],[.73,-.42],[.36,-.37],[0,-.41]];
  const f = poly(cloth,fringe,.014,red);
  f.material = mat(0x9f1139);
  const pos=f.geometry.getAttribute('position');
  for(let i=0;i<pos.count;i++) pos.setZ(i,pos.getZ(i)+Math.sin(pos.getX(i)*5.1)*.10);
  f.geometry.computeVertexNormals();
  star(cloth,.32,-.16,.112,.154,gold);
  animate(cloth,t=>{ cloth.rotation.y=-.24+.12*Math.sin(t*2.6+phase); cloth.rotation.z=.045*Math.sin(t*3+phase); });
}

function spire(p,y,r,h,tiles=slate,n=12,courses=7,finial=true) {
  const g=group(p,0,y,0), random=rng(y+'/'+r+'/'+h);
  const rr = t => r * (.042+.958*Math.pow(1-t,1.29));
  const rows=Math.max(courses,Math.round(h/.144));
  const edge=tiles===verdigris?0x28413b:tiles===plum?0x30283a:0x1e2530;
  const q=course();
  cyl(g,0,-.067,0,r*.962,r*.81,.108,0x604b39,n);
  cyl(g,0,-.026,0,r*.99,r*.954,.064,edge,n);
  cyl(g,0,.001,0,r*1.014,r*1.014,.041,0x73654e,n,true);
  const ca=Math.cos(PI/n);
  const corner=(angle,radius,y)=>[Math.sin(angle)*radius,y,Math.cos(angle)*radius];
  const sector=(side,f,radius,y)=>{
    const a=corner((side-.5)*TAU/n,radius,y);
    const b=corner((side+.5)*TAU/n,radius,y);
    return [a[0]+(b[0]-a[0])*f,y,a[2]+(b[2]-a[2])*f];
  };
  for(let k=0;k<rows;k++) {
    const y0=k/rows, y1=(k+1)/rows;
    const a=rr(y0), b=rr(y1);
    const flare=.022*r*(1-y0*.52);
    cyl(g,0,(y0+y1)*h*.5,0,b,a+flare*.17,h/rows+.009,edge,n,true);
    const faceWidth=2*a*Math.sin(PI/n);
    const count=Math.max(1,Math.round(faceWidth/.169));
    for(let j=0;j<n;j++) {
      const offset=(k%2 && count>1) ? .5 : 0;
      for(let tile=-offset;tile<count-.001;tile++) {
        const inset=Math.min(.025,.0027/faceWidth);
        const f0=Math.max(0,tile/count)+inset;
        const f1=Math.min(1,(tile+1)/count)-inset;
        const lo=y0*h+.001+random()*.008, hi=y1*h-.004;
        const lip=a+flare*(.86+random()*.53);
        const A=sector(j,f0,lip,lo), B=sector(j,f1,lip,lo), C=sector(j,f1,b+.006,hi), D=sector(j,f0,b+.006,hi);
        const shade=new THREE.Color(colorOf(tiles,random)).multiplyScalar(.79+random()*.47);
        q.face(A,B,C,D,shade,1.176,.83);
        q.face(sector(j,f0,a,lo-.008),sector(j,f1,a,lo-.008),B,A,shade,.39,.69);
      }
      const hip0=sector(j,0,a+flare*1.12,y0*h-.002), hip1=sector(j,0,b+.014,y1*h+.008);
      const rib=Math.min(.015/(ca*faceWidth),.18);
      const lead=new THREE.Color(tiles===plum?0x46354b:tiles===verdigris?0x384f45:0x303845);
      q.face(hip0,sector(j,rib,a+flare*1.01,y0*h),sector(j,rib,b+.011,y1*h+.009),hip1,lead,1.17,.88);
    }
  }
  q.finish(g);
  if(finial) agedGilt(g,0,h-.116,0,Math.min(.125,r*.105));
  return g;
}

// Chased metalwork. These ornaments all share the stone's opaque draw call.
// The fillets use the actual curve of each roof so their feet meet the eaves.
const lead=0x3c3a38, oldGilt=0xad7436, giltEdge=0xeabd66, inlay=0x174b54;
function needle(p,x,y,z,h,metal=bright){
  const u=group(p,x,y,z);
  u.scale.setScalar(h);
  cyl(u,0,.127,0,.073,.127,.251,0x63452f,6);
  cyl(u,0,.205,0,.117,.138,.064,metal,6);
  cyl(u,0,.36,0,.055,.071,.279,metal,6);
  gemstone(u,0,.536,0,.17,giltEdge);
  cyl(u,0,.771,0,.012,.052,.436,metal,6);
  return u;
}
function ogee(p,x,y,z,r,depth,c) {
  // Cut an ogee outline into a projecting Gothic canopy.
  for(const s of [-1,1]){
    let last=[x+s*r,y,z];
    for(const [a,b] of [[.86,.516],[.31,.98],[0,1.467]]){
      const end=[x+s*r*a,y+r*b,z];
      beam(p,last,end,depth,depth*1.23,c);
      last=end;
    }
  }
}
function crownRoof(p,y,r,h,teal=false){
  const shape=t=>r*(.042+.958*Math.pow(1-t,1.29));
  const g=group(p,0,y,0);
  const steps=[0,.19,.41,.607,.778,.94];
  const edge=teal?0x957039:0x967344;
  for(let j=0;j<6;j++){
    const facet=radial(g,(.5+2*j)*TAU/12,0);
    for(let k=1;k<steps.length;k++){
      const s=steps[k-1],t=steps[k];
      beam(facet,[0,s*h,shape(s)+.022],[0,t*h,shape(t)+.022],.026,.034,k===5?giltEdge:edge)
    }
  }
  cyl(g,0,-.032,0,r*1.034,r*1.002,.079,oldGilt,12,true);
  cyl(g,0,.018,0,r*1.021,r*1.043,.028,giltEdge,12,true);
  const cup=shape(.695);
  cyl(g,0,h*.695,0,cup+.021,cup+.074,.092,0x8b612e,12,true);
  cyl(g,0,h*.709,0,cup+.024,cup+.042,.029,giltEdge,12,true);
  // Tiny projecting timber lucarnes with deeply recessed amber or malachite panes.
  for(let j=0;j<6;j++){
    const face=radial(g,j*TAU/6,r*.909,.046);
    const s=r*.731;face.scale.set(s,.299*h,s);
    poly(face,[[-.214,0],[.214,0],[.214,.406],[0,.689],[-.214,.406]],.445,lead,-.403);
    const t=group(face,0,.015,.042);
    poly(t,[[-.166,.035],[.166,.035],[.166,.367],[0,.607],[-.166,.367]],0,oldGilt,.006);
    poly(t,[[-.119,.07],[.119,.07],[.119,.35],[0,.515],[-.119,.35]],0,j%3===0?pane:teal?seaGlass:inlay,.012);
    box(t,0,.258,.024,.028,.392,.025,lead);
    box(t,0,.272,.024,.256,.028,.025,lead);
    box(t,0,.037,.032,.467,.048,.119,giltEdge);
    for(const k of [-1,1]){
      const cap=box(t,k*.119,.541,-.165,.42,.051,.522,teal?verdigris[0]:navy);
      cap.rotation.z=-k*.887;
      beam(t,[0,.711,.11],[k*.266,.381,.11],.036,.039,oldGilt);
    }
    gemstone(t,0,.692,.115,.071,giltEdge);
  }
}
// A slender lead-covered pinnacle, with a crocketed edge and arcaded shaft.
function pinnacle(p,x,y,z,scale,tiles,glass,slim=false){
  const g=group(p,x,y,z);
  g.scale.set(scale,scale*(slim?1.22:1),scale)
  cyl(g,0,.063,0,.213,.229,.144,ashlar,8)
  cyl(g,0,.201,0,.188,.164,.169,cream,8)
  cyl(g,0,.487,0,.163,.182,.522,0x90795d,8)
  for(let i=0;i<4;i++){
    const v=radial(g,i*PI/2,.171,.287)
    poly(v,[[-.074,0],[.074,0],[.074,.286],[0,.382],[-.074,.286]],.011,0x372b28,.003)
    poly(v,[[-.046,.027],[.046,.027],[.046,.262],[0,.328],[-.046,.262]],0,glass,.021)
    for(const side of [-1,1])box(v,.109*side,.212,-.032,.051,.519,.086,ivory)
  }
  cyl(g,0,.754,0,.239,.181,.107,cream,8);
  cyl(g,0,.797,0,.255,.257,.043,oldGilt,8);
  for(let j=0;j<6;j++){
    const r=.237-j*.034
    cyl(g,0,.879+j*.143,0,r-.03,r+.022,.16,tiles[j%tiles.length],8)
  }
  needle(g,0,1.589,0,.432)
  return g;
}
function crownBalcony(p,y,r){
  const g=group(p,0,y,0)
  cyl(g,0,.032,0,r*1.27,r*1.086,.173,ashlar,12)
  cyl(g,0,.129,0,r*1.304,r*1.304,.064,cream,12)
  cyl(g,0,.171,0,r*1.331,r*1.314,.056,oldGilt,12)
  cyl(g,0,.498,0,r*1.292,r*1.29,.047,bright,12,true)
  sides(g,12,1.25*r,.116,(b,i)=>{
    box(b,0,.175,0,.039,.385,.041,lead)
    for(const s of [-1,1])beam(b,[.02*s,.163,0],[.31*r*s,.359,0],.027,.028,oldGilt)
    gemstone(b,0,.425,0,.066,giltEdge)
    box(b,0,-.09,-.1,.084,.211,.126,base)
    beam(b,[0,-.269,-.296],[0,-.028,-.021],.101,.123,cream)
  })
}
function raisedLantern(p,y,r,h,roof){
  const g=group(p,0,y,0)
  cyl(g,0,.023,0,r*.936,r*1.231,.193,navy,12)
  cyl(g,0,.143,0,r*.998,r*1.149,.099,bright,12)
  cyl(g,0,.276,0,r*.918,r*.942,.238,ashlar,12)
  cyl(g,0,.683,0,r*.846,r*.861,.762,0x372833,12)
  sides(g,12,r*.834,.316,(b,i)=>{
    poly(b,[[-.136,.013],[.136,.013],[.136,.394],[0,.571],[-.136,.394]],.014,i%3?pane:seaGlass,.012);
    box(b,0,.22,.047,.023,.417,.024,0x362520)
    box(b,0,.296,.04,.263,.026,.026,0x362520)
    box(b,.183,.37,-.016,.077,.837,.131,cream)
    ogee(b,0,.419,.056,.162,.042,bright)
    box(b,.18,.548,.013,.129,.064,.146,oldGilt)
  })
  cyl(g,0,.994,0,r*1.089,r*.942,.131,ivory,12)
  cyl(g,0,1.086,0,r*1.127,r*1.121,.076,bright,12)
  spire(g,1.158,1.237*r,h,roof,12,7)
  crownRoof(g,1.158,1.237*r,h)
}

function roundTower(p,x,z,r,h,roof,random,flags=false,stoneRoof=slate) {
  const g=group(p,x,0,z);
  const n=12;
  cyl(g,0,h*.5,0,r*.96,r,h,wallJoint,n);
  dressedDrum(g,random,r*.997,r*.962,.428,h-.824,n,offwhite,.146);
  dressedDrum(g,random,r*1.09,r,0,.629,n,limestone,.163);
  cyl(g,0,.32,0,r,r*1.09,.64,wallJoint,n);
  cyl(g,0,.64,0,r*1.025,r*1.06,.14,cream,n);
  cyl(g,0,h-.35,0,r*1.11,r*.961,.30,ashlar,n);
  cyl(g,0,h-.20,0,r*1.135,r*1.12,.13,cream,n);
  cyl(g,0,h-.078,0,r*1.07,r*1.06,.115,base,n);
  if (h>3.4) {
    cyl(g,0,h-1.67,0,r*1.006,r*1.015,.105,ashlar,n);
    cyl(g,0,h-1.58,0,r*1.023,r*.99,.065,cream,n);
  }
  sides(g,n*2,r*.989,h-.481,(b,i)=>{
    box(b,0,0,0,r*.109,.256,r*.139,i%3===0 ? ivory:ashlar);
    box(b,0,.068,.018,r*.16,.101,r*.168,cream);
  });
  cyl(g,0,h-.09,0,r*1.159,r*1.144,.059,0x745337,n);
  cyl(g,0,h-.261,0,r*1.142,r*1.133,.044,0x9a7951,n);
  for(let i=0;i<6;i++) {
    const face=radial(g,i*TAU/6,r*.968,h-1.47);
    windowArch(face,Math.min(.316,r*.407),.75);
    if(h>4.25) {
      const low=radial(g,(i+.5)*TAU/6,r*.966,h-3.12);
      windowArch(low,Math.min(.31,r*.39),.66,pane,false);
    }
  }
  if(roof>0) {
    const royal=r>.9, high=r>.73;
    const crown=roof*(royal ? 1.102 : high?1.192:1.253);
    if(royal){
      crownBalcony(g,h-.396,r)
      raisedLantern(g,h-.028,r*.915,crown,stoneRoof)
      for(const s of [-1,1]){
        const turret=pinnacle(g,1.007*s,h-.322,.061,.871,stoneRoof,pane,true)
        cyl(turret,0,-.29,0,.222,.046,.549,ashlar,8)
      }
    }else{
      spire(g,h-.015,r*1.31,crown,stoneRoof,n,roof>2.4?8:6);
      crownRoof(g,h-.015,r*1.31,crown)
    }
    if(flags) flag(g,0,h+crown+(royal?1.155:.075),0,r*.91+.20,random()*TAU);
    if(high&&!royal){
      const cap=group(g,Math.sign(x)*r*.921,h-1.421,.073);
      cyl(cap,0,-.284,0,.235,.049,.62,ashlar,8);
      pinnacle(cap,0,0,0,.99,stoneRoof,pane,true)
    }
  } else {
    cyl(g,0,h,0,r*1.07,r*1.07,.1,ashlar,n);
    sides(g,n,r*.925,h+.18,el=>box(el,0,0,0,r*.31,.35,r*.31,ivory));
    if(flags) flag(g,0,h,0,1.1,random()*TAU);
  }
  return g;
}

function shrub(p,x,y,z,r,random,palette=[0x337348,0x51923d,0x80b33c,0x9bc744]) {
  for(let i=0;i<5;i++) {
    const a=i*2.4, sc=r*(.51+random()*.19);
    ball(p,x+Math.cos(a)*r*.46,y+(i===4 ? .74 : .35+random()*.21)*r,z+Math.sin(a)*r*.44,
      sc,sc*(.84+random()*.32),sc,palette[i===4?3:i%3]);
  }
}
function cypress(p,x,z,h,r) {
  cyl(p,x,h*.21,z,.058,.105,h*.45,wood,7);
  ball(p,x,h*.52,z,r,h*.46,r,0x256448,1);
  ball(p,x-.03,h*.65,z,r*.92,h*.4,r*.90,0x458846,1);
  ball(p,x-.036,h*.82,z,r*.59,h*.29,r*.65,0x79a442);
}
function stairs(p, w, dz, n, rise, z, col=ashlar) {
  for(let i=0;i<n;i++) {
    const h = (n-i)*rise;
    box(p,0,h/2,z+(i+.5)*dz,w+i*.075,h,dz+.006,i%2===0 ? col : ivory);
  }
}

// A braced timber treadwheel crane. The cantilever turns out over the
// unfinished wall, leaving the court and the view of the clock clear.
function masonsCrane(p,x,y,z,side,scale=1) {
  const arm=group(p,x,y,z,side>0?-.31:PI+.31)
  arm.scale.setScalar(scale)
  for(const s of [-1,1]){
    box(arm,0,.068,s*.254,1.48,.136,.151,wood)
    box(arm,0,.837,s*.151,.157,1.611,.098,wood)
    beam(arm,[s*.674,.129,s*.254],[0,.928,s*.151],.085,.078,dark)
    ring(arm,-.331,.518,s*.298,.444,.042,dark,16)
    for(let i=0;i<5;i++){
      const a=i*PI/5
      box(arm,-.331,.518,s*.298,.866,.058,.054,wood).rotation.z=a
    }
  }
  for(let i=0;i<16;i++){
    const a=i*TAU/16
    box(arm,-.331+.439*Math.sin(a),.518+.439*Math.cos(a),0,.139,.041,.569,i%2?0x946744:wood).rotation.z=-a
  }
  box(arm,-.331,.518,0,.123,.114,.907,dark)
  beam(arm,[-.31,1.047,0],[1.743,1.736,0],.134,.162,wood)
  beam(arm,[.018,.281,0],[1.163,1.541,0],.104,.125,dark)
  beam(arm,[-.331,.51,0],[.018,1.707,0],.029,.032,base)
  beam(arm,[.018,1.707,0],[1.652,1.807,0],.029,.032,base)
  for(const [x,y] of [[.018,1.621],[1.652,1.722]])cyl(arm,x,y,0,.106,.106,.211,dark,10).rotation.x=PI/2
  box(arm,1.704,.712,0,.024,2.05,.024,dark)
  box(arm,1.704,-.744,0,.547,.341,.471,ashlar)
  for(const s of [-1,1]){
    beam(arm,[1.704,-.31,0],[1.704+s*.294,-.717,0],.027,.026,dark)
    box(arm,1.704+s*.177,-.744,0,.041,.359,.491,dark)
  }
}
function castle(p,random,level,era,seed) {
  const slateRoof=colorOf([slate,slate,lakeSlate,duskSlate],random);
  const stoneRoof=era===0?[0x694230,0x844d30,0x7c4b31,0x704934,0x8c583d,0x946846]:slateRoof;
  const steepness=.905+.167*random(), sideTower=random()<.5?1:-1;
  const standards=colorOf([ruby,0x811228,0x801c32,0x60213d,0x1f4c53],random);
  const pad = group(p,0,0,-.04);
  box(pad,0,.10,-.08,6.38,.30,4.22,base);
  box(pad,0,.25,-.08,6.27,.13,4.12,0xd9b889);
  // Royal hall and long ridged slate roof.
  const hall=group(p,0,.18,-.32);
  box(hall,0,1.84,0,4.55,3.68,2.57,wallJoint);
  facade(hall,random,4.55,3.68,1.286,0,offwhite,.161);
  facade(group(hall,0,0,0,PI),random,4.55,3.68,1.286,0,limestone);
  for(const side of [-1,1])facade(group(hall,0,0,0,side*PI/2),random,2.57,3.68,2.275,0,limestone);
  for(const [y,w,h,c] of [[.40,4.70,.34,ashlar],[2.14,4.66,.115,ashlar],[3.47,4.72,.18,cream],[3.61,4.82,.14,base]]) {
    box(hall,0,y,0,w,h,2.57+w-4.55,c);
  }
  for(let i=-2;i<=2;i++) {
    const wg = group(hall,i*.847,2.29,1.29);
    windowArch(wg,i%2===0 ? .393 : .266,i%2===0 ? .965 : .781);
    if(i%2===0)flowerBox(hall,i*.847,2.211,1.416,.617,random);
  }
  for(const side of [-1,1]) {
    const pitch=group(hall,0,3.617,side*1.56,side===1?0:PI);
    const roof=group(pitch,0,0,0);
    roof.rotation.x=-.852;
    box(roof,0,1.036,-.026,5.024,2.116,.125,0x23232a);
    panels(roof,random,5.015,2.063,12,.23,stoneRoof,(x,y,d)=>[x-2.507,y,.038+d],{roof:true,push:.036,gap:.008});
    for(const x of [-2.451,2.451])box(roof,x,1.036,.089,.065,2.174,.079,0x745337);
    box(pitch,0,-.031,.004,5.095,.095,.153,0x47382d);
    for(let j=-9;j<=9;j++)box(pitch,j*.257,-.073,-.041,.074,.142,.156,0x9b815c);
  }
  box(hall,0,4.997,0,4.793,.087,.152,0x775332);
  for(const idx of [-1,0,1]) {
    const gable=group(hall,idx*1.287,3.796,1.457);
    gable.scale.setScalar(idx===0 ? 1.05 : .827);
    poly(gable,[[-.449,0],[.449,0],[.449,.652],[0,1.064],[-.449,.652]],.705,ivory,-.698);
    for(const side of [-1,1]) {
      const trim=box(gable,side*.236,.862,-.32,.77,.136,.894,navy);
      trim.rotation.z=side*-.773;
      const edge=box(gable,side*.236,.872,.133,.79,.079,.059,bright);
      edge.rotation.z=side*-.773;
      edge.material=mat(0x8b6036);
      for(let j=0;j<5;j++) {
        const tile=box(gable,side*(.058+j*.109),1.137-j*.104,-.325,.18,.039,.867,slate[j%5]);
        tile.rotation.z=-side*.773;
      }
      box(gable,side*.365,.329,.016,.072,.678,.076,0x684830);
    }
    if(idx===0) {
      astronomicalClock(gable)
    } else windowArch(group(gable,0,.036,.03),.422,.662,pane);
    ball(gable,0,1.132,.104,.056,.068,.056,gold);
    needle(gable,0,1.112,.094,idx===0?.461:.339)
    for(const s of [-1,1]){
      beam(gable,[0,1.159,.163],[s*.508,.648,.163],.033,.04,giltEdge)
      for(let i=0;i<4;i++)gemstone(gable,s*(.097+.112*i),1.11-i*.111,.165,.049,bright)
    }
  }
  // Each tower has its own mason's marks, so rebuilding one wing never
  // rerolls the hall, gardens, clock face or masonry of a completed wing.
  const mason=wing=>rng(seed+'-keep-'+wing)
  const height=[5.24,5.8,6.12,6.84][era]+random()*.26
  roundTower(p,-.1+random()*.167,-.762,.953,height,[0,0,2.27,2.79][era]*steepness,mason('crown'),true,stoneRoof);
  for(const s of [-1,1]){
    const x=s<0?-2.388:2.256,z=s<0?-1.116:-1.197
    const lead=s===sideTower
    const h=(lead?[3.86,4.89,4.89,5.57]:[3.08,3.84,4.72,4.72])[era]+random()*.313
    const roof=era>=(lead?1:2)?(lead?2.26:1.88)*steepness:0
    roundTower(p,x,z,s<0?.779:.757,h,roof,mason('rear'+s),lead&&era>0,stoneRoof)
    if(era===(lead?0:1))masonsCrane(p,x,h+.144,z,s,.93)
  }
  if(era===3){
    for(const s of [-1,1]){
      // The side chapels extend out of the ridge in the final campaign.
      const bay=group(hall,s*1.666,4.387,-.082)
      cyl(bay,0,.371,0,.347,.389,.819,ashlar,8)
      const turret=group(bay,0,.706,0)
      turret.scale.setScalar(.465)
      raisedLantern(turret,0,.819,2.76,verdigris)
    }
  }
  const oriel=group(p,sideTower*1.192,2.734+random()*.364,-.394);
  cyl(oriel,0,.47,0,.51,.17,.89,ashlar,10);
  cyl(oriel,0,1.24,0,.49,.49,1.04,ivory,10);
  cyl(oriel,0,1.76,0,.57,.51,.125,cream,10);
  sides(oriel,5,.46,.93,face=>windowArch(face,.235,.605));
  spire(oriel,1.87,.602,1.411*steepness,stoneRoof,10,6);
  // Curtain walls and projecting bastions.
  for(const side of [-1,1]) {
    const wall=group(p,side*1.89,0,1.73);
    box(wall,0,.98,0,2.1,1.90,.53,wallJoint);
    facade(wall,random,2.097,1.81,.266,.032,offwhite,.146);
    facade(wall,random,2.10,.537,.341,.002,limestone,.137);
    box(wall,0,.28,0,2.1,.54,.68,ashlar);
    box(wall,0,.58,0,2.13,.112,.71,cream);
    box(wall,0,1.86,0,2.20,.19,.7,ashlar);
    for(let j=0;j<6;j++) {
      const x=(j-2.5)*.346;
      box(wall,x,2.057,0,.221,.29,.475,ivory);
      box(wall,x,2.201,0,.234,.052,.5,cream);
      box(wall,x,1.766,.314,.133,.235,.152,ashlar);
    }
    banner(wall,-side*.271,1.91,.394,.613,1.286,standards);
    // The parapet carries a narrow sash and a gilt rosette at each corner.
    box(wall,0,1.942,.357,2.096,.052,.056,oldGilt);
    for(const dx of [-.772,0,.772])gemstone(wall,dx,1.919,.383,.066,giltEdge);
    smallVine(wall,side*.162,1.843,.353,1.482,random,.135);
    box(p,side*2.88,.926,.105,.39,1.84,3.22,ivory);
    box(p,side*2.88,1.806,.105,.52,.21,3.22,ashlar);
    for(let j=0;j<8;j++) box(p,side*2.88,1.994,j*.418-1.36,.445,.295,.279,cream);
  }
  for(const s of [-1,1]){
    const h=[2.379,2.969,3.332,3.636][era]+random()*.187
    const roof=era===3||era===2&&sideTower!==s
    roundTower(p,s*2.888,1.38,s<0?.687:.703,h,roof?1.775*steepness:0,mason('front'+s),era===3,stoneRoof)
    if(era===3)banner(p,s*2.888,h-.538,2.075,.394,1.774,standards)
  }
  // Barbican, gilded oak doors, key stone and parapet.
  const gate=group(p,0,0,1.635);
  box(gate,0,1.321,0,2.17,2.60,1.264,wallJoint);
  facade(gate,random,2.17,2.515,.633,.006,limestone,.143);
  box(gate,0,2.46,0,2.32,.22,1.42,ashlar);
  box(gate,0,2.635,0,2.43,.15,1.48,cream);
  box(gate,0,2.705,0,2.12,.036,1.14,base);
  for(let i=0;i<7;i++) {
    const x=(i-3)*.343;
    box(gate,x,2.823,.578,.204,.274,.31,ivory);
    box(gate,x,2.952,.578,.226,.053,.344,cream);
    box(gate,x,2.355,.694,.118,.195,.189,ashlar);
    box(gate,x,2.302,.695,.106,.074,.168,base);
  }
  for(const side of [-1,1]) {
    box(gate,side*1.02,2.856,-.04,.31,.345,.32,cream);
    box(gate,side*1.02,2.856,-.53,.31,.345,.32,cream);
    for(let i=0;i<6;i++) box(gate,side*.958,.203+i*.382,.607,.235,.353,.225,i%2 ? ivory:ashlar);
  }
  doorway(group(gate,0,.195,.632),1.251,1.862,true);
  for(const s of [-1,1]){
    sconce(gate,.935*s,1.37,.788,1.14);
    if(era>=1)pinnacle(gate,1.041*s,2.624,.496,.714,stoneRoof,pane)
    box(gate,s*1.042,2.549,.487,.377,.19,.488,ashlar)
    box(gate,s*1.042,2.589,.483,.417,.093,.529,cream)
    for(const side of [-1,1]){
      box(gate,.961*s+.067*side,1.036,.778,.042,1.592,.059,cream)
    }
    box(gate,.961*s,2.094,.777,.214,.107,.095,bright);
    box(gate,.961*s,2.225,.778,.214,.15,.092,ashlar);
    smallVine(gate,s*1.027,1.186,.744,.982,random,.139);
  }
  stairs(gate,1.41,.173,3,.07,.80);
  const crest=group(gate,0,2.451,.807);
  crest.scale.setScalar(.606);
  ball(crest,0,0,0,.30,.30,.105,bright,1);
  ball(crest,0,0,.053,.238,.238,.091,ruby,1);
  star(crest,0,0,.142,.213,gold);
  // Garden at the castle's foundation.
  for(const s of [-1,1]) {
    cypress(p,3.43*s,-.14,2.13+random()*.47,.47);
    cypress(p,3.51*s,.59,1.53+random()*.27,.325);
    for(let j=0;j<5;j++) {
      const x=s*(1.183+j*.545),z=2.072+random()*.19;
      shrub(p,x,0,z,.242+random()*.209,random, [0x2d4c1b,0x436128,0x62772d,0x788836]);
      if(j===0||j===3) flowerBox(p,x,.171,z+.091,.435,random);
      for(let k=0;k<7;k++) {
        const leaf=ball(p,x+random()*.38-.185,.251+random()*.24,z+random()*.213,.082,.123,.102,colorOf([0x405025,0x61772b,0x56622b,0x627833],random));
        leaf.rotation.z=random()*.93-.46;
        if(k%2===0)ball(p,leaf.position.x,leaf.position.y+.089,leaf.position.z,.043,.041,.039,colorOf([0xa53458,0xe890a7,0xe7cb9e],random));
      }
    }
    smallVine(p,s*2.596,1.72,1.989,1.46,random,.206);
    smallVine(p,s*3.218,1.397,1.943,1.17,random,.157);
  }
  if(level>1||era===3) {
    flag(p,-1.041,4.034,2.131,.558,1);
    flag(p,1.041,4.034,2.131,.558,3);
  }
}

export function makeLandmark(type, seed = 42, level = 1, era = 2) {
  const root = new THREE.Group();
  root.name = type;
  const random = rng(String(seed)+type);
  if(type==='castle') castle(root,random,level,era,seed);
  else if(type==='wizard') wizard(root,random,level,seed,era);
  else if(type==='chapel') chapel(root,random,level,era);
  else if(type==='ruins') ruins(root,random,level,era);
  return root;
}

const lavender = 0x9b8682, moonstone = 0x8e7d6d, obsidian = 0x393241;
const spellglass = mat(0x83e2e3,0x22a9c5), violetGem = mat(0xb26edb,0x7f32b4);
// An additive halo with a radial falloff, built in memory for offline use.
let haloMap;
function halo(p,x,y,z,size,c) {
  if(!haloMap) {
    const n=64, pixels=new Uint8Array(n*n*4);
    for(let j=0;j<n;j++) for(let i=0;i<n;i++) {
      const a=1-Math.min(1,Math.hypot(i-31.5,j-31.5)/31.5);
      pixels.set([255,255,255,Math.round(212*a*a)],4*(i+j*n));
    }
    haloMap=new THREE.DataTexture(pixels,n,n,THREE.RGBAFormat);
    haloMap.magFilter=THREE.LinearFilter;
    haloMap.needsUpdate=true;
  }
  const m=new THREE.SpriteMaterial({map:haloMap, color:c, depthWrite:false, blending:THREE.AdditiveBlending, transparent:true});
  const glow=mount(p,new THREE.Sprite(m),x,y,z);
  glow.scale.set(size,size,1);
  return glow;
}
function crystal(p,x,y,z,r,h,col,cap) {
  const g=group(p,x,y,z);
  cyl(g,0,-.02*h,0,r,r*.82,h*.52,col,6,true);
  cyl(g,0,.337*h,0,.002,r,h*.235,cap,6,true);
  cyl(g,0,-.389*h,0,r*.82,.003,h*.224,col,6,true);
  return g;
}
function amethyst(p,x,z,s,random) {
  const g=group(p,x,0,z,random()*TAU);
  const tone=mat(0x9a44d6,0x4e12a7);
  for(let i=-1;i<=1;i++) {
    const h=(i===0? .84 : .52+random()*.12)*s;
    crystal(g,i*.163*s,h*.425,0,.144*s,h,tone,violetGem).rotation.z=-i*.34;
  }
}
function wizard(p,random,level,seed,era) {
  const shaft=group(p,0,0,-.112);
  const roof=colorOf([plum,plum,[0x543d66,0x4b364e,0x704269,0x54466a,0x65455e,0x654366],duskSlate],random);
  const orientation=random()<.5?-1:1;
  const upperTrim=colorOf([0x553f29,0x655443,0x64483b],random);
  const obsidianGlass=colorOf([seaGlass,violetGem,pane,pane],random);
  cyl(shaft,0,.19,0,1.13,1.25,.38,0x7d6f89,12);
  cyl(shaft,0,.453,0,1.08,1.21,.16,lavender,12);
  cyl(shaft,0,1.394,0,.77,1.089,1.86,moonstone,12);
  cyl(shaft,0,2.167,0,.891,.86,.16,obsidian);
  cyl(shaft,0,2.252,0,.897,.905,.047,bright);
  cyl(shaft,0,2.422,0,1.19,.854,.33,lavender);
  cyl(shaft,0,2.60,0,1.267,1.197,.15,obsidian);
  cyl(shaft,0,2.693,0,1.255,1.263,.05,bright);
  dressedDrum(shaft,random,1.25,1.13,0,.381,12,roughStone,.137);
  dressedDrum(shaft,random,1.083,.799,.492,1.606,12,limestone,.139);
  dressedDrum(shaft,random,.906,1.173,2.292,.264,12,roughStone,.141);
  for(const side of [-1,1]){
    const vine=radial(shaft,side*.792,.817,1.844);
    vine.rotation.x=-.164;
    smallVine(vine,0,0,.014,1.366+random()*.261,random,.197);
    smallVine(vine,side*.137,-.07,-.016,.851+random()*.456,random,.132);
  }
  sides(shaft,12,1.003,2.36,(bracket,i)=>{
    box(bracket,0,.041,-.034,.128,.594,.126,obsidian).rotation.x=.73;
    ball(bracket,0,.214,.155,.064,.074,.068,bright);
    if (i%3===0 && i!==0) {
      const w=radial(shaft,i*PI/6,.953,.974);
      w.rotation.x=-.165;
      windowArch(w,.319,.871,pane);
    }
  });
  const door=group(shaft,0,.21,1.036);
  doorway(door,.749,1.445);
  stairs(shaft,.92,.166,3,.075,1.235,lavender);
  const porch=group(shaft,0,1.995,1.047);
  for(const side of [-1,1]) {
    box(porch,.52*side,-.892,.123,.082,1.51,.086,obsidian);
    box(porch,.52*side,-.147,.123,.129,.15,.122,bright);
    const post=group(porch,.674*side,-.613,-.138);
    box(post,0,.32,.052,.045,.241,.047,obsidian);
    box(post,0,.403,.058,.104,.052,.189,bright);
    gemstone(post,0,.16,.074,.152,spellglass);
  }
  const visor=box(porch,0,0,-.02,1.387,.083,.876,roof[1]);
  visor.rotation.x=.273;
  const shade=group(porch,0,-.108,.410);
  shade.rotation.x=-1.285;
  panels(shade,random,1.424,.867,6,.186,roof,(a,b,d)=>[a-.712,b,d+.046],{roof:true,push:.043});
  box(porch,0,-.113,.397,1.436,.075,.066,upperTrim);
  sconce(shaft,-.577,1.153,.894,.868);
  sconce(shaft,.577,1.153,.894,.868);
  for(let j=-2;j<=2;j++) gemstone(porch,j*.274,-.181,.405,j===0 ? .147 : .068,j===0?violetGem:gold);
  // A luminous bay with a brass observation rail.
  cyl(shaft,0,3.20,0,1.036,1.098,1.04,wallJoint,12);
  dressedDrum(shaft,random,1.093,1.037,2.715,.908,12,offwhite,.138);
  sides(shaft,12,1.069,2.743,(w,i)=>{
    const patron=i%4===2?obsidianGlass:pane;
    windowArch(w,.305,.798,patron,true);
    box(w,.258,.46,.006,.067,.94,.078,upperTrim);
    box(w,.258,.021,.031,.112,.135,.117,ashlar);
    box(w,.258,.825,.031,.098,.137,.112,ashlar);
    box(w,.258,.083,.197,.04,.28,.045,bright);
    ball(w,.258,.25,.197,.051,.049,.052,gold);
  });
  cyl(shaft,0,2.955,0,1.273,1.273,.056,bright,12,true);
  cyl(shaft,0,3.609,0,1.181,1.108,.10,obsidian);
  cyl(shaft,0,3.711,0,1.349,1.19,.123,bright);
  const brim=1.414+random()*.115
  const cap=spire(shaft,3.809,brim,1.674,roof,12,6,false);
  // Three miniature observatories break out through the sweeping roof.
  // Every hood has a lens beneath a hammered bezel and a tapered ridge.
  for(let i=0;i<6;i++){
    const b=group(cap,0,0,0,i*PI/3+PI/6)
    let foot=[0,0,brim*1.034]
    for(let k=1;k<=7;k++){
      const u=k/7, e=[0,u*1.674,brim*(.049+.985*(1-u)**1.29)]
      beam(b,foot,e,.027,.029,gold)
      foot=e
    }
    if(i%2===0)continue
    const hood=group(cap,0,0,0,i*PI/3-PI/6)
    cyl(hood,0,.43,.922,.226,.235,.41,obsidian,8)
    cyl(hood,0,.66,.922,.258,.226,.063,bright,8)
    cyl(hood,0,.896,.922,.032,.278,.431,roof[2],8)
    needle(hood,0,1.061,.922,.313)
    ring(hood,0,.486,1.14,.131,.026,bright,14)
    ball(hood,0,.486,1.129,.114,.114,.059,seaGlass)
    star(hood,0,.486,1.198,.097,bright)
  }
  // Stars along the hat's brim.
  for(let i=0;i<12;i++) {
    const fg=radial(cap,i*PI/6,1.371,-.039);
    star(fg,0,-.014,.034,.072,bright);
    const applique=radial(cap,i*PI/6,.969,.46);
    applique.rotation.x=-.85;
    star(applique,0,0,.015,.077,i%2===0?bright:0x9d7896);
    if(i%2===1) {
      box(fg,0,-.08,.054,.012,.167,.012,upperTrim);
      gemstone(fg,0,-.166,.054,.063,bright);
    }
  }
  cyl(shaft,0,4.351,0,.912,.953,.048,bright,12,true);
  cyl(shaft,0,5.306,0,.171,.167,.397,0x5e4e32,8);
  cyl(shaft,0,5.445,0,.224,.088,.183,bright,8);
  cyl(shaft,0,5.565,0,.273,.204,.09,obsidian,8);
  starfallOrrery(shaft,seed)
  // Overgrown alchemist's garden, with a brass telescope in the grass.
  for(const s of [-1,1]) {
    shrub(p,s*1.267,0,.268,.492,random,[0x2e6a50,0x569446,0x739846,0xa9c758]);
    amethyst(p,s*1.16,.748,.548,random);
    flowerBox(p,s*.859,.227,1.243,.475,random);
    shrub(p,s*.86,0,1.132,.315,random);
    amethyst(p,s*1.474,-.493,.65,random);
  }
  const scope=group(p,-orientation*1.452,0,.699,-orientation*(.905+random()*.384));
  for(let i=0;i<3;i++) {
    const a=TAU*i/3;
    beam(scope,[.285*Math.sin(a),0,.285*Math.cos(a)],[0,.796,0],.048,.047,wood);
  }
  const tube=group(scope,0,.825,0);
  tube.rotation.x=.974;
  cyl(tube,0,0,0,.134,.07,.632,bright,8);
  cyl(tube,0,.282,0,.145,.139,.076,obsidian,8);
  cyl(tube,0,.326,0,.121,.121,.025,seaGlass,8);
  cyl(tube,0,-.337,0,.066,.066,.162,obsidian,8);
  if(level>1) amethyst(p,-1.126,-1.07,1.27,random);
  // Apprentices build a little reading room, then its upper observatory
  // and finally a second, bridged instrument tower behind the star engine.
  if(era>0) {
    const loft=group(shaft,1.246*orientation,0,-.749);
    const h=era===1?1.919:3.144
    cyl(loft,0,h/2,0,.398,.534,h,wallJoint,8);
    dressedDrum(loft,random,.535,.399,0,h,8,roughStone,.143);
    for(const s of [0,orientation*PI/2,PI])windowArch(radial(loft,s,.46,.698),.273,.741,pane);
    if(era===1)spire(loft,h,.635,.947,roof,8,5);
    else{
      crownBalcony(loft,h-.535,.469)
      const dome=group(loft,0,h-.169,0)
      dome.scale.setScalar(.648)
      raisedLantern(dome,0,.823,2.323,roof)
    }
  }
  if(era>=3) {
    const bridge=group(shaft,0,2.53,-.891)
    box(bridge,0,0,0,2.837,.165,.563,obsidian)
    for(let i=-6;i<=6;i++){
      box(bridge,i*.222,.237,-.258,.043,.398,.04,upperTrim)
      gemstone(bridge,i*.222,.482,-.258,.045,seaGlass)
    }
    box(bridge,0,.427,-.258,2.846,.045,.051,bright)
    const wing=group(shaft,-1.348*orientation,0,-.969)
    cyl(wing,0,1.693,0,.436,.618,3.388,wallJoint,10)
    dressedDrum(wing,random,.616,.44,0,3.337,10,limestone,.172)
    for(let i=0;i<5;i++)windowArch(radial(wing,i*TAU/5,.492,1.312),.228,.855,seaGlass)
    crownBalcony(wing,3.267,.523)
    const lens=group(wing,0,3.996,0)
    cyl(wing,0,3.656,0,.093,.179,.573,bright,8)
    for(let i=0;i<3;i++){
      const pivot=group(lens,0,0,0,PI*i/3)
      pivot.rotation.x=.328*i
      ring(pivot,0,0,0,.429+.061*i,.027,i===0?bright:oldGilt,22)
    }
    gemstone(lens,0,0,0,.31,seaGlass)
    animate(lens,t=>lens.rotation.y=t*.325)
  }
}

const verdigris=[0x2b504c,0x365952,0x39675e,0x456e64,0x507563,0x476d64];
const rose = mat(0xd7453c,0xb82e24);
function chapel(p,random,level,era) {
  const nave=group(p,.18,0,-.136);
  const stone=0xb29979, timber=0x543825;
  const copper=colorOf([verdigris,verdigris,[0x385355,0x365958,0x456365,0x3a625d,0x47665f,0x476453],lakeSlate],random);
  const belfryDepth=-.902+random()*.596;
  const panes=random()<.48?12:10;
  box(nave,0,.19,0,2.68,.37,3.058,base);
  box(nave,0,.415,0,2.614,.128,3.002,ashlar);
  box(nave,0,1.286,0,2.405,1.771,2.826,wallJoint);
  poly(nave,[[-1.205,2.138],[1.205,2.138],[0,3.686]],2.826,wallJoint,-1.413);
  for(const side of [-1,1]) {
    const face=group(nave,0,0,0,side===1?0:PI);
    facade(face,random,2.405,1.748,1.416,.413,offwhite,.137);
    panels(face,random,2.418,1.541,11,.247,limestone,(a,b,d)=>[(a-1.209)*(1-b/1.551),2.154+b,1.415+d]);
    const wall=group(nave,0,0,0,side*PI/2);
    facade(wall,random,2.826,1.759,1.204,.406,offwhite,.148);
    smallVine(wall,.874,1.867,1.24,1.554,random,.108);
  }
  for(const side of [-1,1]) {
    box(nave,side*1.204,2.097,0,.227,.166,2.984,wood);
    for(let k=0;k<4;k++){
      const z=(k-1.5)*.883;
      const pier=group(nave,side*1.237,0,z);
      box(pier,0,1.047,0,.242,2.04,.20,ashlar);
      box(pier,0,.36,0,.37,.67,.318,stone);
      box(pier,0,.704,0,.344,.101,.289,cream);
      box(pier,0,1.936,0,.356,.129,.262,cream);
      const cap=box(pier,side*.062,1.762,0,.20,.34,.21,stone);
      cap.rotation.z=.321*side;
      if(k!==3){
        const win=group(nave,1.21*side,.687,z+.44,side*PI/2);
        windowArch(win,.435,1.155,pane);
        arch(win,.13,.40,0,pane,.071,.176);
        box(win,0,.403,.088,.030,.442,.038,bright);
      }
    }
    const slope=group(nave,0,3.805,0);
    slope.rotation.z=-side*.904;
    box(slope,side*1.156,.087,0,2.389,.109,3.337,0x26332c);
    panels(slope,random,3.315,2.367,13,.217,copper,
      (a,b,d)=>[(2.334-b)*side,.144+d,(1.658-a)*side],{roof:true,push:.033,gap:.011});
    for(let k=-4;k<=4;k++)box(slope,side*1.156,.183,k*.389,2.353,.023,.027,0x33483d);
    for(const front of [-1,1]) {
      box(slope,side*1.126,.126,1.662*front,2.432,.224,.131,timber);
      box(slope,side*1.125,.145,1.738*front,2.448,.058,.038,0xb88643);
    }
    box(slope,side*2.293,.131,0,.081,.171,3.39,0x604534);
  }
  const ridge=cyl(nave,0,4.031,0,.065,.071,3.536,0x95774f,8);
  ridge.rotation.x=PI/2;
  // Tracery and tiny colored panes set into the rose window.
  const front=group(nave,0,0,1.427);
  const roseWindow=group(front,0,2.567,0);
  const backing=cyl(roseWindow,0,0,.049,.531,.531,.13,timber,28);
  backing.rotation.x=PI/2;
  ring(roseWindow,0,0,.124,.537,.06,ashlar,28);
  ring(roseWindow,0,0,.174,.456,.039,bright,28);
  for(let i=0;i<panes;i++){
    const angle=TAU*i/panes;
    const petal=ball(roseWindow,.299*Math.sin(angle),.299*Math.cos(angle),.145,.069,.141,.037,i%2===0?rose:seaGlass,1);
    petal.rotation.z=-angle;
    const mid=angle+PI/panes;
    const bead=ball(roseWindow,.359*Math.sin(mid),.359*Math.cos(mid),.151,.034,.053,.028,i%2?pane:seaGlass);
    bead.rotation.z=-mid;
    beam(roseWindow,[.145*Math.sin(mid),.145*Math.cos(mid),.176],[.434*Math.sin(mid),.434*Math.cos(mid),.176],.013,.018,0xa9773b);
  }
  ball(roseWindow,0,0,.175,.157,.157,.05,pane,1);
  ring(roseWindow,0,0,.189,.154,.021,gold,16);
  star(roseWindow,0,0,.226,.117,cream);
  doorway(group(front,0,.198,0),.91,1.453,true);
  stairs(front,1.12,.152,3,.071,.121,stone);
  for(const s of [-1,1]) {
    const col=group(front,.881*s,.74,.019);
    windowArch(col,.207,.817,pane,true);
    sconce(front,.671*s,.751,.183,.661);
    smallVine(front,1.095*s,1.745,.107,.9+random()*.503,random,.102);
    flowerBox(front,s*.931,.446,.079,.337,random);
  }
  // The dawn emblem catches the light above the nave.
  const sun=group(nave,0,4.327,1.331);
  cyl(sun,0,-.131,0,.036,.055,.454,bright,7);
  ring(sun,0,.018,0,.196,.033,gold);
  star(sun,0,.018,-.017,.276,gold);
  ball(sun,0,.018,.028,.082,.082,.058,pane);
  // Four buttress caps, and the stepped bronze crest along the roof ridge.
  for(const s of [-1,1]){
    pinnacle(nave,s*1.274,1.932,1.504,.649,copper,seaGlass,true)
    pinnacle(nave,s*1.274,1.932,-1.456,.552,copper,seaGlass)
    box(nave,s*1.279,1.139,1.481,.18,1.711,.202,ivory)
    box(nave,s*1.279,1.76,1.488,.247,.158,.293,ashlar)
    for(const t of [-1,1])beam(nave,[0,4.027,1.745*t],[s*1.437,2.177,1.745*t],.041,.051,giltEdge)
    for(let k=0;k<7;k++){
      const step=k*.182+.078
      gemstone(nave,s*step,4.002-step*1.28,1.761,.09,bright)
    }
  }
  for(let i=-5;i<=4;i++){
    const z=.289*i
    const b=group(nave,0,4.015,z,PI/2)
    ring(b,0,.108,0,.117,.019,bright,8)
    gemstone(b,0,.25,0,.093,giltEdge)
  }
  // A small freestanding belfry with an oscillating cast-brass bell.
  const bellhouse=group(p,-1.055,0,belfryDepth);
  if(era===0)bellhouse.scale.set(.87,.708,.87)
  box(bellhouse,0,1.598,0,1.152,3.205,1.168,wallJoint);
  for(let j=0;j<4;j++){
    const face=group(bellhouse,0,0,0,j*PI/2);
    facade(face,random,j%2?1.165:1.153,3.121,j%2 ? .576 : .585,0,limestone,.152);
    if(j!==1)windowArch(group(face,0,2.156,.597),.213,.656,pane);
  }
  smallVine(bellhouse,-.389,3.032,.637,1.763+random()*.657,random,.159);
  for(let j=0;j<5;j++) {
    for(const s of [-1,1]){
      box(bellhouse,s*.523,.348+j*.594,.533,.202,.254,.187,ashlar);
      box(bellhouse,s*.523,.348+j*.594,-.533,.202,.254,.187,ashlar);
    }
  }
  box(bellhouse,0,3.135,0,1.283,.211,1.28,ashlar);
  box(bellhouse,0,3.232,0,1.378,.103,1.382,cream);
  for(const x of [-1,1])for(const z of [-1,1]) {
    const post=group(bellhouse,x*.471,3.278,z*.471);
    box(post,0,.441,0,.174,.912,.174,ashlar);
    box(post,0,.101,0,.236,.186,.231,ivory);
    box(post,0,.821,0,.244,.207,.241,cream);
  }
  box(bellhouse,0,4.198,0,1.326,.176,1.329,timber);
  box(bellhouse,0,4.298,0,1.383,.116,1.38,bright);
  const bell=group(bellhouse,0,4.084,0);
  cyl(bell,0,-.137,0,.046,.049,.263,timber,6);
  cyl(bell,0,-.35,0,.144,.241,.357,bright,12);
  cyl(bell,0,-.555,0,.229,.296,.121,gold,12);
  cyl(bell,0,-.63,0,.313,.306,.073,0xe7962f,12);
  ball(bell,0,-.684,0,.085,.112,.082,timber);
  animate(bell,t=>bell.rotation.z=Math.sin(2.17*t)*.144);
  const steeple=[.584,1.094,2.168,2.467][era]+.322*random();
  const lantern=group(bellhouse,0,4.31,0)
  spire(lantern,.081,.938,steeple,era?copper:slate,12,era>=2?9:4)
  if(era>=1)crownRoof(lantern,.081,.938,steeple,true)
  for(let j=0;j<4;j++){
    const b=radial(bellhouse,j*PI/2,.521,3.736)
    ogee(b,0,-.221,.066,.372,.067,cream)
    ogee(b,0,-.173,.065,.392,.027,bright)
    const k=radial(bellhouse,j*PI/2+PI/4,.841,4.169)
    if(era>=2)pinnacle(k,0,0,0,.574,copper,seaGlass,true)
  }
  if(era===3){
    const choir=group(p,1.338,0,belfryDepth-.197)
    cyl(choir,0,1.853,0,.533,.652,3.706,wallJoint,10)
    dressedDrum(choir,rng(belfryDepth),.653,.537,0,3.699,10,offwhite,.146)
    for(let i=0;i<5;i++)windowArch(radial(choir,i*TAU/5,.586,1.214),.241,.854,rose)
    const lantern=group(choir,0,3.589,0)
    lantern.scale.setScalar(.712)
    raisedLantern(lantern,0,.818,2.634,copper)
  }
  for(const s of [-1,1]) {
    const x=s===1?1.778:-1.44;
    cypress(p,x,.342,1.97+random()*.59,.312);
    for(let j=0;j<3;j++) {
      const xx=x-.11*s*j;
      shrub(p,xx,0,.761+j*.351,.28+.073*random(),random);
      for(let k=0;k<3;k++) {
        ball(p,xx+random()*.269-.126,.314+random()*.127,.767+j*.35+random()*.112,.067,.061,.071,k%2?0xf55464:0xf8d75a);
      }
    }
    if(level>1||era===3) banner(front,s*.892,2.196,.205,.312,.61,0x237570);
  }
}

const coolStone=[0x72695f,0x786f64,0x8a8173,0x9c9383,0xa19787,0xac9e88];
const moss=[0x293e21,0x394f29,0x536628,0x6e792e,0x939435];
const runeStone=0x3a4944, linework=mat(0x56bfa7,0x0f8478);
function rune(p,x,y,z,s,kind=0) {
  const g=group(p,x,y,z);
  g.scale.setScalar(s);
  switch(kind%4) {
    case 0:
      beam(g,[0,-.47,0],[0,.47,0],.097,.037,linework);
      beam(g,[-.33,.32,0],[0,0,0],.096,.04,linework);
      beam(g,[.33,.32,0],[0,0,0],.096,.04,linework);
      break;
    case 1:
      for(const a of [-1,1]) for(const b of [-1,1]) beam(g,[0,a*.45,0],[b*.274,0,0],.083,.041,linework);
      break;
    case 2:
      beam(g,[-.213,-.40,0],[.242,.39,0],.102,.041,linework);
      beam(g,[.22,.382,0],[-.194,.30,0],.102,.039,linework);
      beam(g,[-.195,-.426,0],[.237,-.291,0],.102,.044,linework);
      break;
    default:
      beam(g,[0,-.441,0],[0,.409,0],.098,.043,linework);
      beam(g,[-.239,.231,0],[.26,.202,0],.101,.039,linework);
      beam(g,[-.246,-.038,0],[.263,-.077,0],.096,.041,linework);
  }
}
function ivy(p,x,y,z,length,random) {
  smallVine(p,x,y,z,length,random,.192);
  smallVine(p,x+.061,y-.031,z+.014,length*.758,random,.124);
  for(let i=0;i<Math.ceil(length*8);i++) {
    const r=.09+random()*.054;
    const cushion=ball(p,x+(random()-.5)*.256,y-i*.111,z-.039,r,r*.93,r*.713,moss[Math.floor(random()*4)]);
    cushion.rotation.z=random()-.5;
  }
}
function sideArcade(p,side,baseY,bayLength,intact,random) {
  const x0=-.127+side*1.327, z0=-1.079+side*.093;
  const x1=side*2.033, z1=bayLength;
  const span=Math.hypot(x1-x0,z1-z0),yaw=Math.atan2(z0-z1,x1-x0);
  const g=group(p,(x0+x1)*.5,baseY,(z0+z1)*.5,yaw);
  const half=span*.5, crown=1.018+random()*.334;
  const spring=(t,r)=>[Math.cos(t)*(half+r),Math.sin(t)*(crown+r)*(1-.12*Math.abs(Math.cos(t)))];
  const segments=12;
  for(let j=0;j<segments;j++){
    if(!intact&&j>1&&j<segments-2)continue;
    const a=j*PI/segments+.009,b=(j+1)*PI/segments-.006;
    const r=.171+random()*.085;
    poly(g,[spring(a,-.128),spring(b,-.128),spring(b,r),spring(a,r)],.387,colorOf(roughStone,random),-.193);
    for(const s of [-1,1]){
      beam(g,[...spring(a,-.075),.211*s],[...spring(b,-.075),.211*s],.065,.044,limestone[2]);
      beam(g,[...spring(a,.092),.209*s],[...spring(b,.092),.209*s],.051,.053,roughStone[1]);
    }
    if(j%2===1||random()>.48){
      const [x,y]=spring((a+b)/2,r);
      const tuft=ball(g,x,y,0,.226,.087,.249,colorOf(moss,random));
      tuft.rotation.z=(a+b)/2-PI/2;
      if(random()>.46)smallVine(g,x,y,side*.219,.231+random()*.663,random,.126);
    }
  }
  if(intact) {
    const f=group(g,0,crown+.019,0);
    ring(f,0,0,.008,.17,.051,0xafa083,18);
    gemstone(f,0,.031,.067,.119,0x947a4f);
  }
}
function sacredCircle(p,y,r,tube,c) {
  const m=ring(p,0,y,0,r,tube,c,40);
  m.rotation.x=-PI/2;
  return m;
}
function ruins(p,random,level,era) {
  const stone=()=>coolStone[1+Math.floor(random()*5)];
  const arcade=random()<.5?-1:1, shape=random();
  const leafFactor=1+random()*.31;
  const court=group(p,0,0,-.025);
  // A broken avenue leads to the sigil, set into a raised two-tier plinth.
  cyl(court,0,.082,0,1.934,1.974,.179,coolStone[0],18);
  cyl(court,0,.193,0,1.612,1.691,.156,coolStone[1],18);
  cyl(court,0,.278,0,1.452,1.518,.116,runeStone,18);
  const disc=group(court,0,.344,0);
  sides(court,18,1.765,.187,(b,i)=>{
    if(i===5||i===13||i===1) return;
    const block=box(b,0,0,0,.571,.132,.425,stone());
    block.rotation.y=(random()-.5)*.11;
    if(i%5===1) ball(b,0,.071,0,.31,.059,.269,moss[i%3+1]);
  });
  sacredCircle(disc,0,1.317,.016,linework);
  sacredCircle(disc,.019,1.411,.037,roughStone[4]);
  sacredCircle(disc,.016,.994,.044,roughStone[2]);
  cyl(disc,0,.007,0,.79,.811,.049,mat(0x266f67,0x0a685b),28);
  for(let i=0;i<22;i++) {
    const b=radial(disc,i*TAU/22,.892,.052+random()*.023);
    box(b,0,0,0,.242,.143,.178,stone());
    if(random()>.7)ball(b,0,.078,.038,.109,.039,.119,moss[2]);
  }
  sacredCircle(disc,0,1.077,.016,0xa9b7ab);
  sacredCircle(disc,.046,.66,.011,linework);
  sides(disc,12,1.193,.005,(r,i)=>{
    r.rotation.x=-PI/2;
    rune(r,0,0,0,.164,i);
  });
  for(let i=0;i<3;i++) {
    const a=i*TAU/3;
    const b=(i+1)*TAU/3;
    beam(disc,[.757*Math.sin(a),.049,.757*Math.cos(a)],[.757*Math.sin(b),.049,.757*Math.cos(b)],.015,.016,linework);
  }
  stairs(p,1.158,.264,3,.076,1.583,coolStone[3]);
  // The last standing moon arch, with chipped voussoirs and a glowing keystone.
  const gate=group(p,-.127,0,-1.079,-.071);
  for(const side of [-1,1]) {
    const pier=group(gate,1.327*side,0,0);
    box(pier,0,.275,0,.996,.528,.994,coolStone[1]);
    box(pier,0,.56,0,.925,.163,.917,coolStone[4]);
    for(let i=0;i<5;i++) {
      const base=box(pier,(random()-.5)*.062,.817+.359*i,0,.646+random()*.071,.354,.724,stone());
      base.rotation.y=(random()-.5)*.087;
    }
    box(pier,0,2.406,0,.813,.188,.786,coolStone[0]);
    box(pier,0,2.542,0,.912,.163,.892,coolStone[4]);
    for(const s of [-1,1]){
      const pilaster=group(pier,.273*s,0,.371);
      cyl(pilaster,0,1.508,0,.086,.098,1.803,roughStone[4],8);
      cyl(pilaster,0,.719,0,.099,.147,.273,roughStone[5],8);
      cyl(pilaster,0,2.281,0,.144,.092,.201,limestone[2],8);
      cyl(pilaster,0,2.161,0,.114,.114,.052,roughStone[1],8);
      box(pilaster,0,.581,0,.261,.073,.259,roughStone[2]);
    }
    const cheek=group(pier,0,0,0,side*PI/2);
    facade(cheek,random,.743,1.737,.353,.656,roughStone,.192);
    facade(pier,random,.674,1.737,.368,.65,roughStone,.207);
    facade(pier,random,.96,.474,.494,.018,roughStone,.149);
    box(pier,0,1.541,.389,.334,1.465,.084,runeStone);
    for(let j=0;j<3;j++) rune(pier,0,1.103+j*.441,.441,.291,j+(side===1?2:0));
    if(side===-1) {
      ivy(pier,-.27,2.68,.422,.846,random);
      ivy(pier,.19,.8,.48,.554,random);
    } else ivy(pier,.221,2.722,.442,1.892,random);
  }
  const span=13, r1=1.016;
  for(let i=0;i<span;i++) {
    const a0=i*PI/span+.005, a1=(i+1)*PI/span-.004;
    const key=i===6;
    const r0=key ? r1-.149 : r1 + random()*.041;
    const r2=key ? 1.838 : 1.565+random()*.156;
    const at=(a,r)=>[Math.cos(a)*r,2.609+Math.sin(a)*r];
    for(const [arc,thick,z,colour] of [[1.034,.093,.411,roughStone[4]],[1.146,.064,.41,0x8b8071],[1.448,.087,.392,roughStone[5]]]) {
      beam(gate,[...at(a0,arc),z],[...at(a1,arc),z],thick,thick,colour);
    }
    const depth=key ? .987 : .732+random()*.041;
    poly(gate,[at(a0,r0),at(a1,r0),at(a1,r2),at(a0,r2)],depth,key?coolStone[5]:stone(),-depth*.5);
    const center=(a0+a1)*.5;
    if(i===6){
      const jewel=group(gate,0,3.974,.5);
      gemstone(jewel,0,0,0,.305,runeStone);
      gemstone(jewel,0,.008,.115,.193,linework);
    } else {
      const ornament=group(gate,Math.cos(center)*1.287,2.609+Math.sin(center)*1.287,.397);
      ornament.rotation.z=center-PI/2;
      const line=box(ornament,0,-.112,.024,.263,.021,.027,linework);
      line.rotation.y=.014;
      if(i%2===1) gemstone(ornament,0,.069,0,.101,0xdac886);
    }
    if(i>7||i===2||i===3) {
      const pad=ball(gate,Math.cos(center)*r2,2.608+Math.sin(center)*r2,.036,.296,.116,.481,moss[2+i%3]);
      pad.rotation.z=center-PI/2;
      if(i%2===0) ivy(gate,Math.cos(center)*r2,2.608+Math.sin(center)*r2,.411,.38+random()*.51,random);
      for(let tuft=0;tuft<7;tuft++){
        const a=center+(random()-.5)*.18;
        const r=r2+.028+random()*.073;
        ball(gate,Math.cos(a)*r,2.608+Math.sin(a)*r,random()*.693-.27,.118,.103,.11,colorOf(moss,random));
      }
    }
  }
  // A stone moon once sat over the gate. Some worlds preserve its entire circlet.
  const crest=group(gate,0,4.369,.007);
  ring(crest,0,.026,0,.227,.059,roughStone[4],18);
  ring(crest,0,.026,.048,.153,.026,0x8d7650,18);
  for(const s of [-1,1])box(crest,.231*s,-.114,.002,.162,.197,.308,roughStone[5]).rotation.z=s*-.311;
  // Excavation starts along one flank. Further descents recover the two
  // inscribed obelisks and the missing bronze aperture above the arch.
  for(const s of [-1,1]){
    if(era<(s===arcade?1:2))continue
    const site=group(gate,s*1.586,0,-.051)
    if(era<3){
      for(const x of [-.469,.469])for(const z of [-.537,.537]){
        box(site,x,1.906,z,.073,3.812,.078,wood)
        for(const y of [.716,1.813,2.798,3.591])box(site,x,y,z,.094,.111,.102,base)
      }
      for(let j=0;j<3;j++){
        const y=j*1.072+.04
        beam(site,[-.469,y,.537],[.469,y+1.09,.537],.063,.072,wood)
        beam(site,[s*.469,y,-.537],[s*.469,y+1.09,.537],.063,.072,wood)
        box(site,0,y+1.024,.542,1.19,.075,.24,wood)
        box(site,s*.464,y+1.018,0,.328,.073,1.333,wood)
      }
      box(site,0,3.771,.541,1.063,.057,.069,dark)
      sconce(site,s*.489,2.923,.614,.883)
      if(s===arcade)masonsCrane(site,0,3.332,0,s,.714)
    }
    if(era>=2){
      const pillar=group(site,0,2.544,0)
      cyl(pillar,0,.071,0,.374,.449,.169,coolStone[3],8)
      cyl(pillar,0,.819,0,.208,.335,1.391,runeStone,8)
      for(let j=0;j<3;j++)rune(pillar,0,.431+.357*j,.309-.034*j,.301,3+j+s)
      cyl(pillar,0,1.531,0,.218,.261,.106,oldGilt,8)
      crystal(pillar,0,1.825,0,.223,.548,spellglass,seaGlass)
    }
  }
  if(era===3){
    const moon=group(crest,0,.663,0)
    ring(moon,0,0,0,.712,.076,oldGilt,32)
    ring(moon,0,0,0,.61,.024,linework,32)
    for(let j=0;j<12;j++){
      const cog=group(moon,0,0,0)
      cog.rotation.z=j*PI/6
      gemstone(cog,0,.729,.072,.092,j%3?bright:seaGlass)
      box(cog,0,.517,0,.041,j%3?.12:.367,.032,bright)
    }
    for(const s of [-1,1])beam(crest,[s*.751,-.216,.037],[s*.636,.462,.037],.142,.158,coolStone[4])
    gemstone(moon,0,0,0,.259,spellglass)
  }
  // A partial colonnade descends in broken steps toward the observer.
  for(const side of [-1,1]) {
    const bayLength=.227+random()*.447;
    const fragment=group(p,side*2.033,0,bayLength,-side*.144);
    const intact=arcade===side || shape>.761;
    const courses=intact?6:3+Math.floor(random()*3);
    box(fragment,0,.076,0,.907,.287,.913,coolStone[1]);
    box(fragment,0,.292,0,.783,.167,.811,coolStone[4]);
    for(let i=0;i<courses;i++){
      const block=box(fragment,(random()-.5)*.054,.52+i*.32,0,.554,.31,.563,stone());
      block.rotation.y=(random()-.5)*.167;
    }
    const top=.378+courses*.32;
    facade(fragment,random,.53,top-.371,.298,.375,roughStone,.151);
    if(intact||courses===5) sideArcade(p,side,top+.097,bayLength,intact,random);
    for(const s of [-1,1]){
      const detail=group(fragment,s*.192,0,.291);
      cyl(detail,0,(top+.39)*.5,0,.044,.073,top-.39,roughStone[4],7);
      cyl(detail,0,top-.093,0,.083,.046,.138,roughStone[3],7);
      cyl(detail,0,.492,0,.071,.093,.131,limestone[1],7);
    }
    box(fragment,0,top,0,.636,.136,.613,coolStone[2]);
    const cap=box(fragment,.037,top+.128,.004,.523,.142,.483,roughStone[3]);
    cap.rotation.z=-side*.122;
    ivy(fragment,side*.177,top+.14,.346,.643*leafFactor,random);
    box(fragment,0,top-.402,.292,.221,.503,.053,runeStone);
    rune(fragment,0,top-.407,.341,.244,side===1?0:1);
    const boulder=group(p,side*1.721,.282,1.466,-side*.512);
    boulder.rotation.z=(random()-.5)*.459;
    box(boulder,0,0,0,.927,.428,.496,stone());
    for(let j=0;j<9;j++) {
      const mossy=ball(boulder,-.239+random()*.412,.214,(random()-.5)*.345,.137,.064,.094,colorOf(moss,random));
      mossy.rotation.z=random()*.625;
    }
    shrub(p,side*2.179,0,-.731,.522,random,moss);
    shrub(p,side*2.177,0,.973,.417,random,moss);
    for(let j=0;j<15;j++) {
      const a=(j/15-.5)*2.56;
      const r=2.181+random()*.421;
      const x=side*r*Math.cos(a), z=r*Math.sin(a)*.822;
      const size=.073+random()*.19;
      ball(p,x,.065,z,size*1.191,size*.952,size,stone());
      if(j%4===0) {
        const stem=group(p,x,.026,z);
        stem.rotation.z=(random()-.5)*.617;
        cyl(stem,0,.263,0,.011,.023,.497,moss[2],5);
        for(let k=0;k<4;k++) ball(stem,.054*Math.sin(k*2.4),.296+k*.077,.054*Math.cos(k*2.4),.063,.08,.061,k%2===0?0x9a76e0:0xc5abff);
      }
    }
  }
  const heart=group(court,0,.995,0);
  crystal(heart,0,0,0,.197,.718,mat(0x0cb39e,0x037873),spellglass);
  for(let i=0;i<3;i++){
    const shard=radial(heart,i*TAU/3,.453,-.109);
    crystal(shard,0,0,0,.083,.326,seaGlass,spellglass).rotation.x=.42;
  }
  halo(heart,0,.076,.094,1.679,0x2bf9d4);
  animate(heart,t=>{
    heart.position.y=.952+.109*Math.sin(t*1.923);
    heart.rotation.y=t*.618;
  });
  const dust=group(court,0,.445,0);
  for(let i=0;i<9;i++){
    const a=random()*TAU,r=.494+random()*.688;
    gemstone(dust,Math.sin(a)*r,random()*1.931,Math.cos(a)*r,.026+random()*.037,spellglass);
  }
  animate(dust,t=>{dust.rotation.y=-t*.29; dust.position.y=.505+Math.sin(t*.99)*.125;});
  if(level>1) {
    const aura=group(gate,0,2.491,0);
    ring(aura,0,0,0,.883,.018,spellglass,32);
    halo(aura,0,0,0,2.711,0x25f7fb);
    animate(aura,t=>aura.scale.setScalar(.95+.065*Math.sin(t*2.4)));
  }
}
