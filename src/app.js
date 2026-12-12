import {loadMain} from './main-building.js';
import {campusDetails, buildingSpec, parentWay} from './campus-details.js';
import {getInterfaceBounds, labelOverlapsInterface, onInterfaceChange} from './ui.js';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import DATA from '../data/campus.geojson';
import {createLandmark} from './landmarks.js';
import {createCulturalLandmark} from './cultural-landmarks.js';

export async function startXueyuan(){
const $=s=>document.querySelector(s), mobile=()=>innerWidth<701;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const origin=[116.34565,39.9790], extent=[-1000,-730,190,390];
const xy=c=>[(c[0]-origin[0])*111319.49*Math.cos(origin[1]*Math.PI/180),-(c[1]-origin[1])*111319.49];
const inside=([x,z],r=0)=>x>extent[0]+r&&x<extent[2]-r&&z>extent[1]+r&&z<extent[3]-r;
const data=DATA.features.map(f=>({...f,p:f.properties,rings:f.geometry.type==='Polygon'?f.geometry.coordinates.map(r=>r.map(xy)):null,line:f.geometry.type==='LineString'?f.geometry.coordinates.map(xy):null}));
let seed=931;function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;}
function clip(poly){let p=poly.slice();for(const [axis,bound,greater]of [[0,extent[0],true],[0,extent[2],false],[1,extent[1],true],[1,extent[3],false]]){let out=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],ai=greater?a[axis]>=bound:a[axis]<=bound,bi=greater?b[axis]>=bound:b[axis]<=bound;if(ai)out.push(a);if(ai!==bi){const t=(bound-a[axis])/(b[axis]-a[axis]);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}}p=out;}return p;}
function pointIn(p,poly){let v=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if(((a[1]>p[1])!==(b[1]>p[1]))&&(p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0]))v=!v;}return v;}
function centroid(poly){const p=poly.slice(0,-1);return [p.reduce((s,v)=>s+v[0],0)/p.length,p.reduce((s,v)=>s+v[1],0)/p.length];}
function distanceSegment(p,a,b){const vx=b[0]-a[0],vz=b[1]-a[1];const t=THREE.MathUtils.clamp(((p[0]-a[0])*vx+(p[1]-a[1])*vz)/(vx*vx+vz*vz||1),0,1);return Math.hypot(p[0]-a[0]-vx*t,p[1]-a[1]-vz*t);}
let renderer,scene,camera,controls;
try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});}catch(e){$('#loading p').textContent='浏览器未能启用 WebGL，请使用支持硬件加速的 Chrome 或 Edge 打开。';console.error(e);return;}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.3;$('#scene').append(renderer.domElement);
scene=new THREE.Scene();scene.background=new THREE.Color('#e8ede8');scene.fog=new THREE.Fog('#e8ede8',3500,8500);
camera=new THREE.PerspectiveCamera(36,innerWidth/innerHeight,1,12000);
controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.075;controls.minDistance=49;controls.maxDistance=5500;controls.maxPolarAngle=Math.PI/2-.12;controls.minPolarAngle=.02;controls.target.set(-45,0,-5);controls.enablePan=true;controls.screenSpacePanning=false;controls.zoomSpeed=.85;controls.rotateSpeed=.55;controls.autoRotateSpeed=.5;
const hemi=new THREE.HemisphereLight('#e4f1ff','#9b9e78',2.8);scene.add(hemi);
const sun=new THREE.DirectionalLight('#fff1cd',3.2);sun.position.set(-230,480,250);sun.castShadow=true;renderer.shadowMap.autoUpdate=false;
sun.shadow.mapSize.set(mobile()?2048:4096,mobile()?2048:4096);
sun.shadow.bias=-.00009;sun.shadow.normalBias=.23;
scene.add(sun.target);
let shadowClose=null,shadowCenter=new THREE.Vector3();
function updateShadows(distance){
  const close=distance<550;
  if(shadowClose===close&&(!close||shadowCenter.distanceTo(controls.target)<95))return;
  shadowClose=close;
  if(close)shadowCenter.copy(controls.target);
  else shadowCenter.set(-405,0,-170);
  const half=close?385:880;
  Object.assign(sun.shadow.camera,{left:-half,right:half,bottom:-half,top:half,near:1,far:3500});
  sun.shadow.camera.updateProjectionMatrix();
  sun.target.position.copy(shadowCenter);
  sun.position.fromArray(modes[mode].pos).setLength(1550).add(shadowCenter);
  renderer.shadowMap.needsUpdate=true;
}
scene.add(sun);
const fill=new THREE.DirectionalLight('#d3e4ee',.4);fill.position.set(200,120,-300);scene.add(fill);
const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.88,metalness:0,...extra});
const materials={stone:mat('#d8d6c5'),roof:mat('#bcc4bd'),window:mat('#3a5968',{roughness:.42,metalness:.1}),lit:mat('#668284',{roughness:.4,emissive:'#ffc777',emissiveIntensity:0}),trim:mat('#edefe1'),road:mat('#858f8e'),path:mat('#deded0'),grass:mat('#a9bd91'),lawn:mat('#99b382'),green:mat('#a5b68b'),trunk:mat('#827e60'),lamp:mat('#e5deae',{emissive:'#ffc575',emissiveIntensity:.1}),base:mat('#d8dccf')};
function box(w,h,d,x,y,z,m,parent=scene){const obj=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);obj.position.set(x,y+h/2,z);obj.castShadow=true;obj.receiveShadow=true;parent.add(obj);return obj;}
function shapeGeo(rings,h=0){const p=clip(rings[0]);if(p.length<3)return null;const shape=new THREE.Shape(p.map(([x,z])=>new THREE.Vector2(x,-z)));for(const hole of rings.slice(1)){shape.holes.push(new THREE.Path(hole.map(([x,z])=>new THREE.Vector2(x,-z))));}const geo=h?new THREE.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false,steps:1}):new THREE.ShapeGeometry(shape);geo.rotateX(-Math.PI/2);return geo;}
function polyMesh(rings,h,y,m,parent=scene){const g=shapeGeo(rings,h);if(!g)return null;const mesh=new THREE.Mesh(g,m);mesh.position.y=y;mesh.receiveShadow=true;mesh.castShadow=h>1;parent.add(mesh);return mesh;}
box(1190,9,1120,-405,-9,-170,materials.base);
box(1190,.65,1120,-405,0,-170,materials.green);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(8000,8000),mat('#e8ede8'));floor.rotation.x=-Math.PI/2;floor.position.y=-9.1;floor.receiveShadow=true;scene.add(floor);

for(const f of data){if(!f.rings||f.p.building&&f.p.leisure!=='park')continue;if(f.p.leisure==='park'||f.p.landuse==='grass'||f.p.landuse==='forest'||f.p.natural==='wood'){polyMesh(f.rings,.15,.7,materials.lawn);}else if(f.p.natural==='water')polyMesh(f.rings,0,1.03,mat('#87b2ac',{roughness:.28}));}
const roads=[];const roadGeo=[],pathGeo=[];
function lineRibbon(line,width,y,bucket){for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<.01)continue;let nx=-dz/len*width/2,nz=dx/len*width/2;let p=clip([[a[0]+nx,a[1]+nz],[b[0]+nx,b[1]+nz],[b[0]-nx,b[1]-nz],[a[0]-nx,a[1]-nz]]);if(p.length<3)continue;const g=shapeGeo([p]);g.translate(0,y,0);bucket.push(g);}}
for(const f of data){if(!f.p.highway||f.p.tunnel==='yes'||Number(f.p.layer)<0)continue;const line=f.line||f.rings?.[0];if(!line)continue;const pedestrian=['footway','path','steps','pedestrian','cycleway'].includes(f.p.highway);let width=Number(f.p.width)||(pedestrian?(f.p.highway==='pedestrian'?7:2.5):f.p.highway==='primary'?14:f.p.highway==='secondary'?10:6);width=Math.min(width,20);roads.push({line,width,pedestrian});if(f.rings)polyMesh(f.rings,0,.9,materials.path);else lineRibbon(line,width,pedestrian?.92:.86,pedestrian?pathGeo:roadGeo);}
function mergeBatch(geos,material){if(!geos.length)return;const g=mergeGeometries(geos,false);const mesh=new THREE.Mesh(g,material);mesh.receiveShadow=true;scene.add(mesh);geos.forEach(g=>g.dispose());return mesh;}
mergeBatch(roadGeo,materials.road);mergeBatch(pathGeo,materials.path);
const striping=[];
const sportRed=mat('#b77e69'),sportGreen=mat('#739c81'),sportBlue=mat('#6d9696');
for(const f of data){if(!f.rings||!['pitch','track','playground'].includes(f.p.leisure))continue;const ring=f.rings[0];if(f.p.leisure==='track'){const oval=f.rings[1]||ring;polyMesh([oval],.12,1,sportRed);const cx=oval.reduce((a,p)=>a+p[0],0)/oval.length,cz=oval.reduce((a,p)=>a+p[1],0)/oval.length;polyMesh([oval.map(([x,z])=>[cx+(x-cx)*.77,cz+(z-cz)*.85])],.05,1.14,sportGreen);for(const k of [.83,.9,.97]){const ps=oval.map(([x,z])=>[cx+(x-cx)*k,cz+(z-cz)*(.85+(k-.77)*.65)]);const lines=[];lineRibbon(ps,.16,1.21,lines);striping.push(...lines);}}else{polyMesh(f.rings,.08,1,f.p.sport==='soccer'?sportGreen:sportBlue);const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]),a=Math.min(...xs)+1,b=Math.max(...xs)-1,c=Math.min(...zs)+1,d=Math.max(...zs)-1;if(b-a>5&&d-c>5){const lines=[];lineRibbon([[a,c],[b,c],[b,d],[a,d],[a,c]],.14,1.12,lines);lineRibbon([[a,(c+d)/2],[b,(c+d)/2]],.14,1.12,lines);striping.push(...lines);}}}

mergeBatch(striping,materials.trim);
// Bake static campus surfaces into material batches. Keep original shells
// with their world matrices as independent raycast targets.
function batchSurfaces(nodes){
 const groups=new Map();
 for(const mesh of nodes){
   mesh.updateMatrixWorld(true);
   const key=mesh.material;
   if(!groups.has(key))groups.set(key,[]);
   const g=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
   groups.get(key).push(g.applyMatrix4(mesh.matrixWorld));
   mesh.removeFromParent();
 }
 for(const [m,geos] of groups){
   const mesh=mergeBatch(geos,m);
   mesh.castShadow=m!==materials.roof&&m!==materials.trim;
 }
}
const buildings=[],pickables=[],places=[],shells=[];
const model=await loadMain(scene,pickables);
document.body.classList.add('xueyuan');
const details=campusDetails(scene,materials,xy,pointIn,rand);
const heights={'主楼':23,'主北':19,'主南':19,'主M':17,'北航图书馆':24,'北航世宁大厦':60,'柏彦大厦':56,'致真大厦':72,'天行网球馆':11,'唯实大厦':65,'第十馆':14,'九号楼（原培训中心）':23};
for(const f of data){if(!f.p.building||!f.rings||['park','pitch','track','playground'].includes(f.p.leisure)||Number(f.p.layer)<0||Number(f.p.level)<0)continue;const ring=clip(f.rings[0]);if(ring.length<3)continue;let c=centroid(f.rings[0]);if(!inside(c,4))continue;
 let name=f.p.name||'未命名建筑';if(name==='培训中心')name='九号楼（原培训中心）';if(/^学生?\d+公寓$/.test(name)||/^\d+公寓$/.test(name))name='学生'+name.replace('学生','');if(/^way\/7395203(08|09|10|11|12|13|16|17|18)$/.test(f.id)||f.id==='way/485050586')name='大运村'+name;const parentId=parentWay.get(f.id);
 if(parentId){places.push({id:f.id,name,parentId,center:c});continue;}
 if(name.startsWith('新主楼')){
   const key=name==='新主楼会议中心'?'Court':name[3];
   buildings.push(model.register(key,{id:f.id,name,center:c,rings:f.rings,height:key==='Court'?7:41}));
   continue;
 }
 const custom=createLandmark(name,f.rings)||createCulturalLandmark(name,[ring]);if(custom){scene.add(custom.mesh);const b={id:f.id,name,main:false,rings:f.rings,...custom};buildings.push(b);custom.mesh.traverse(o=>{if(o.isMesh)o.userData.building=b;});pickables.push(custom.mesh);continue;}
 const spec=buildingSpec(f,name,heights);
 const mesh=polyMesh(f.rings,spec.height,1,details.shell(spec.kind,f.id));
 if(!mesh)continue;
 const b={id:f.id,name,center:c,mesh,rings:f.rings,...spec};
 mesh.userData.building=b;
 buildings.push(b);pickables.push(mesh);
 shells.push(mesh,polyMesh(f.rings,.55,b.height+1,materials.roof));
 details.facade(b);
 if(spec.kind==='heritage')b.description='老教学区楼群。按地图保留院落，参考校方资料表达窗间墙、层叠檐口和门廊。';
 if(spec.kind==='library')b.description='南侧入口以弧形深灰侧墙、玻璃门厅、横向百叶及出挑雨棚为特征。其余立面与屋顶为估算。';
 if(spec.kind==='home')b.description='按公寓和住宅轮廓生成窗组、阳台和空调外机，分布为示意。';
}
for(const b of buildings.filter(b=>b.landmark)){
 const batches=new Map();
 // Include the nested stadium wings in the same material batches.
 const children=[];
 b.mesh.traverse(o=>{if(o.isMesh)children.push(o);});
 b.mesh.updateWorldMatrix(true,true);
 const inv=b.mesh.matrixWorld.clone().invert();
 for(const child of children){
   if(!child.isMesh||Array.isArray(child.material))continue;
   const g=child.geometry.clone();
   g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,child.matrixWorld));g.deleteAttribute('uv');
   if(!batches.has(child.material))batches.set(child.material,[]);
   batches.get(child.material).push(g);
   child.removeFromParent();child.geometry.dispose();
 }
 for(const [material,geos]of batches){
   const g=mergeGeometries(geos.map(x=>x.index?x.toNonIndexed():x),false);
   if(!g)continue;
   const m=new THREE.Mesh(g,material);
   m.castShadow=m.receiveShadow=true;m.userData.building=b;b.mesh.add(m);
   geos.forEach(x=>x.dispose());
 }
}
batchSurfaces(shells);
const catalog=[...buildings,model.bridge];
for(const place of places){
 const parent=buildings.find(b=>b.id===place.parentId);
 if(parent)catalog.push({...place,height:parent.height,mesh:parent.mesh,
   source:'地图内部轮廓 · 楼层和入口待核实',
   description:'与'+parent.name+'的平面范围重叠，定位到所在区域，不单独拉高。'});
}
details.plaza();
const lamps=details.streets(roads);
details.build();
// 树木仅做景观表达，避让原始建筑和道路，不声称逐棵位置真实。
const treePositions=[];
function validTree(p){const [x,z]=p;
 if(x>-124&&x<113&&z>-96&&z<110)return false;
 if(z<-85&&z>-131&&([-80,-8,64].some(a=>Math.abs(x-a)<10)))return false;
 if(x>-40&&x<103&&Math.abs(z+422.4+.035*x)<14)return false;
 if(details.doors.some(([a,c,r])=>Math.hypot(a-x,c-z)<r+2.7))return false;
 return inside(p,8)&&!data.some(f=>f.rings&&(['pitch','track','playground'].includes(f.p.leisure)||f.p.natural==='water')&&pointIn(p,f.rings[0]))&&!buildings.some(b=>b.viewFromSouth&&Math.abs(p[0]-b.center[0])<18&&p[1]>Math.max(...b.rings[0].map(v=>v[1]))-1&&p[1]<Math.max(...b.rings[0].map(v=>v[1]))+9)&&!buildings.some(b=>b.landmark&&!b.viewFromSouth&&Math.abs(p[0]-b.center[0])<48&&p[1]>b.center[1]-60&&p[1]<b.center[1]-30)&&!buildings.some(b=>pointIn(p,b.rings[0])||b.rings[0].some((a,i,ar)=>distanceSegment(p,a,ar[(i+1)%ar.length])<3))&&!roads.some(r=>r.line.some((a,i,ar)=>i>0&&distanceSegment(p,ar[i-1],a)<r.width/2+2))&&!treePositions.some(t=>Math.hypot(t[0]-p[0],t[1]-p[1])<5);}
for(const r of roads){if(r.pedestrian)continue;for(let i=1;i<r.line.length;i++){const a=r.line[i-1],b=r.line[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<8)continue;for(let d=5;d<len;d+=12){for(const side of [-1,1]){const offset=r.width/2+5;let p=[a[0]+dx*d/len-dz/len*offset*side,a[1]+dz*d/len+dx/len*offset*side];if(validTree(p))treePositions.push(p);}}}}
for(let i=0;i<6000;i++){let p=[extent[0]+rand()*1190,extent[1]+rand()*1120];if(validTree(p)&&rand()<.2)treePositions.push(p);}
const dummy=new THREE.Object3D();
const crowns=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),mat('#ffffff'),treePositions.length);
const conifers=new THREE.InstancedMesh(new THREE.ConeGeometry(1,2,8),mat('#ffffff'),treePositions.length*2);
const trunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.24,.42,1,6),materials.trunk,treePositions.length);
let deciduous=0,pine=0;
treePositions.forEach(([x,z],i)=>{
 const size=2.4+rand()*2.25;
 dummy.position.set(x,3.05,z);dummy.scale.set(1,4.7,1);dummy.rotation.set(0,0,0);
 dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);
 if(rand()<.18){
   for(let j=0;j<2;j++){
     dummy.position.set(x,3.2+size*(.63+j*.72),z);
     dummy.scale.setScalar(size*(.84-j*.21));dummy.scale.y=size*1.03;
     dummy.updateMatrix();conifers.setMatrixAt(pine,dummy.matrix);
     conifers.setColorAt(pine++,new THREE.Color(j?'#436d57':'#345e4c'));
   }
 }else{
   dummy.position.set(x,4.6+size*.54,z);dummy.scale.set(size,size*(.88+rand()*.55),size*.92);
   dummy.rotation.set(rand()*.34,rand()*6,.1);dummy.updateMatrix();crowns.setMatrixAt(deciduous,dummy.matrix);
   const colors=['#547945','#65854b','#8a9e52','#72974c','#799249','#537f59','#9ca655'];
   crowns.setColorAt(deciduous++,new THREE.Color(colors[Math.floor(rand()*colors.length)]));
 }
});
crowns.count=deciduous;conifers.count=pine;
for(const mesh of [crowns,conifers,trunks]){mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);}
// Soft canopy contact shadows sit just above paths and turf.
const shadeCanvas=document.createElement('canvas');shadeCanvas.width=shadeCanvas.height=64;
const pen=shadeCanvas.getContext('2d');
const soft=pen.createRadialGradient(32,32,0,32,32,32);
soft.addColorStop(0,'rgba(34,46,17,.42)');soft.addColorStop(.56,'rgba(34,46,17,.19)');soft.addColorStop(1,'rgba(34,46,17,0)');
pen.fillStyle=soft;pen.fillRect(0,0,64,64);
const shade=new THREE.InstancedMesh(new THREE.PlaneGeometry(12,12),new THREE.MeshBasicMaterial({
 map:new THREE.CanvasTexture(shadeCanvas),transparent:true,depthWrite:false,toneMapped:false
}),treePositions.length);
treePositions.forEach(([x,z],i)=>shade.setMatrixAt(i,new THREE.Matrix4().makeRotationX(-Math.PI/2).setPosition(x,.94,z)));
scene.add(shade);
const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=64;
const gc=glowCanvas.getContext('2d'),gr=gc.createRadialGradient(32,32,1,32,32,30);
gr.addColorStop(0,'rgba(255,207,119,.8)');gr.addColorStop(1,'rgba(255,207,119,0)');
gc.fillStyle=gr;gc.fillRect(0,0,64,64);
const glowMat=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(glowCanvas),transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});
const pools=new THREE.InstancedMesh(new THREE.PlaneGeometry(17,17),glowMat,lamps.length);
lamps.forEach(([x,z],i)=>pools.setMatrixAt(i,new THREE.Matrix4().makeRotationX(-Math.PI/2).setPosition(x,1.17,z)));
scene.add(pools);
// 地名保持少量常驻，其他建筑可通过点击或下拉框查看。
const labelSpecs=[{name:'新主楼',center:[-6,-57],height:43,primary:true},...['主楼','北航图书馆','学生13公寓','学生15公寓','合一楼','体育馆','晨兴音乐厅','游泳馆','北航校医院'].map(name=>buildings.find(b=>b.name===name)).filter(Boolean)];
const labelNodes=labelSpecs.map(b=>{const el=document.createElement('span');el.className='map-label'+(b.primary?' primary':'');el.textContent=b.name;$('#labels').append(el);return {b,el};});
const chosenIds=new Set([...$('#place').options].map(o=>o.value));for(const b of catalog){if(chosenIds.has(b.id))continue;const option=document.createElement('option');option.value=b.id;option.textContent=b.key==='Court'?'新主楼会议中心 · 大平台':b.name;$('#place').append(option);}
const highlight=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1,1,1)),new THREE.LineBasicMaterial({color:'#628968',transparent:true,opacity:.65}));highlight.visible=false;scene.add(highlight);
let selected=null,tween=null,mode='day',tour=false,top=false,labelsOn=true,lastTime=0,dirty=true;
onInterfaceChange(()=>dirty=true);
const modes={day:{bg:'#e9eee9',sun:'#fff1dc',hemi:1.94,power:3.18,pos:[-380,570,310],exposure:1.08,emission:0,glow:0},sunset:{bg:'#ebe1cf',sun:'#ffb773',hemi:1.7,power:3.9,pos:[-450,180,160],exposure:1.25,emission:.35,glow:.1},night:{bg:'#172a2b',sun:'#a9c7ff',hemi:.65,power:1.1,pos:[-200,430,-100],exposure:1.15,emission:2.8,glow:.5}};
function setMode(value){mode=value;document.body.dataset.mode=value;const m=modes[value];scene.background.set(m.bg);scene.fog.color.set(m.bg);floor.material.color.set(m.bg);sun.color.set(m.sun);sun.intensity=m.power;shadowClose=null;model.light(m.emission);hemi.intensity=m.hemi;renderer.toneMappingExposure=m.exposure;materials.lit.emissiveIntensity=m.emission;buildings.filter(b=>b.landmark).forEach(b=>b.glass.emissiveIntensity=m.emission*.12);materials.lamp.emissiveIntensity=m.emission;glowMat.opacity=m.glow;document.body.classList.toggle('night',value==='night');document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===value)));dirty=true;}
function stopTour(){tour=false;controls.autoRotate=false;$('#tour').setAttribute('aria-pressed','false');$('#tour').innerHTML='<span>▷</span> 环游';}
function setTop(v){top=v;$('#top').setAttribute('aria-pressed',String(v));}
function fly(target,position,duration=1200){stopTour();const from=camera.position.clone(),fromTarget=controls.target.clone();tween={start:performance.now(),duration:reduced.matches?0:duration,from,fromTarget,to:new THREE.Vector3(...position),toTarget:new THREE.Vector3(...target)};dirty=true;}
function overview(){$('#selection').hidden=true;$('#selection').open=false;$('#building-search').value='';setTop(false);highlight.visible=false;selected=null;$('#place').value='overview';$('#selection h2').textContent='学院路校区';$('#description').textContent='教学区、宿舍区、家属区、运动场与大运村，按真实地图位置连成完整校园。';$('#accuracy').textContent=buildings.length+' 个建筑轮廓 · 地标细化，其余简化';const target=[-405,0,-170];const k=Math.max(.81,1.05/camera.aspect);
 fly(target,[-405+1100*k,1420*k,-170+1410*k]);}
const zones={"teaching":{"name":"教学区","target":[-150,0,-445],"pos":[420,700,160]},"north":{"name":"北区","target":[-450,0,-590],"pos":[120,690,50]},"living":{"name":"学生生活区与绿园","target":[-485,0,-340],"pos":[100,650,230]},"family":{"name":"家属区","target":[-830,0,-300],"pos":[-180,700,370]},"sports":{"name":"运动区","target":[-435,0,-10],"pos":[170,670,680]},"dayun":{"name":"大运村与南侧科研区","target":[-470,0,260],"pos":[130,690,900]}};
function frameMain(duration){
  // Leave room for the search panel on the left and the bottom toolbar.
  const landscape=innerHeight<530&&camera.aspect>1.4;
  const scale=Math.max(landscape?1.23:1.04,1.27/camera.aspect);
  const x=landscape?57:-5,z=landscape?34:4,y=landscape?-21:4;
  fly([x,y,z],[x+148*scale,y+239*scale,z-309*scale],duration);
}
function selectBuilding(id){if(id.startsWith('zone:')){const z=zones[id.slice(5)];if(!z)return;$('#selection').hidden=false;$('#selection').open=false;$('#place').value=id;selected=null;highlight.visible=false;setTop(false);$('#selection h2').textContent=z.name;$('#description').textContent='选择楼体或搜索名称，查看建筑近景与数据依据。';$('#accuracy').textContent='地图轮廓 · 楼高与细节分级估算';const k=mobile()?1.55:1;fly(z.target,z.pos.map((v,i)=>z.target[i]+(v-z.target[i])*k));return;}if(id==='overview'){overview();return;}if(id==='main'){
  $('#selection').hidden=false;$('#selection').open=false;$('#place').value=id;
  selected={name:'新主楼'};highlight.visible=false;setTop(false);
  $('#selection h2').textContent='新主楼';
  $('#description').textContent='A—G 座围合中央庭院。沿北侧台阶登上大平台，两侧步桥跨过下层花园。';
  $('#accuracy').textContent='Blender 建模 · 塔楼 11 层，裙楼 6 层 · 平台及门洞尺寸估算';
  frameMain();return;
 }
 const b=catalog.find(b=>b.id===id);if(!b)return;
 $('#selection').hidden=false;$('#selection').open=false;selected=b;setTop(false);
 $('#selection h2').textContent=b.key==='Court'?'新主楼会议中心 · 大平台':b.name;
 $('#description').textContent=b.description||'基于地图轮廓，按用途区分立面与屋顶，入口参考地图节点。';
 $('#accuracy').textContent=b.source;$('#place').value=b.id;
 if(b.main){
   highlight.visible=false;
   const [x,z]=b.center;
   const [a,y,c]=({A:[63,59,-89],B:[112,65,-45],C:[94,78,85],D:[49,77,126],
     E:[-96,78,88],F:[-110,65,-47],G:[-63,59,-89],Court:[40,67,62],Gate:[15,34,-102]})[b.key];
   const k=Math.max(1.13,1.12/camera.aspect);
   if(b.key==='Court')fly([-5,13,-11],[a*k,y*k,-11+c*k]);
   else fly([x,17,z],[x+a*k,y*k,z+c*k]);return;
 }
 const bb=new THREE.Box3().setFromObject(b.mesh),sz=bb.getSize(new THREE.Vector3()),c=bb.getCenter(new THREE.Vector3());highlight.scale.copy(sz).addScalar(1);highlight.position.copy(c);highlight.visible=true;const d=Math.max(85,Math.max(sz.x,sz.z)*(mobile()?1.96:1.22));if(b.kind==='library'){
   const scale=Math.max(1,1.15/camera.aspect);
   fly([-260,10,-376],[-260+44*scale,52*scale,-376+125*scale]);
 }else if(b.name==='主楼'){
   const k=Math.max(1,1.1/camera.aspect);fly([-53,10,-420],[-53+161*k,68*k,-420+42*k]);
 }else if(b.viewFromSouth){fly([b.center[0],9,b.center[1]],[b.center[0]+d*.35,85,b.center[1]+d*.95]);}else if(b.landmark){fly([b.center[0],7,b.center[1]],[b.center[0]-d*.65,75,b.center[1]-d*.95]);}else fly([b.center[0],b.height*.2,b.center[1]],[b.center[0]+d,b.height+d*.9,b.center[1]+d*1.15]);}
const aliases=new Map([['新主楼','main'],['新主楼大平台','way/553445440'],['大平台','way/553445440'],['老主楼',buildings.find(b=>b.name==='主楼').id]]);
for(const name of [...aliases.keys(),...catalog.map(b=>b.name)]){
 const o=document.createElement('option');o.value=name;$('#building-names').append(o);
}
function searchBuilding(){
 const q=$('#building-search').value.trim().replace(/([a-g])座/i,(_,c)=>c.toUpperCase()+'座');
 if(!q)return;
 const id=aliases.get(q)||(catalog.find(b=>b.name===q)||catalog.find(b=>b.name.includes(q)))?.id;
 if(id){selectBuilding(id);$('#building-search').blur();}else toast('未找到建筑，可点击“浏览”查找。');
}
$('#building-search').addEventListener('change',searchBuilding);$('#building-search').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();searchBuilding();}});
$('#place').addEventListener('change',e=>selectBuilding(e.target.value));$('#overview').onclick=overview;
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
$('#tour').onclick=()=>{if(tour){stopTour();return;}if(reduced.matches){toast('系统已开启减少动态效果；可拖动模型查看。');return;}tween=null;setTop(false);tour=true;controls.autoRotate=true;$('#tour').setAttribute('aria-pressed','true');$('#tour').innerHTML='<span>Ⅱ</span> 暂停';};
$('#top').onclick=()=>{if(top){overview();return;}setTop(true);let t=controls.target.clone();fly(t.toArray(),[t.x,Math.max(500,camera.position.distanceTo(t)),t.z+.1]);};
$('#north').onclick=()=>{setTop(false);const t=controls.target.clone(),d=camera.position.distanceTo(t);fly(t.toArray(),[t.x,d*.85,t.z+d*.7]);};
function zoom(f){stopTour();tween=null;const offset=camera.position.clone().sub(controls.target);const dist=THREE.MathUtils.clamp(offset.length()*f,controls.minDistance,controls.maxDistance);camera.position.copy(controls.target).add(offset.setLength(dist));controls.update();dirty=true;}
$('#zoom-in').onclick=()=>zoom(.8);$('#zoom-out').onclick=()=>zoom(1.25);
$('#toggle-labels').onclick=()=>{labelsOn=!labelsOn;$('#toggle-labels').setAttribute('aria-pressed',String(labelsOn));$('#labels').style.display=labelsOn?'':'none';};
$('#about').onclick=()=>{stopTour();$('#info').showModal();};$('#info').addEventListener('click',e=>{if(e.target===$('#info')){const r=$('#info').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('#info').close();}});
$('#data-count').textContent=`地图获取时间：${DATA.retrievedAt.slice(0,10)}。全校展示范围内绘制 ${buildings.length} 个建筑轮廓，另保留 ${places.length} 处重叠地点供搜索；地图完整性与楼高仍需校核。`;
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);}
$('#download-data').onclick=()=>download(new Blob([JSON.stringify(DATA,null,2)],{type:'application/geo+json'}),'北航全校区地图数据.geojson');
let toastTimer;function toast(t){$('#toast').textContent=t;$('#toast').style.opacity=1;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').style.opacity=0,2800);}
$('#capture').onclick=()=>{renderer.render(scene,camera);const c=document.createElement('canvas');c.width=renderer.domElement.width;c.height=renderer.domElement.height;const ctx=c.getContext('2d');ctx.drawImage(renderer.domElement,0,0);const k=c.width/innerWidth;ctx.fillStyle=mode==='night'?'#e7eddc':'#294635';ctx.font=`${20*k}px sans-serif`;ctx.fillText('北航 · 学院路全校区',26*k,38*k);ctx.font=`${10*k}px sans-serif`;ctx.fillText('© OpenStreetMap contributors · ODbL | 地图定位 · 楼高与立面简化',26*k,c.height-22*k);c.toBlob(b=>{if(b)download(b,'北航校园-'+mode+'.png')},'image/png');toast('已保存当前视角');};
controls.addEventListener('start',()=>{stopTour();tween=null;setTop(false);});controls.addEventListener('change',()=>dirty=true);
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();let down=null;
renderer.domElement.addEventListener('pointerdown',e=>{if(e.button===0)down=[e.clientX,e.clientY,performance.now()];});renderer.domElement.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5||performance.now()-down[2]>500){down=null;return;}down=null;pointer.set(e.clientX/innerWidth*2-1,-e.clientY/innerHeight*2+1);raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObjects(pickables)[0];if(hit)selectBuilding(hit.object.userData.building.id);});
$('#scene').addEventListener('keydown',e=>{if(e.key==='+'||e.key==='='){zoom(.8);e.preventDefault();}if(e.key==='-'){zoom(1.25);e.preventDefault();}if(e.key==='Home'){overview();e.preventDefault();}if(['ArrowLeft','ArrowRight'].includes(e.key)){stopTour();tween=null;const o=camera.position.clone().sub(controls.target).applyAxisAngle(new THREE.Vector3(0,1,0),e.key==='ArrowLeft'?.12:-.12);camera.position.copy(controls.target).add(o);controls.update();e.preventDefault();}});
function resize(){
 const previous=camera.aspect;
 renderer.setSize(innerWidth,innerHeight);
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();dirty=true;
 if(selected?.name==='新主楼'&&!top&&!tour&&(previous>1)!==(camera.aspect>1))frameMain(0);
}
addEventListener('resize',resize);document.addEventListener('visibilitychange',()=>{if(document.hidden)stopTour();else dirty=true;});reduced.addEventListener('change',()=>{if(reduced.matches)stopTour();});
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();$('#loading').style.display='flex';$('#loading').style.opacity=1;$('#loading p').textContent='图形上下文已中断，请刷新页面重试。';});
const debug={ready:false,buildings:buildings.length,get buildingCatalog(){return buildings.map(b=>({id:b.id,name:b.name,center:b.center,height:b.height,source:b.source}))},landmarks:buildings.filter(b=>b.landmark).map(b=>b.name),trees:treePositions.length,errors:[],frameMs:[],get mode(){return mode},get tour(){return tour},get top(){return top},get selected(){return selected?.name},get camera(){return camera.position.toArray()},get calls(){return renderer.info.render.calls},get triangles(){return renderer.info.render.triangles}};window.__campus=debug;
function animate(now){requestAnimationFrame(animate);if(document.hidden)return;const dt=Math.min((now-lastTime)/1000,.05)||.016;lastTime=now;let moving=false;if(tween){const t=tween.duration?Math.min((now-tween.start)/tween.duration,1):1;const e=t*t*(3-2*t);camera.position.lerpVectors(tween.from,tween.to,e);controls.target.lerpVectors(tween.fromTarget,tween.toTarget,e);moving=true;if(t===1)tween=null;}controls.update(dt);if(tour)moving=true;const lim=controls.target;lim.x=THREE.MathUtils.clamp(lim.x,extent[0]-100,extent[2]+100);lim.z=THREE.MathUtils.clamp(lim.z,extent[1]-100,extent[3]+100);
 if(dirty||moving){const distance=camera.position.distanceTo(controls.target);details.detail(distance,controls.target);model.detail(distance);updateShadows(distance);const start=performance.now();renderer.render(scene,camera);debug.frameMs.push(performance.now()-start);if(debug.frameMs.length>120)debug.frameMs.shift();dirty=false;const theta=controls.getAzimuthalAngle();$('#needle').style.transform=`rotate(${-theta*180/Math.PI}deg)`;const occupied=[],interfaceBounds=getInterfaceBounds();for(const {b,el}of labelNodes){let p=new THREE.Vector3(b.center[0],b.height+10,b.center[1]).project(camera);let x=(p.x*.5+.5)*innerWidth,y=(-p.y*.5+.5)*innerHeight;let hide=(b.primary&&(selected?.main||selected?.name==='新主楼'))||p.z>1||p.z<0||x<20||x>innerWidth-20||y<20||y>innerHeight-45||labelOverlapsInterface(x,y,el,interfaceBounds)||occupied.some(o=>Math.abs(o.x-x)<90&&Math.abs(o.y-y)<25);el.style.visibility=hide?'hidden':'visible';if(!hide){el.style.left=x+'px';el.style.top=y+'px';occupied.push({x,y});}}
 const a=controls.target.clone().project(camera),b=controls.target.clone().add(new THREE.Vector3(50,0,0)).project(camera);let px=Math.hypot((b.x-a.x)*innerWidth/2,(b.y-a.y)*innerHeight/2);if(px<20||px>110){$('#scale-line').style.width='50px';const d=camera.position.distanceTo(controls.target),m=2*d*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))/innerHeight*50;$('#scale-text').textContent='约 '+Math.round(m)+' m';}else{$('#scale-line').style.width=px+'px';$('#scale-text').textContent='约 50 m';}}
}
setMode(mode);
const view=new URLSearchParams(location.search).get('view');
if(view==='main')selectBuilding('main');
else if(view==='court')selectBuilding(aliases.get('大平台'));
else overview();
if(tween){camera.position.copy(tween.to);controls.target.copy(tween.toTarget);tween=null;}controls.update();requestAnimationFrame(animate);debug.ready=true;$('#loading').style.opacity=0;setTimeout(()=>$('#loading').style.display='none',550);
}
