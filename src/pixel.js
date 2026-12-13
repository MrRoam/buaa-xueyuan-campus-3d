import {paintMap,styles,catalog,labels,getPlace} from './atlas.js';

const $=s=>document.querySelector(s);
const canvas=$('#map'),ctx=canvas.getContext('2d'),dialog=$('dialog');
const params=new URLSearchParams(location.search);
const key='buaa-atlas-style';
let fav=-1;
try{fav=styles.findIndex(([name])=>name===localStorage.getItem(key));}catch{}
let id=styles[Number(params.get('style'))-1]?Number(params.get('style'))-1:Math.max(0,fav);
let scene,focus=[-405,-170],zoom=1,fit,w,h,chosen=null,show=true,pending=false;
const cards=[],cached=new Map();
function world(i){
 if(!cached.has(i)){
   if(cached.size>=3)cached.delete([...cached.keys()].find(n=>n!==id));
   cached.set(i,paintMap(i));
 }
 return cached.get(i);
}
const clamp=(x,l,r)=>Math.max(l,Math.min(x,r));
const scale=()=>fit*zoom;
function position(){
 const [u,v]=scene.project(focus);
 return [Math.round(w*.5-u*scale()),Math.round(h*.5-v*scale())];
}
function redraw(){
 if(!pending){pending=true;requestAnimationFrame(draw);}
}
function resize(){
 w=innerWidth;h=innerHeight;
 const dpi=Math.min(devicePixelRatio,2);
 canvas.width=Math.round(w*dpi);canvas.height=Math.round(h*dpi);ctx.setTransform(dpi,0,0,dpi,0,0);
 fit=Math.min((w-12)/scene.cv.width,(h-(h<480?15:w<810?158:94))/scene.cv.height);
 fit=Math.max(.035,fit);redraw();
}
function backdrop(g,w,h,n){
 const base=styles[n][2];
 g.fillStyle=base;g.fillRect(0,0,w,h);
 if(n===0||n===1||n===3){
   const grad=g.createLinearGradient(0,0,0,h);
   grad.addColorStop(0,['#70bcf7','#8ed4ca','','#739bbc'][n]);grad.addColorStop(1,['#edffff','#ffffbf','','#fcfff7'][n]);
   g.fillStyle=grad;g.fillRect(0,0,w,h);
   for(let i=0;i<17;i++){
     const x=Math.floor((i*.417%1)*w)-46,y=Math.floor((i*.731%1)*h),s=w<650?1+i%2:2+i%4;
     g.fillStyle='#ffffff96';
     for(const [x1,y1,a,b]of [[0,0,43,4],[8,-4,29,4],[15,-8,16,4],[19,-10,8,2],[-8,6,23,2],[47,0,5,2]])g.fillRect(x+x1*s,y+y1*s,a*s,b*s);
   }
 }else{
   g.fillStyle=n===4?'#78442333':'#9bd9ff83';
   for(let i=0;i<1250;i++)g.fillRect(i*617%w,(i**2*13+i*137)%h,1+i%2,1);
 }
}
let marks=[];
function flight(g,x,y,k){
 // A biplane above the clouds, drawn in the same grid as the campus.
 const plane=[
 '                  WWWWWW    ',
 '                WWRRRRRRW   ',
 '         BBBBBBBBBBBBBBBBB  ',
 '          RBBRRRRRRRRRBBB   ',
 '            B      B     S  ',
 '    BB      B  BB  B     S  ',
 '   BRB      B BPPB B RRRBS  ',
 '   BRBBBBBBBBBBBBBBRRWWRBSS ',
 '  BRRRRRRWWWWWWWWWRRRRRRBYB ',
 '   BBBBBBBBBBBBBRRRRRRBBBSS ',
 '           B BRRBBBBBB   S  ',
 '         RRRRRRRRRRBBB   S  ',
 '         BBBBBBBBBBB        ',
 '            B     B         ',
 '           BBB   BBB        ',
 '            B     B         '
 ];
 const palette={W:'#fffbe5',B:'#243956',R:'#ef5a3d',P:'#ffce7b',S:'#677da0',Y:'#ffbd3f'};
 g.save();g.translate(Math.floor(x),Math.floor(y));g.scale(k,k);
 g.beginPath();g.moveTo(-160,26);g.bezierCurveTo(-103,45,-40,10,-57,1);g.bezierCurveTo(-76,-10,-96,36,-2,8);
 g.lineWidth=1;g.setLineDash([4,3]);g.strokeStyle='#fffdeb';g.stroke();
 plane.forEach((row,v)=>[...row].forEach((p,u)=>{if(p!==' '){g.fillStyle=palette[p];g.fillRect(u,v,1,1);}}));
 g.restore();
}
function draw(){
 pending=false;
 backdrop(ctx,w,h,id);
 const [u,v]=position(),k=scale();
 ctx.imageSmoothingEnabled=k<1||id>1;
 ctx.imageSmoothingQuality=k<.45?'high':'low';
 ctx.drawImage(scene.cv,u,v,Math.round(k*scene.cv.width),Math.round(k*scene.cv.height));
 if(zoom===1&&id<2&&h>=580&&(w>=900||w<560))flight(ctx,w<650?w*.42:w*.17,h*.224,w>=1250?3:2);
 marks=[];
 const regions=[...document.querySelectorAll('header>.panel,.rail,nav,footer,#place:not([hidden])')].map(el=>el.getBoundingClientRect());
 function mark(place,active){
   const target=scene.targets.find(t=>t.o===place);
   const [a,b]=target?.anchor||scene.project(place.pt,place.name==='新主楼'?32:0);
   const x=Math.round(u+a*k),y=Math.round(v+b*k);
   const name=place.name.replace('北京航空航天博物馆','航空航天博物馆').replace('北航图书馆','图书馆');
   ctx.font='bold '+(w<600?11:13)+'px "Microsoft YaHei", sans-serif';
   const size=Math.ceil(ctx.measureText(name).width/2)+9;
   const left=x-size,right=x+size,top=y-36,bottom=y-11;
   if(!active&&(left<4||right>w-5||top<4||bottom>h-4||regions.some(r=>r.left<right+9&&r.right>left-9&&r.top<bottom+10&&r.bottom>top-10)))return;
   const fill=active?'#ffcd4b':id===2?'#1d2853':'#fff9df';
   ctx.fillStyle=id===2?'#65ffff':'#202c46';
   ctx.fillRect(left-2,top-2,size*2+4,29);
   ctx.fillRect(x-5,bottom,10,6);ctx.fillRect(x-2,bottom+5,4,4);
   ctx.fillStyle=fill;ctx.fillRect(left,top,size*2,24);ctx.fillRect(x-3,bottom-2,6,6);
   ctx.fillStyle=!active&&id===2?'#fff':'#192944';ctx.textAlign='center';ctx.fillText(name,x,top+17);
   const box={left,right,top,bottom,place};regions.push(box);marks.push(box);
 }
 if(chosen)mark(chosen,true);
 if(show){
   const visible=scene.cv.width*k<600?labels.slice(0,4):labels;
   for(const place of visible)if(place!==chosen)mark(place,false);
 }
}
function refresh(){
 $('#current').title=styles[id][1];
 $('#current').innerHTML='<b>0'+(id+1)+'</b>'+styles[id][0];
 cards.forEach((b,i)=>{
   b.setAttribute('aria-pressed',String(i===id));
   b.querySelector('strong').textContent=(fav===i?'★ ':'')+'0'+(i+1)+'　'+styles[i][0];
 });
 $('#favorite').textContent=fav===id?'★ 取消首选':'☆ 设为首选';
}
function switchTo(i){
 id=(i+styles.length)%styles.length;
 scene=world(id);refresh();resize();
}
function reset(){
 zoom=1;focus=[-405,-170];clear();redraw();
}
function clear(){
 chosen=null;$('#place').hidden=true;$('#q').value='';$('#matches').hidden=true;redraw();
}
function locate(place){
 if(!place)return;
 chosen=place;focus=place.pt.slice();
 const span=place.name==='新主楼'?[560,381]:[404,285];
 zoom=clamp(Math.min(w/span[0],h/span[1])/fit,1.55,maxZoom());
 $('#place strong').textContent=place.name;$('#place').hidden=false;
 $('#matches').hidden=true;$('#q').blur();redraw();
}
const maxZoom=()=>Math.max(9,6/fit);
function restrict(){
 focus[0]=clamp(focus[0],-1000,190);focus[1]=clamp(focus[1],-730,390);redraw();
}
function zoomBy(f,x=w/2,y=h/2){
 const old=scale();
 zoom=clamp(zoom*f,1,maxZoom());if(zoom===1){reset();return;}
 const [u,v]=scene.project(focus),k=1/old-1/scale();
 focus=scene.inverse([u+(x-w/2)*k,v+(y-h/2)*k]);restrict();
}
const contacts=new Map();
let tap;
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId);
 contacts.set(e.pointerId,[e.clientX,e.clientY]);
 tap=contacts.size===1?[e.clientX,e.clientY]:null;
};
canvas.onpointermove=e=>{
 if(!contacts.has(e.pointerId))return;
 const [x,y]=contacts.get(e.pointerId);
 contacts.set(e.pointerId,[e.clientX,e.clientY]);
 if(tap&&Math.hypot(tap[0]-e.clientX,tap[1]-e.clientY)>4)tap=null;
 if(contacts.size===2){
   const [a,b]=[...contacts].find(([i])=>i!==e.pointerId)[1];
   zoomBy(Math.hypot(a-e.clientX,b-e.clientY)/Math.max(1,Math.hypot(a-x,b-y)),(a+x)/2,(b+y)/2);
 }else if(!tap){
   const [u,v]=scene.project(focus);
   focus=scene.inverse([u-(e.clientX-x)/scale(),v-(e.clientY-y)/scale()]);restrict();
 }
};
canvas.onpointercancel=e=>{tap=null;contacts.delete(e.pointerId);};
canvas.onpointerup=e=>{
 contacts.delete(e.pointerId);
 if(!tap)return;
 const [x,y]=tap;tap=null;
 const [u,v]=position();
 const place=marks.find(r=>x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom)?.place||scene.hit([(x-u)/scale(),(y-v)/scale()]);
 if(place)locate(place);else clear();
};
canvas.onwheel=e=>{e.preventDefault();zoomBy(Math.exp(-e.deltaY*.0014),e.clientX,e.clientY);};
$('#near').onclick=()=>locate(getPlace('新主楼'));
$('#prev').onclick=()=>switchTo(id-1);$('#next').onclick=()=>switchTo(id+1);
$('#fit').onclick=reset;$('#place button').onclick=clear;
$('#plus').onclick=()=>zoomBy(1.45);$('#minus').onclick=()=>zoomBy(1/1.45);
$('#labels').onclick=()=>{show=!show;$('#labels').setAttribute('aria-pressed',String(show));redraw();};
addEventListener('resize',resize);
addEventListener('keydown',e=>{
 if(dialog.open||e.ctrlKey||e.altKey||e.metaKey||e.target.tagName==='INPUT')return;
 if(/^[1-6]$/.test(e.key))switchTo(+e.key-1);
 if(e.key==='Home'||e.key==='Escape')reset();
 if(e.key==='+'||e.key==='=')zoomBy(1.4);
 if(e.key==='-')zoomBy(1/1.4);
 const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key];
 if(delta){e.preventDefault();const [x,y]=scene.project(focus);focus=scene.inverse([x+delta[0]*60/scale(),y+delta[1]*60/scale()]);restrict();}
});
const q=$('#q'),list=$('#matches');
function matches(){
 const txt=q.value.trim().replace(/^(新主楼)?大平台$/,'新主楼会议中心').replace(/^老主楼$/,'主楼').replace(/([a-g])座/i,(_,s)=>s.toUpperCase()+'座');
 return catalog.filter(o=>o.name.includes(txt)).sort((a,b)=>Number(b.name===txt)-Number(a.name===txt)).slice(0,9);
}
function suggest(){
 list.replaceChildren();list.hidden=false;
 for(const o of matches()){
   const b=document.createElement('button');b.type='button';b.textContent=o.name;b.onclick=()=>locate(o);list.append(b);
 }
 if(!list.children.length)list.textContent='没有找到，试试“图书馆”';
}
q.oninput=q.onfocus=suggest;
q.onkeydown=e=>{if(e.key==='Escape'){list.hidden=true;q.blur();}};
$('form').onsubmit=e=>{e.preventDefault();if(q.value.trim())locate(matches()[0]);else suggest();};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('form'))list.hidden=true;});

function download(c,title){
 c.toBlob(blob=>{
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=title+'.png';a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),10000);
 });
}
$('#save').onclick=()=>{
 const c=document.createElement('canvas');c.width=scene.cv.width;c.height=scene.cv.height;
 const g=c.getContext('2d');backdrop(g,c.width,c.height,id);g.drawImage(scene.cv,0,0);
 g.fillStyle='#fff9e8';g.fillRect(14,c.height-40,461,31);g.fillStyle='#23334b';g.font='16px sans-serif';
 g.fillText('北航学院路 · '+styles[id][0]+'    © OpenStreetMap contributors',22,c.height-19);
 download(c,'学院路-'+styles[id][0]);
};

const ready=new Set();
styles.forEach(([name,desc],i)=>{
 const card=document.createElement('button');
 card.innerHTML='<canvas width="720" height="450"></canvas><strong></strong><span>'+desc+'</span>';
 card.onclick=()=>{dialog.close();switchTo(i);};
 $('#grid').append(card);cards.push(card);
});
function previews(){
 const i=cards.findIndex((_,n)=>!ready.has(n));
 if(i<0){$('#all').disabled=false;return;}
 const c=cards[i].querySelector('canvas'),g=c.getContext('2d'),s=world(i);
 const [x,y]=s.project(i===0||i===2?[-141,-102]:i===3?[-152,-100]:[-135,-55]);
 const factor=i===0||i===2?.82:i===3?.79:.85;
 backdrop(g,c.width,c.height,i);
 g.drawImage(s.cv,360-x*factor,220-y*factor,s.cv.width*factor,s.cv.height*factor);
 ready.add(i);requestAnimationFrame(previews);
}
$('#all').disabled=true;
$('#current').onclick=$('#gallery').onclick=()=>{
 dialog.showModal();requestAnimationFrame(previews);
};
$('#close').onclick=()=>dialog.close();
$('#favorite').onclick=()=>{
 const next=fav===id?-1:id;
 try{
   if(next<0)localStorage.removeItem(key);else localStorage.setItem(key,styles[id][0]);
   fav=next;refresh();
 }catch{$('#favorite').textContent='本机无法保存';}
};
$('#all').onclick=()=>{
 const c=document.createElement('canvas');c.width=2240;c.height=1090;
 const g=c.getContext('2d');g.fillStyle='#fff9e5';g.fillRect(0,0,c.width,c.height);
 cards.forEach((b,i)=>{
   const x=20+i%3*740,y=20+Math.floor(i/3)*520;
   g.drawImage(b.querySelector('canvas'),x,y);g.fillStyle='#1c2c47';g.font='bold 27px "Microsoft YaHei"';
   g.textAlign='center';g.fillText('0'+(i+1)+'　'+styles[i][0],x+360,y+492);
 });
 g.font='18px sans-serif';g.fillText('北航学院路 · 局部预览     © OpenStreetMap contributors',1120,1070);
 download(c,'学院路-六种画风');
};
switchTo(id);
if(w<600&&h>w*1.18&&!params.has('all')){
 focus=[-323,-149];zoom=id===0||id===2?2.8:1.83;
}
if(params.get('place'))locate(getPlace(params.get('place')));
if(params.has('gallery'))$('#gallery').click();
