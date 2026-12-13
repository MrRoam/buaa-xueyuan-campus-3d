import data from '../data/campus.geojson';
import {parentWay,buildingSpec} from './campus-details.js';

export const styles=[
 ['云端像素城','斜视像素建筑、树丛和跑道，校园漂浮在云海上。','#a4dffa'],
 ['春日冒险村','俯视的像素小镇，陶瓦屋顶、樱花与乡间小径。','#efdfad'],
 ['全息夜城','发光的道路、霓虹楼体与屋顶天线。','#070e26'],
 ['剪纸雪镇','折叠屋面、白纸叠层、冷杉和长长的投影。','#bbcddb'],
 ['航海藏宝图','羊皮纸上的城堡、旗帜、山林和古老航线。','#e7c48d'],
 ['主板宇宙','芯片变成大楼，金属引脚和铜箔走线串起校园。','#102938']
];
// All drawings use the same local metres and display limits as the 3D map.
const XY=([lon,lat])=>[(lon-116.34565)*111319.49*Math.cos(39.979*Math.PI/180),(39.979-lat)*111319.49];
const terrain=[],roads=[],buildings=[],places=[];
const center=r=>r.slice(0,-1).reduce(([u,v],[x,z])=>[u+x/(r.length-1),v+z/(r.length-1)],[0,0]);
const inside=([x,z])=>x>-996&&x<186&&z>-726&&z<386;
const heights={'主楼':23,'主南':19,'主北':19,'北航图书馆':24,'北航世宁大厦':60,'柏彦大厦':56,'致真大厦':72,'唯实大厦':65,'体育馆':20};
for(const {id,properties:p,geometry:g} of data.features){
 const rings=g.type==='Polygon'?g.coordinates.map(r=>r.map(XY)):null;
 const r=rings?.[0],pt=r&&center(r);
 if(p.highway&&p.tunnel!=='yes'&&!(+p.layer<0)){
   const line=r||(g.type==='LineString'&&g.coordinates.map(XY));
   if(!line)continue;
   const walk=/^(footway|pedestrian|steps|cycleway|path)$/.test(p.highway);
   const w=Math.min(19,Number(p.width)||(walk?3:/trunk|primary/.test(p.highway)?14:p.highway==='service'?6:9));
   roads.push({line,w,walk,area:!!r});
 }
 if(!rings)continue;
 if(['track','pitch','playground','park'].includes(p.leisure)||p.natural==='water'||['grass','forest'].includes(p.landuse)){
   terrain.push({p,rings,r,pt});continue;
 }
 if(!p.building||+p.layer<0||+p.level<0||!inside(pt))continue;
 let name=p.name||'未命名建筑';
 if(name==='培训中心')name='九号楼（原培训中心）';
 if(/^\d+公寓$/.test(name))name='学生'+name;
 if(/^way\/7395203(08|09|10|11|12|13|16|17|18)$/.test(id)||id==='way/485050586')name='大运村'+name;
 const main=name.startsWith('新主楼');
 const b={name,id,rings,r,pt,main,...buildingSpec({p},name,heights)};
 if(main)b.height=name.includes('会议')?7:41;
 if(!parentWay.has(id))buildings.push(b);
 if(name!=='未命名建筑')places.push(b);
}
roads.sort((a,b)=>a.w-b.w);
terrain.sort((a,b)=>Number(a.p.leisure==='pitch')-Number(b.p.leisure==='pitch'));
const special=[['新主楼',-6,9],['体育场',-510,16],['绿园',-391,-385],['大运村',-466,261],['教学区',-167,-445],['家属区',-830,-300],['运动区',-440,6],['北区',-450,-580]];
export const catalog=[...special.map(([name,x,z])=>({name,pt:[x,z]})),...places];
export const getPlace=name=>catalog.find(b=>b.name===name);
export const labels=['新主楼','北航图书馆','主楼','体育场','合一楼','大运村','家属区','学生13公寓','北航校医院','体育馆','北京航空航天博物馆','游泳馆','绿园','晨兴音乐厅','北区食堂'].map(getPlace).filter(Boolean);
const bounds=[[-1000,-730],[190,-730],[190,390],[-1000,390]];
const tau=2*Math.PI;
const rect=(x,z,w,d)=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2],[x-w/2,z-d/2]];
const oval=(x,z,w,d)=>Array.from({length:65},(_,i)=>[x+w*Math.cos(i*tau/64),z+d*Math.sin(i*tau/64)]);
function rng(seed){return ()=>((seed=seed*16807%2147483647)/2147483647);}

export function paintMap(id){
 const [city,village,neon,paper,old,chip]=styles.map((_,i)=>i===id);
 const iso=city||neon;
 const [a,b,c,d]=iso?[1,-1,.5,.5]:paper?[1.29,-.44,.26,.87]:[1.44,.055,-.044,village?1.12:1.27];
 const w=Math.ceil(Math.abs(a)*1190+Math.abs(b)*1120)+96;
 const h=Math.ceil(Math.abs(c)*1190+Math.abs(d)*1120)+156;
 function project([x,z],height=0){
   return [Math.round(w/2+a*(x+405)+b*(z+170)),Math.round(h/2+22+c*(x+405)+d*(z+170)-height)];
 }
 function inverse([x,y]){
   const u=x-w/2,v=y-h/2-22,m=a*d-b*c;
   return [(d*u-b*v)/m-405,(a*v-c*u)/m-170];
 }
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;
 const g=cv.getContext('2d'),rand=rng(173);
 const pick=arr=>arr[Math.floor(rand()*arr.length)];
 const dot=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
 const at=(pt,y=0)=>project(pt,y);
 const translated=(r,dy=0,dx=0)=>r.map(([x,y])=>[x+dx,y+dy]);
 function path(r,close=true){
   g.beginPath();for(const [x,y] of r)g.lineTo(x,y);if(close)g.closePath();
 }
 function poly(r,color,edge,weight=1){
   path(r);g.fillStyle=color;g.fill('evenodd');
   if(edge){g.strokeStyle=edge;g.lineWidth=weight;g.stroke();}
 }
 function line(r,color,weight=1,dash=[]){
   path(r,false);g.setLineDash(dash);g.strokeStyle=color;g.lineWidth=weight;g.stroke();g.setLineDash([]);
 }
 function disk(x,y,r,color,edge){
   g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=color;g.fill();
   if(edge){g.lineWidth=1.6;g.strokeStyle=edge;g.stroke();}
 }
 function flat(r,fill,stroke,size){poly(r.map(p=>at(p)),fill,stroke,size);}
 const ground=['#90d181','#9cdb74','#0c1835','#dcecf2','#ebcf9a','#0c4b46'][id];
 const ink=['#374b66','#593846','#53e7ff','#7192ad','#643c2b','#102633'][id];
 const border=bounds.map(p=>at(p));
 if(iso||paper){
   for(let j=26;j>0;j--){
     poly(translated(border,j),neon?j%9===0?'#1adaff':'#183557':paper?j%6===0?'#adbed2':'#f8fcfc':j>21?'#534869':j>13?'#976952':j>7?'#d89a64':'#59975c');
   }
 }
 poly(border,ground,ink,4);
 g.save();path(border);g.clip();
 if(neon||chip){
   for(let x=-1000;x<=190;x+=20)line([at([x,-730]),at([x,390])],chip?'#235e50':'#17345b');
   for(let z=-730;z<=390;z+=20)line([at([-1000,z]),at([190,z])],chip?'#235e50':'#17345b');
 }else{
   for(let i=0;i<(old||paper?140000:26000);i++){
     const x=Math.floor(rand()*w),y=Math.floor(rand()*h);
     if(old||paper)dot(x,y,rand()*3+1,1,rand()<.5?'#4b250f16':'#ffffff2e');
     else{
       dot(x,y,3,1,'#508e604d');dot(x+2,y-2,2,2,'#dbf38283');
       if(rand()<.045){dot(x,y,3,3,pick(['#fff0ae','#ffe6e5','#f68a8b']));dot(x+5,y+3,2,2,'#fff1b5');}
     }
   }
 }
 for(const {p,r,pt} of terrain){
   const water=p.natural==='water',track=p.leisure==='track',sport=p.leisure==='pitch'||track||p.leisure==='playground';
   if(!sport&&!water){flat(r,neon?'#113953':chip?'#06443c':old?'#a3925748':paper?'#b3d9db':'#68bb79');continue;}
   const shape=r.map(p=>at(p));
   if(chip){poly(shape,'#133032','#e8bb65',3);continue;}
   if(water){
     poly(shape,neon?'#03426a':old?'#96b4aa':paper?'#84c9e0':'#4bc4dc',neon?'#45faff':old?ink:'#377586',4);
     g.save();path(shape);g.clip();
     const [x,y]=at(pt);
     for(let i=0;i<105;i++)dot(x+rand()*150-75,y+rand()*128-64,rand()*9+2,2,'#edffffaa');
     g.restore();continue;
   }
   const lawn=neon?'#113454':old?'#d6bf8b':paper?'#8ec7bc':'#51b881';
   const paint=neon?'#53fff0':old?ink:'#fffde6';
   poly(shape,neon?'#1e214c':old?'#dbc293':track?'#da6554':p.sport==='soccer'?lawn:p.sport==='tennis'?'#439da7':'#589fc2',paint,2);
   if(track){
     const ring=(k)=>r.map(([x,z])=>at([pt[0]+(x-pt[0])*k,pt[1]+(z-pt[1])*(.42+.58*k)]));
     poly(ring(.72),lawn,paint,2);
     for(let j=0;j<4;j++)line(ring(.78+j*.052),paint,1);
   }else{
     const xs=r.map(v=>v[0]),zs=r.map(v=>v[1]);
     const l=Math.min(...xs)+2,t=Math.min(...zs)+2,u=Math.max(...xs)-2,v=Math.max(...zs)-2;
     const x=(l+u)/2,z=(t+v)/2,W=u-l,H=v-t;
     if(Math.min(W,H)<6)continue;
     g.save();path(shape);g.clip();
     const sportLine=r=>line(r.map(v=>at(v)),paint,1.35);
     if(p.sport==='soccer')for(let j=0;j<10;j+=2)flat(rect(x,t+H*(j+.5)/10,W,H/10),'#ffffff18');
     sportLine(rect(x,z,W*.93,H*.92));
     sportLine(H>W?[[l,z],[u,z]]:[[x,t],[x,v]]);
     if(p.sport==='soccer'||p.sport==='basketball'){
       sportLine(oval(x,z,Math.min(W,H)*.13,Math.min(W,H)*.13));
       for(const s of [-1,1])sportLine(H>W?rect(x,z+s*H*.401,W*.46,H*.12):rect(x+s*W*.405,z,W*.12,H*.46));
     }
     g.restore();
   }
 }
 // Roads are drawn in passes so that intersections share a single surface.
 const tracks=roads.map(o=>({...o,r:o.line.map(p=>at(p))}));
 g.lineJoin='round';g.lineCap='round';
 for(const pass of [0,1,2])for(const {r,w:width,walk,area} of tracks){
   if(area){if(pass===0)poly(r,old?'#c89f66':neon?'#164da5':chip?'#b29454':'#f6e1af');continue;}
   if(old){if(pass===1)line(r,walk?'#a47a50':'#774a34',walk?1.4:2.6,walk?[3,6]:[9,6]);continue;}
   if(chip){
     if(pass===0)line(r,'#05372f',walk?5:10);
     if(pass===1)line(r,walk?'#bf9045':'#f7c46b',walk?1.5:5);
     if(pass===2){if(!walk)line(r,'#855828',1.6);for(const [x,y] of [r[0],r.at(-1)])disk(x,y,walk?2.5:4,'#152b2f','#f5c35b');}
     continue;
   }
   const size=width*(iso?1.18:1.39);
   if(pass===0)line(r,neon?'#182d62':paper?'#adc4d0':village?'#b7815b':'#91af90',size+3);
   if(pass===1)line(r,neon?walk?'#24559c':'#3e9cc4':village?walk?'#f8d28a':'#edb476':paper?'#fefdf6':walk?'#f8dfb4':'#828da1',size);
   if(pass===2&&!walk)line(r,neon?'#a0faff':village?'#ffdc94':paper?'#c1d2db':'#fff5c6',neon?1.8:1.3,[6,7]);
 }
 g.lineCap='butt';

 if(city||village){
   for(const {line:pts,walk}of roads)for(let i=1;i<pts.length;i++){
     const [x,z]=pts[i-1],dx=pts[i][0]-x,dz=pts[i][1]-z;
     if(Math.hypot(dx,dz)<27||rand()>.4)continue;
     const [X,Y]=at([x+dx*.56,z+dz*.56]);
     if(!walk&&city){
       const car=pick(['#f05953','#ffdc5b','#fff8da','#98d7fb']);
       const s=Math.abs(dx)>Math.abs(dz)?1:-1;
       const shape=['   xxxx      ','  xcwwwxx    ',' xcccwwwwxx  ','xggxcccccwx  ','xcggxxccggxx ','xccgggxggggx ',' xccccxxxxcx ','  xxcccccylx ','   xoxccylx  ','    xxcyxx   ','      xx     '];
       const pal={x:ink,w:'#fffce1',c:car,g:'#79c2dd',o:'#94a2a3',y:'#ffe484',l:car};
       shape.forEach((row,i)=>[...row].forEach((k,j)=>{if(k!==' ')dot(X+(j-6)*s,Y+i-7,1,1,pal[k]);}));
     }else{
       dot(X-3,Y-1,7,2,'#305d6566');dot(X-2,Y-8,5,9,ink);
       dot(X-3,Y-10,7,5,pick(['#763f3c','#413651','#eec16b']));
       dot(X,Y-1,1,2,'#dda864');
       dot(X-2,Y-7,5,3,'#ffdaa3');dot(X-1,Y-6,1,1,ink);dot(X+1,Y-6,1,1,ink);dot(X-2,Y-4,5,3,pick(['#ff645e','#4275ce','#fff8ef']));
     }
   }
 }
 g.restore();
 // Keep vegetation out of buildings, streets, water and sports grounds.
 const mask=document.createElement('canvas');mask.width=1190;mask.height=1120;
 const m=mask.getContext('2d');m.translate(1000,730);
 function reserve(r,size,solid=true){
   m.beginPath();for(const [x,z]of r)m.lineTo(x,z);
   if(solid)m.fill();m.lineWidth=size;m.stroke();
 }
 for(const f of terrain)if(f.p.natural==='water'||['track','pitch','playground'].includes(f.p.leisure))reserve(f.r,8);
 for(const {line:r,w,area}of roads)reserve(r,w+4,area);
 for(const o of buildings)reserve(o.r,9);
 reserve(rect(-6,3,76,182),3);
 reserve(rect(-6,3,148,12),3);
 const pixels=m.getImageData(0,0,1190,1120).data;
 const sorted=[],targets=[];
 function object(pt,draw){sorted.push({depth:at(pt)[1],draw});}
 function tree(x,y,t){
   if(neon){
     disk(x,y,5,'#05365d','#20bbaa');line([[x,y],[x,y-9]],'#32e9cc',2);disk(x,y-10,2,'#7affec');return;
   }
   if(old){
     poly([[x-7,y],[x,y-t],[x+7,y]],'#a79d66',ink);
     line([[x,y+3],[x,y-t+5],[x-5,y-3],[x,y-6],[x+4,y-3]],ink,1.3);return;
   }
   if(paper){
     poly([[x-3,y],[x+10,y+7],[x+17,y+6],[x+5,y-3]],'#34557f42');
     for(let i=0;i<3;i++){
       const q=y-i*t*.25,r=(.34-i*.054)*t;
       poly([[x-r,q],[x,q-t*.65],[x+r,q],[x,q+3]],i===2?'#fcffff':'#418681');
       poly([[x,q+3],[x,q-t*.65],[x+r,q]],i===2?'#b5dce6':'#255b61');
     }
     return;
   }
   const pink=village&&rand()<.42;
   const colors=pink?['#88475b','#d45c84','#ff9ab4','#ffd4cf','#fff2e4']:
     rand()<.53?['#23435b','#226958','#32a869','#80d166','#d3f77f']:['#2b4946','#3c7950','#69b74e','#ade14e','#eef887'];
   const sprite=['      00      ','    003300    ','   03343430   ','  0433332330  ',' 034332233320 ',' 033223333220 ','03222343223210','02333322222110','02232222211210',' 012211211110 ','  0111101110  ','   00000000   ','      55      ','      55      '];
   const scale=t>19?2:1;
   dot(x-5*scale,y-scale,13*scale,2*scale,'#32585555');
   const sx=x-7*scale,sy=y-14*scale;
   for(let i=0;i<sprite.length;i++){
     const row=sprite[i];
     for(let j=0;j<row.length;){
       const k=row[j];let end=j+1;
       while(end<row.length&&row[end]===k)end++;
       if(k!==' ')dot(sx+j*scale,sy+i*scale,(end-j)*scale,scale,k==='5'?'#774136':colors[+k]);
       j=end;
     }
   }
 }
 const taken=new Set();
 function plant(x,z){
   x=Math.round(x);z=Math.round(z);
   if(x<-990||x>180||z<-720||z>380||pixels[((z+730)*1190+x+1000)*4+3])return;
   const key=Math.floor(x/13)*1000+Math.floor(z/13);
   if(taken.has(key))return;taken.add(key);
   const t=13+rand()*10,pt=[x,z],[X,Y]=at(pt);
   object(pt,()=>tree(X,Y,t));
 }
 if(!chip){
   for(const {line:r,w,walk}of roads){
     if(walk)continue;
     for(let j=1;j<r.length;j++){
       const [x,z]=r[j-1],dx=r[j][0]-x,dz=r[j][1]-z,l=Math.hypot(dx,dz);
       for(let t=7;t<l;t+=16)for(const k of [-1,1])plant(x+(dx*t-k*dz*(w/2+6))/l,z+(dz*t+k*dx*(w/2+6))/l);
     }
   }
   for(let i=0;i<(old||neon?1550:4000);i++)plant(rand()*1190-1000,rand()*1120-730);
 }else{
   for(let i=0;i<1800;i++){
     const x=Math.floor(rand()*117)*10-990,z=Math.floor(rand()*109)*10-720;
     if(pixels[((z+730)*1190+x+1000)*4+3])continue;
     const [X,Y]=at([x,z]);
     if(rand()<.4){disk(X,Y,5,'#99b5ad','#143f39');disk(X,Y,3,'#274f53');}
     else{dot(X-7,Y-3,14,6,'#c9c6a0');dot(X-4,Y-3,8,6,pick(['#303033','#af702b','#3577a0']));}
   }
 }
 function tower(o){
   const {pt,r,name,main,kind}=o;
   const home=kind==='home',landmark=main||kind==='heritage'||kind==='library';
   const H=chip?6:old?12:Math.round(Math.min(75,o.height*(neon?1.37:village?.94:1.1)));
   const base=r.map(p=>at(p)),roof=translated(base,-H),[x,y]=at(pt,H);
   const minX=Math.min(...roof.map(q=>q[0])),maxX=Math.max(...roof.map(q=>q[0]));
   const minY=Math.min(...roof.map(q=>q[1])),maxY=Math.max(...roof.map(q=>q[1]));
   const W=maxX-minX,D=maxY-minY;
   const hit=new Path2D();
   function include(points){
     let area=0;
     points.forEach(([x,y],j)=>{const [u,v]=points[(j+1)%points.length];area+=x*v-y*u;});
     const list=area<0?[...points].reverse():points;
     hit.moveTo(...list[0]);for(const p of list.slice(1))hit.lineTo(...p);hit.closePath();
   }
   include(roof);
   targets.push({o:o.owner||o,hit,anchor:[x,y]});
   if(old){
     poly(base,'#9a6e3538','#80532f',1.3);
     g.save();path(base);g.clip();
     for(let t=minX-D;t<maxX;t+=6)line([[t,minY],[t+D,maxY]],'#77462844');
     g.restore();
     if(home||(!landmark&&W<72)){
       for(let k=0;k<Math.min(4,Math.ceil(W/31));k++){
         const xx=x+(k-1)*13,yy=y+(k%2)*7;
         const cottage=[[xx-8,yy],[xx-8,yy-12],[xx+8,yy-12],[xx+8,yy]];
         poly(cottage,'#f9dfaa',ink,1.4);include(cottage);
         poly([[xx-11,yy-10],[xx-4,yy-19],[xx+7,yy-19],[xx+11,yy-10]],k%2?'#bd693b':'#78816a',ink,1.4);
         dot(xx-5,yy-7,3,7,ink);dot(xx+2,yy-7,3,3,ink);
       }
       return;
     }
     const w=Math.max(10,Math.min(W*.42,landmark?52:29)),h=landmark?36:home?15:20;
     const u=x-w/2,v=y+10;
     dot(u,v-h,w,h,'#f7dfad');line([[u,v],[u,v-h],[u+w,v-h],[u+w,v],[u,v]],ink,2);
     for(let i=0;i<w-4;i+=5)dot(u+i+2,v-h+5,2,4,ink);
     for(const a of [u,u+w]){
       const size=h*.26;
       poly([[a-size,v],[a-size,v-h-3],[a+size,v-h-3],[a+size,v]],'#f7dc9e',ink,1.8);
       poly([[a-size-3,v-h-3],[a,v-h*1.75],[a+size+3,v-h-3]],landmark?'#bb4631':'#6b7970',ink,1.8);
       dot(a-1,v-h+2,2,5,ink);
       if(landmark){
         line([[a,v-h*1.75],[a,v-h*1.75-10]],ink,1.5);
         poly([[a,v-h*1.75-10],[a+12,v-h*1.75-7],[a,v-h*1.75-4]],'#bf3a23');
       }
     }
     dot(x-3,v-9,6,9,ink);disk(x,v-9,3,ink);
     include([[u-7,v],[u-7,v-h*1.8],[u+w+7,v-h*1.8],[u+w+7,v]]);return;
   }
   const glass=main||kind==='tower'||/游泳|体育馆/.test(name);
   const roofColor=glass?'#5ba9be':home?pick(['#e57356','#cd5a54','#e88e52']):landmark?'#437eb2':pick(['#7791ae','#71a4aa','#e99366']);
   const light=village?'#fff2c1':glass?'#7bd6de':'#fff0c7',shade=village?'#df914c':glass?'#4a97bb':'#d49b74';
   const trim=neon?main?'#ff75e1':home?'#8c83ff':'#40e9ff':ink;
   if(!neon)poly(translated(base,paper?H*.62:6,paper?H*.54:9),paper?'#476a9663':'#26385355');
   const walls=[];
   for(let i=1;i<base.length;i++){
     const A=base[i-1],B=base[i],dx=B[0]-A[0],dy=B[1]-A[1];
     if(!dx&&!dy)continue;
     walls.push({A,B,dx,dy,order:A[1]+B[1]});
   }
   walls.sort((a,b)=>a.order-b.order);
   for(const {A,B,dx,dy}of walls){
     const side=dy*dx>0,face=[A,B,[B[0],B[1]-H],[A[0],A[1]-H]];
     include(face);
     poly(face,chip?'#09141e':neon?side?'#263478':'#101634':paper?side?'#7391ad':'#f5e4cf':side?light:shade,chip?'#07182a':trim,neon?1.4:1.7);
     if(chip)continue;
     const len=Math.abs(dx);
     if(len<6)continue;
     if(village&&len>18){
       const rows=Math.max(1,Math.round(H/13));
       for(let k=0;k<rows;k++){
         const mid=(k+.5)*H/rows;
         line([[A[0],A[1]-k*H/rows],[B[0],B[1]-k*H/rows]],'#83473d',2);
         for(let j=7;j<len-5;j+=15){
           const xx=A[0]+j*Math.sign(dx),yy=A[1]+dy*j/len-mid;
           dot(xx-4,yy-4,8,9,'#864438');dot(xx-3,yy-3,6,6,'#355477');
           dot(xx-2,yy-3,2,3,'#97dfde');dot(xx+1,yy-3,1,3,'#97dfde');
           dot(xx-5,yy+3,10,2,'#67323b');
           if(!k&&Math.abs(j-len/2)<7.6){
             dot(xx-5,yy-4,10,Math.round(mid+4),'#462d36');
             dot(xx-6,yy-6,12,3,'#bc5649');dot(xx+2,yy+1,1,2,'#ffe757');
           }
         }
       }
       continue;
     }
     const floors=Math.max(1,Math.round(H/(village?9:glass?7:6)));
     for(let k=0;k<floors;k++){
       const wy=H*(k+.68)/floors;
       if(neon||glass&&!village)line([[A[0],A[1]-wy],[B[0],B[1]-wy]],neon?'#5764ad':'#eef8dc',1);
       for(let j=3;j<len-1;j+=paper?9:glass?4:6){
         const xx=A[0]+j*Math.sign(dx),yy=Math.round(A[1]+dy*j/len-wy);
         if(neon&&rand()<.5)continue;
         const win=neon?pick([trim,'#fff89b','#ff81cd']):paper?'#e89151':glass?side?'#3973a4':'#33547a':'#435174';
         dot(xx-1,yy,3,neon?2:4,win);
         if(!paper&&!neon)dot(xx-1,yy,2,1,glass?'#b9f6ff':'#a6d4df');
       }
     }
   }

   if(chip){
     for(const {A,dx,dy} of walls){
       const steps=Math.floor(Math.hypot(dx,dy)/6);
       for(let i=1;i<steps;i++){
         const X=A[0]+dx*i/steps,Y=A[1]+dy*i/steps-H;
         dot(X-2,Y-3,4,13,'#e8b960');dot(X-6,Y,12,4,'#ffe093');
       }
     }
     poly(roof,'#223243','#081525',3);
     g.save();path(roof);g.clip();
     line(roof,'#617780',4);
     disk(minX+8,minY+8,3,'#d5b974');
     for(let j=0;j<14;j++)line([[minX,minY+j*8],[maxX,minY+j*8+12]],'#ffffff06');
     g.textAlign='center';g.font='bold 10px monospace';g.fillStyle='#97acae';
     g.fillText(main?'BUAA-'+name[3]:'U'+o.id.slice(-3),x,y+4);
     g.restore();return;
   }
   if(neon){
     g.shadowBlur=7;g.shadowColor=trim;
     poly(roof,'#112753',trim,2);
     line(roof.map(([u,v])=>[u*.83+x*.17,v*.83+y*.17]),trim,1);
     if(landmark||kind==='tower'){
       line([[x,y],[x,y-24]],trim,1.7);
       disk(x,y-24,3,'#fff6ba');
     }
     g.shadowBlur=0;return;
   }
   if(paper){
     const col=main?'#bd3441':home?'#396289':landmark?'#d96037':'#468a98';
     poly(roof,col,'#f6fcff',3);
     g.save();path(roof);g.clip();
     const v=[minX+(maxX-minX)*.5,minY+D*.44];
     for(const {A,B} of walls)poly([[A[0],A[1]-H],[B[0],B[1]-H],v],A[0]>B[0]?'#15346138':'#ffefd755');
     line(roof,'#f8fbff',7);
     g.restore();
     if(W>34&&D>17){
       dot(x+6,y-10,5,11,'#ad4432');dot(x+5,y-12,7,4,'white');
       for(let j=0;j<3;j++)disk(x+7+2*j,y-17-6*j,2.5+j,'#ffffffec');
     }
     return;
   }
   const color=village?(landmark?'#277690':home?'#e05b58':'#d88747'):roofColor;
   poly(roof,color,ink,2.6);
   g.save();path(roof);g.clip();
   if(village){
     for(let i=minY;i<maxY;i+=5){
       dot(minX,i,W,1,'#7939457f');
       dot(minX,i+1,W,1,'#ffeb9266');
       for(let j=minX+i%2*4;j<maxX;j+=9)dot(j,i+2,1,4,'#532d4a5c');
     }
     if(D>15){
       poly([[minX,minY],[maxX,minY],[maxX,(minY+maxY)/2],[minX,(minY+maxY)/2]],'#fff1b64a');
       dot(minX,(minY+maxY)/2,W,2,'#773950');
     }
     line(roof,'#492f47',3);
   }else{
     const top=translated(roof,-3);
     poly(top,glass?'#a0cbd5':landmark?'#729dc5':home?roofColor:'#dddfc9');
     for(let j=minX-D;j<maxX+D;j+=8)line([[j,minY],[j+D*2,maxY]],'#27395727');
     line(top,'#fff5c8',2);
     line(roof,ink,2);
   }
   if(main&&name.includes('会议')){
     poly(roof,'#f8dcab',ink,2);
     for(const s of [-1,1])for(const k of [-1,1]){
       const cx=pt[0]+s*21,cz=pt[1]+k*17;
       poly(rect(cx,cz,27,25).map(p=>at(p,H)),village?'#f2a1ab':'#94cc65','#fffde0',2);
       for(const a of [-1,1])poly(rect(cx+a*6,cz,7,14).map(p=>at(p,H)),'#71d1eb',ink);
     }
   }else if(city&&main){
     // Open light wells and plant rooms on the seven towers.
     for(const u of o.wide?[-17,17]:[0]){
       const well=rect(pt[0]+u,pt[1],15,13).map(p=>at(p,H));
       poly(well,'#243857','#fdf8d7',2);
       poly(well.map(([u,v])=>[u,v+4]),'#336088',ink);
       line([well[0],well[1],well[2]],'#fffcef',2);
       const [A,B]=at([pt[0]+u-12,pt[1]+8],H);
       dot(A-3,B-4,7,6,ink);dot(A-3,B-5,7,4,'#fff1c2');
     }
   }else if(/体育馆|游泳馆/.test(name)){
     const swim=name==='游泳馆';
     poly(roof,swim?'#4789b2':'#e7dfbf',ink,2);
     for(let k=-45;k<=45;k+=6){
       const arch=[];
       for(let j=-46;j<=46;j+=2)arch.push(at([pt[0]+k,pt[1]+j],H+Math.round(7*(1-(j/46)**2))));
       line(arch,swim?'#99e4ea':'#ffffff',3);
       line(translated(arch,2,2),swim?'#2f658b':'#acaaac',1);
     }
     if(!swim){
       const ring=oval(...pt,21,15).map(p=>at(p,H+6));
       poly(ring,'#486998','#ffffff',4);
       poly(ring.map(([i,j])=>[x+(i-x)*.71,y-6+(j-y+6)*.71]),'#9ddcec',ink,2);
     }
   }else if(name.includes('博物馆')){
     // The museum is marked with an airliner mosaic.
     const plane=[[0,-22],[3,-17],[3,-5],[19,6],[19,10],[3,5],[2,15],[8,20],[8,23],[0,21],[-8,23],[-8,20],[-2,15],[-3,5],[-19,10],[-19,6],[-3,-5],[-3,-17]];
     const hull=plane.map(([i,j])=>at([pt[0]+i,pt[1]+j],H));
     poly(translated(hull,4),'#263f69');poly(hull,'#fff8ce',ink,2);
     line([at(pt,H),at([pt[0],pt[1]+20],H)],'#e44a37',3);
   }else if(kind==='library'){
     for(const s of [-1,1]){
       const page=[[0,-14],[19*s,-18],[19*s,12],[0,16]].map(([u,v])=>at([pt[0]+u,pt[1]+v],H));
       poly(translated(page,4),'#ad453c',ink,2);poly(page,'#fff3b7',ink,2);
       for(let j=-8;j<=10;j+=5)line([at([pt[0]+s*4,pt[1]+j],H),at([pt[0]+s*15,pt[1]+j-3],H)],'#935d4e',1.5);
     }
   }else if(W>24&&D>12){
     for(let i=0;i<W/55;i++){
       const xx=x+i*18-7,yy=y-i*6;
       if(city){
         poly([[xx-7,yy],[xx+3,yy-5],[xx+13,yy],[xx+3,yy+5]],'#243d65',ink);
         for(let j=-2;j<=2;j++)line([[xx+j*2,yy-j-3],[xx+j*2+7,yy-j+1]],'#81cff6',1.5);
       }else{
         dot(xx,yy-8,10,11,ink);dot(xx+1,yy-7,8,7,'#fed690');
         dot(xx,yy-8,10,3,'#fff7c4');dot(xx+3,yy-4,4,4,'#436a8d');
       }
     }
   }
   g.restore();
   if((kind==='heritage'||main&&name==='新主楼D座'&&o.height===41)&&W>25&&D>12){
     dot(x,y-20,2,20,ink);
     dot(x+2,y-20,10,6,'#e13f43');dot(x+10,y-18,6,5,'#bd3741');
     dot(x+3,y-19,2,2,'#ffe681');
   }
 }
 for(const o of buildings){
   if(!o.main||old||chip||o.name.includes('会议')){
     object(o.pt,()=>tower(o));continue;
   }
   const letter=o.name[3],s='ABC'.includes(letter)?1:-1;
   function piece(x,z,w,d,height){
     const pt=[-5+x+.034*z,9+z-.034*x];
     const r=rect(0,0,w,d).map(([u,v])=>[pt[0]+u+.034*v,pt[1]+v-.034*u]);
     object(pt,()=>tower({...o,r,pt,height,wide:w>60,owner:o}));
   }
   if('AG'.includes(letter))piece(s*72,-76,74,33,41);
   if('BF'.includes(letter)){piece(s*90,-39,38,40,23);piece(s*90,0,38,39,41);}
   if('CE'.includes(letter)){piece(s*90,39,38,40,23);piece(s*90,76,40,34,41);}
   if(letter==='D'){
     for(const k of [-1,1])piece(k*45.5,76,47,34,23);
     piece(0,76,45,34,41);
   }
 }
 // The actual gap between A and G is bridged above the north stairs.
 const gate=rect(-7,-67,70,30);
 if(!old&&!chip){
   const plaza=rect(-5,5,140,117);
   flat(plaza,neon?'#123565':paper?'#e4ebf4':'#72bb77');
   for(const [u,v] of [[32,170],[160,9]])flat(rect(-4,-2,u,v),neon?'#339ff5':'#fad89d');
   for(const s of [-1,1])for(const k of [-1,1])flat(rect(s*26-4,k*21,16,21),neon?'#82fff6':'#65b7dc','#fffbeb',2);
   object([-7,-66],()=>{
     const top=gate.map(p=>at(p,40));
     poly(translated(top,9),ink,ink);
     poly(top,neon?'#4894d1':paper?'#d44535':village?'#f2b953':'#e1eddc',ink,2);
     for(let dx=-28;dx<=28;dx+=5){
       line([at([dx-7,-77],40),at([dx-7,-57],40)],neon?'#ff75e1':'#749db4',2);
       line([at([dx-7,-52],38),at([dx-7,-52],33)],'#a7e7fa',3);
     }
   });
 }
 sorted.sort((u,v)=>u.depth-v.depth);
 for(const {draw}of sorted)draw();
 if(chip){
   const [u,v]=at([-5,0]);
   dot(u-35,v-32,70,68,'#0b1927');
   dot(u-32,v-29,64,62,'#9fc0c5');
   dot(u-27,v-25,54,53,'#1b3240');
   for(let i=-3;i<=3;i++)for(const s of [-1,1]){
     dot(u+i*8,v+34*s,4,12,'#e7b45e');dot(u+s*34-4,v+i*8,10,4,'#e7b45e');
   }
   g.font='bold 15px monospace';g.fillStyle='#ffdf8a';g.textAlign='center';g.fillText('BUAA',u,v+4);
   for(const x of [-960,150])for(const z of [-690,350]){
     const [u,v]=at([x,z]);disk(u,v,24,'#ffcd71','#af8d38');disk(u,v,17,'#0a232d','#755d32');
   }
   for(let i=0;i<40;i++){
     const [x,y]=at([-810+i*19,385]);
     dot(x,y-11,18,19,'#fcbd51');dot(x+2,y-11,2,17,'#ffdd96');
   }
 }
 if(old){
   // Fictional expedition trail, drawn separately from the street network.
   const route=[[-582,-213],[-530,-232],[-487,-181],[-441,-163],[-389,-147],[-327,-108],[-318,-41],[-307,75],[-231,98],[-143,58],[-105,-99],[-75,-123],[-12,-122],[-5,-42],[-5,8]].map(p=>at(p));
   line(route,'#932d25',4,[7,9]);
   for(const [u,v]of route.filter((_,i)=>i%4===0))disk(u,v,4,'#fbdb88','#8f2f24');
   const [tx,ty]=route.at(-1);
   for(const side of [-1,1])line([[tx-side*19,ty-20],[tx+side*19,ty+20]],'#ad3122',9);
   const [sx,sy]=at([-511,25]);
   poly([[sx-55,sy],[sx+54,sy],[sx+32,sy+21],[sx-28,sy+21]],'#87402c',ink,3);
   for(let j=-1;j<=1;j++){
     const mx=sx+30*j,k=j===0?83:55;
     line([[mx,sy],[mx,sy-k]],ink,3);
     poly([[mx,sy-k+8],[mx-20,sy-9],[mx+9,sy-9]],'#fff3bd',ink,2);
     poly([[mx,sy-k],[mx+20,sy-k+4],[mx,sy-k+8]],'#bf3e28',ink,1);
   }
   line([...border,border[0]],ink,6);
   const [x,y]=at([-874,-606]);
   disk(x,y,67,'#f4d6a4',ink);disk(x,y,54,'#e6be87',ink);
   for(let j=0;j<8;j++){
     const a=j*tau/8,l=j%2?46:81;
     const tip=[x+Math.cos(a)*l,y+Math.sin(a)*l];
     poly([[x-11*Math.sin(a),y+11*Math.cos(a)],tip,[x,y]],ink);
     poly([[x+11*Math.sin(a),y-11*Math.cos(a)],tip,[x,y]],'#fff4c6',ink);
   }
   disk(x,y,7,'#b73131',ink);
 }
 return {cv,project,inverse,targets,
   hit(pt){
     for(let i=targets.length-1;i>=0;i--)if(g.isPointInPath(targets[i].hit,...pt))return targets[i].o;
   }
 };
}
