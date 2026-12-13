import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {createWorld,looks} from './studio-world.js';

const $=s=>document.querySelector(s);
const paths={
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 close:'M5 5l14 14M5 19 19 5',
 pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0 M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 compare:'M9 4H4a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5m6 0h5a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1h-5M12 2v20',
 map:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15',
 download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
 expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
 shrink:'M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5',
 orbit:'M19 15c2-1 3-2 3-3 0-2-4-4-10-4S2 10 2 12s5 4 10 4h2m-3-3 3 3-3 3M7 5l5-2 5 2',
 cube:'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5m-9 5v10',
 gate:'M2 20h20M4 19V5h16v14m-11 0v-6h6v6M8 9h1m6 0h1',
 court:'M12 20V9m-4 4H4a4 4 0 0 1 1-7 7.2 7.2 0 0 1 14 0 4 4 0 0 1 1 7h-4M6 21h12m-6-7-3-3m3 5 4-5',
 reset:'M3 10a9 9 0 1 1 2 8M3 4v6h6',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',
 star:'m12 2 3.1 6.3 7 1-5.1 5 1.2 7-6.2-3.4-6.2 3.4 1.2-7-5.1-5 7-1z',
 check:'M5 12l5 5 9-10'
};
const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[name]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon));
const key='buaa-main-look',stage=$('#stage'),canvas=$('#scene');
const pressed=(node,on)=>node.setAttribute('aria-pressed',String(on));
let saved=-1;
try{saved=looks.findIndex(([name])=>name===localStorage.getItem(key));}catch{}
const fromUrl=Number(new URLSearchParams(location.search).get('style'))-1;
let current=looks[fromUrl]?fromUrl:Math.max(0,saved),reference=current===0?1:0;
let compare=false,view=0,notifyTimer;
function message(value){
 clearTimeout(notifyTimer);
 $('#status').textContent=value;$('#status').hidden=false;
 notifyTimer=setTimeout(()=>$('#status').hidden=true,2100);
}
const cards=looks.map(([name],i)=>{
 const b=document.createElement('button');
 b.className='option';
 b.innerHTML='<canvas aria-hidden="true" width="720" height="450"></canvas><span><b>0'+(i+1)+'</b>'+name+'</span><i>'+icon('check')+'</i><i class="saved">'+icon('star')+'</i>';
 b.onclick=()=>choose(i);
 $('#options').append(b);
 for(const sel of [$('#left'),$('#right')])sel.add(new Option(name,i));
 return b;
});
const scenes=[];
function world(i){return scenes[i]??=createWorld(i);}
function refresh(){
 cards.forEach((b,i)=>{
   pressed(b,i===current);
   b.classList.toggle('favorite',i===saved);
   b.setAttribute('aria-label',(i+1)+' '+looks[i][0]+(i===saved?'，我的首选':''));
 });
 $('.detail h3').textContent=looks[current][0];$('.detail p').textContent=looks[current][1];
 pressed($('#choose'),saved===current);
 $('#choose span').textContent=saved===current?'已设为首选 · 点击取消':'设为我的首选';
 $('#left').value=reference;$('#right').value=current;
 $('#split').hidden=!compare;
 $('#compare span').textContent=compare?'退出对比':'对比画风';pressed($('#compare'),compare);
}
function choose(i){
 if(i===reference)reference=current;
 current=i;refresh();draw();
}
$('#left').onchange=e=>{
 const next=Number(e.target.value);if(next===current)current=reference;
 reference=next;refresh();draw();
};
$('#right').onchange=e=>choose(Number(e.target.value));
$('#compare').onclick=()=>{
 if(!compare&&saved>=0&&current!==saved)reference=saved;
 compare=!compare;refresh();resize();
};
$('#choose').onclick=()=>{
 const next=saved===current?-1:current;
 try{
   if(next<0)localStorage.removeItem(key);else localStorage.setItem(key,looks[next][0]);
   saved=next;refresh();message(next===-1?'已取消首选':'已保存「'+looks[next][0]+'」，下次优先展示');
 }catch{message('当前浏览器无法保存首选，请记下画风编号');}
};
let renderer;
try{
 renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
}catch(error){
 $('#status').textContent='无法显示三维样景，请启用浏览器硬件加速。';
 throw error;
}
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
const camera=new T.PerspectiveCamera(32,1,.1,300);
const controls=new OrbitControls(camera,canvas);
controls.enablePan=false;controls.minPolarAngle=.04;controls.maxPolarAngle=1.55;
controls.rotateSpeed=.66;controls.zoomSpeed=.85;
let w=1,h=1,pending=false,stacked=false;
function project(){
 const width=compare&&!stacked?Math.floor(w/2):w;
 const height=stacked?Math.floor(h/2):h;
 const lift=stacked?(view===0?.08:0):view===0?.066:view===1?.045:0;
 camera.setViewOffset(width,height,0,height*lift,width,height);
}
function render(){
 pending=false;
 const half=Math.floor((stacked?h:w)/2);
 renderer.setScissorTest(compare);
 function paint(id,x,y,width,height){
   renderer.setViewport(x,y,width,height);renderer.setScissor(x,y,width,height);
   renderer.render(world(id),camera);
 }
 if(stacked){
   paint(reference,0,half,w,h-half);
   paint(current,0,0,w,half);
 }else{
   if(compare)paint(reference,0,0,half,h);
   paint(current,compare?half:0,0,compare?w-half:w,h);
 }
 renderer.setScissorTest(false);
}
function draw(){
 if(pending)return;
 pending=true;requestAnimationFrame(render);
}
controls.addEventListener('change',draw);
function frame(i){
 view=i;project();
 const [angle,elevation,span,y,z]=[[.49,.49,46,.54,0],[.06,.166,30,3,2],[.26,1.12,21,1.5,0]][i];
 const r=Math.max(span/camera.aspect, i===0?36:i===1?17:22)/(2*Math.tan(Math.PI*16/180));
 controls.target.set(0,y,z);
 camera.position.setFromSphericalCoords(r,Math.PI/2-elevation,angle).add(controls.target);
 controls.minDistance=10;controls.maxDistance=Math.max(180,r*2);
 controls.update();
 document.querySelectorAll('[data-view]').forEach(b=>pressed(b,Number(b.dataset.view)===i));
 draw();
}
function resize(){
 w=stage.clientWidth;h=stage.clientHeight;
 if(!w||!h)return;
 renderer.setSize(w,h,false);
 const before=camera.aspect;
 stacked=compare&&(w<620?innerHeight>=innerWidth:w/h<1.04);
 stage.classList.toggle('stacked',stacked);
 $('#left').setAttribute('aria-label',stacked?'上方画风':'左边画风');
 $('#right').setAttribute('aria-label',stacked?'下方画风':'右边画风');
 project();
 const min=view===0?36:view===1?17:22,span=[46,30,21][view];
 const k=Math.max(span/camera.aspect,min)/Math.max(span/before,min);
 controls.maxDistance=Math.max(180,span/camera.aspect*3.6);
 camera.position.sub(controls.target).multiplyScalar(k).add(controls.target);
 controls.update();draw();
}
new ResizeObserver(resize).observe(stage);
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>frame(Number(b.dataset.view)));
$('#reset').onclick=()=>frame(view);
function zoom(k){
 camera.position.sub(controls.target).multiplyScalar(k).add(controls.target);controls.update();
}
$('#plus').onclick=()=>zoom(.8);$('#minus').onclick=()=>zoom(1.25);
$('#expand').onclick=()=>{
 const expanded=stage.classList.toggle('expanded');
 const b=$('#expand');pressed(b,expanded);
 b.querySelector('i').innerHTML=icon(expanded?'shrink':'expand');
 b.title=expanded?'退出放大':'放大预览';b.setAttribute('aria-label',b.title);
 if(expanded)canvas.focus();
 document.body.style.overflow=expanded?'hidden':'';
};
document.addEventListener('keydown',e=>{
 if(dialog.open||e.altKey||e.metaKey||e.ctrlKey||e.target.tagName==='SELECT')return;
 if(e.key==='Escape'&&stage.classList.contains('expanded'))$('#expand').click();
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault();choose((current+(e.key==='ArrowLeft'?5:1))%6);
   if(e.target.classList.contains('option'))cards[current].focus({preventScroll:true});
 }
 if(/^[1-6]$/.test(e.key))choose(Number(e.key)-1);
 if(e.key==='+'||e.key==='=')zoom(.8);
 if(e.key==='-')zoom(1.25);
});
$('#download').onclick=()=>{
 render();
 const a=document.createElement('a');
 a.download='北航新主楼-'+(compare?looks[reference][0]+'与':'')+looks[current][0]+'.png';
 a.href=canvas.toDataURL();a.click();
};
// Render each thumbnail once using the same renderer and a fixed camera.
const thumbCamera=new T.PerspectiveCamera(32,720/450,.1,200);
thumbCamera.position.set(21,23,40);thumbCamera.lookAt(0,.36,0);
thumbCamera.setViewOffset(720,450,0,27,720,450);
const dialog=$('dialog');
$('#gallery').onclick=()=>dialog.showModal();
$('#close').onclick=()=>dialog.close();
const tiles=cards.map((card,i)=>{
 const button=document.createElement('button');
 button.append(card.querySelector('canvas').cloneNode());
 const label=document.createElement('span');
 label.textContent='0'+(i+1)+'　'+looks[i][0];button.append(label);
 button.onclick=()=>{
   dialog.close();compare=false;choose(i);resize();frame(0);
   stage.scrollIntoView({block:'nearest'});
 };
 $('#sheet').append(button);return button;
});
$('#save-all').disabled=true;
$('#save-all').onclick=()=>{
 const sheet=document.createElement('canvas');
 sheet.width=2240;sheet.height=1060;
 const g=sheet.getContext('2d');
 g.fillStyle='white';g.fillRect(0,0,sheet.width,sheet.height);
 tiles.forEach((tile,i)=>{
   const x=20+(i%3)*740,y=20+Math.floor(i/3)*520;
   g.save();g.beginPath();g.roundRect(x,y,720,450,16);g.clip();
   g.drawImage(tile.querySelector('canvas'),x,y);g.restore();
   g.fillStyle='#182742';g.font='bold 27px "Microsoft YaHei",sans-serif';
   g.textAlign='center';g.fillText(tile.textContent,x+360,y+492);
 });
 const a=document.createElement('a');
 a.download='新主楼-六图总览.png';a.href=sheet.toDataURL();a.click();
};
function thumbnail(i){
 if(i>=cards.length){$('#save-all').disabled=false;return;}
 const target=cards[i].querySelector('canvas');
 const width=720/renderer.getPixelRatio(),height=450/renderer.getPixelRatio();
 const enlarge=canvas.width<720||canvas.height<450;
 if(enlarge)renderer.setSize(Math.ceil(width),Math.ceil(height),false);
 renderer.setViewport(0,0,width,height);
 renderer.setScissor(0,0,width,height);renderer.setScissorTest(true);
 renderer.render(world(i),thumbCamera);
 target.getContext('2d').drawImage(canvas,0,canvas.height-450,720,450,0,0,720,450);
 tiles[i].querySelector('canvas').getContext('2d').drawImage(target,0,0);
 if(enlarge)renderer.setSize(w,h,false);
 render();requestAnimationFrame(()=>thumbnail(i+1));
}
refresh();resize();frame(view);
requestAnimationFrame(()=>{ $('#status').hidden=true;thumbnail(0); });
