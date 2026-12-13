import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export const looks=[
  ['方块世界','像素草地、方块树冠和阶梯云，把新主楼搭成一座小小的空中岛屿。'],
  ['晴空漫画','清晰的深色描边与明亮的平涂色块，像翻开一页夏日校园漫画。'],
  ['软糖黏土','圆润的楼角、柔和的奶油色和胖乎乎的树冠，像手捏的桌面模型。'],
  ['樱花物语','粉白的花簇、暖色屋顶与渐变天空，营造春日校园的轻盈感。'],
  ['蓝墨手绘','纸张底色与蓝色钢笔线条，保留少量水彩，突出建筑的轮廓。'],
  ['霓虹夜航','深蓝夜空、发光窗格和青紫灯带，带一点未来校园的想象。']
];
// Sky, horizon, grass, turf edge, earth, stone, trim, roof, window, reflection,
// pavement, asphalt, trunk, leaves, tips, accent, foundation.
const themes=[
 '56b6ff e0f8ff 91ce49 68ae36 a66b43 f5e1b8 fff8e1 bbbcc0 2971a4 75d9fa f3daac 657789 845135 43933a 84c735 f36632 c49565',
 '44baf6 fffbe3 97da64 51b778 d8a46d fff1cb fffff5 7db2c9 2685ce 7fe7ff ffdda1 7191a6 976650 27b977 a4de43 ff6b35 eebf79',
 '74cbdb fff3ce a6dac0 68bba7 e28f67 ffe3bd fff4df ff9b69 597bb1 9cd5ec fde5bd 9c99b3 975748 50b7a3 9fdd84 fd765c f8bf8a',
 'ffb8cf fff5dc b4db91 8abf87 c88877 fff0d8 fffff3 e17874 6e9bb9 a7e6eb f9d6bd 9792a8 89565c ff90b2 ffccd9 eb546e f6aa94',
 'e9e6dc fffaf0 dbe2d1 a5b9b3 ece8d8 fffdf2 fffef5 b6cbd3 7094ad d7e5ea fffbe6 ccd5d6 456181 98b5b1 e1e8da b66850 f7eee4',
 '131637 995ea4 356779 204e67 302453 53579c c5beff 343169 242756 3feafc 7d77b0 292547 543965 704ad2 cb67ec ff659e 623c8c'
].map(s=>s.split(' ').map(hex=>'#'+hex));

export function sky(id){
 const [high,low]=themes[id],c=document.createElement('canvas');
 c.width=1600;c.height=1200;
 const g=c.getContext('2d'),grad=g.createLinearGradient(0,0,0,1200);
 grad.addColorStop(0,high);grad.addColorStop(.67,low);grad.addColorStop(1,id===5?'#3d4085':id===4?'#eae8df':high+'ce');
 g.fillStyle=grad;g.fillRect(0,0,1600,1200);
 let n=7;
 const rand=()=>((n=n*16807%2147483647)/2147483647);
 if(id===5){
   g.fillStyle='#fff6c8';
   for(let i=0;i<290;i++){
     const x=rand()*1600,y=rand()*980,r=rand()*3+.5;
     g.fillRect(x,y,r,r);if(i%8===0){g.fillRect(x-5,y,11,1);g.fillRect(x,y-5,1,11);}
   }
 }else if(id===4){
   g.fillStyle='#54433111';
   for(let i=0;i<90000;i++)g.fillRect(rand()*1600,rand()*1200,2,1.5);
 }
 function cloud(x,y,s){
   g.save();g.translate(x,y);g.scale(s,s*.95);
   g.fillStyle=id===5?'#cba9fb27':'#ffffffce';
   if(!id){
     g.fillRect(0,-33,260,33);g.fillRect(43,-66,158,33);g.fillRect(90,-91,69,25);
     g.fillStyle='#d2edff';g.fillRect(31,0,207,13);g.fillRect(-54,21,100,18);g.fillRect(282,-27,39,15);
   }else{
     g.beginPath();g.moveTo(0,0);
     g.bezierCurveTo(0,-37,26,-47,57,-44);g.bezierCurveTo(67,-112,156,-120,178,-53);
     g.bezierCurveTo(217,-74,248,-46,250,-24);g.quadraticCurveTo(300,-23,300,0);g.closePath();g.fill();
     if(id===4){g.strokeStyle='#527195';g.lineWidth=2;g.stroke();}
   }
   g.restore();
 }
 for(const a of [[-128,310,1.35],[236,162,.58],[1200,206,.98],[1487,362,.68],[80,449,.38],[925,96,.32],[-130,877,1.4],[1390,948,1.25],[220,1080,.52],[1060,1120,.56]])cloud(...a);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}

// A preview maquette using the same seven wings, portal and raised court as
// models/main.py. Horizontal units are ten metres. Vertical scale is playful.
export function createWorld(id){
 const [,,grass,sod,soil,wall,trim,roof,glass,shine,path,road,wood,leaf,lime,red,sand]=themes[id];
 const pixel=id===0,toy=id===2,sakura=id===3,pen=id===4,night=id===5,ink=pen||id===1;
 const scene=new T.Scene();scene.background=sky(id);
 let seed=50;
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
 const sun=new T.DirectionalLight(night?'#b5bcff':'#fff1d5',night?1.48:pen?1.13:2.38);
 sun.position.set(-24,42,29);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:105});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.setScalar(matchMedia("(max-width: 800px)").matches?1024:1536);
 sun.shadow.bias=-.00023;sun.shadow.normalBias=.024;sun.shadow.radius=toy?5:1;
 sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;
 scene.add(sun,new T.HemisphereLight(night?'#b99aff':'#f0f6ff',night?'#d359fd':'#d4ddfa',night?1.48:pen?2.63:1.86));
 const batches=new Map();
 const geometries={box:new T.BoxGeometry(),round:new RoundedBoxGeometry(1,1,1,2,.15),
  ball:new T.SphereGeometry(.5,16,12),cone:new T.ConeGeometry(.55,1,10)};
 const materials={solid:toy?new T.MeshStandardMaterial({roughness:.78}):new T.MeshLambertMaterial(),light:new T.MeshBasicMaterial(),
  line:new T.MeshBasicMaterial({side:T.BackSide,color:pen?'#1b4166':'#203449'})};
 function add(type,mat,x,y,z,w,h,d,color){
   const key=type+mat;
   if(!batches.has(key))batches.set(key,{type,mat,items:[]});
   batches.get(key).items.push([x,y,z,w,h,d,color]);
 }
 function shape(x,y,z,w,h,d,c,line=0,type='box',lit=false){
   if(toy&&type==='box'&&line)type='round';
   add(type,lit?'light':'solid',x,y,z,w,h,d,c);
   if(ink&&line){
     const k=line*(pen?.082:.133);
     add(type,'line',x,y,z,w+k,h+k,d+k,'#ffffff');
   }
 }
 const block=(x,y,z,w,h,d,c,line=0,lit=false)=>shape(x,y,z,w,h,d,c,line,'box',lit);
 const white='#fff9e5',yellow='#ffcb36',lamp=night?'#ffdb87':white;
 // Grass and soil layers, paths, lane markings and painted pedestrian crossings.
 block(0,-1.55,0,29.6,1.28,26.6,soil,1);
 block(0,-.82,0,30,.68,27,sand,1);
 block(0,-.3,0,30.1,.56,27.1,sod,1);
 block(0,-.04,0,30.2,.1,27.2,grass,1);
 if(night){
   for(const s of [-1,1]){
     block(0,-.46,13.55*s,30.12,.11,.055,shine,0,true);
     block(15.04*s,-.46,0,.055,.11,27.1,shine,0,true);
   }
 }
 if(pixel){
   for(let j=-13;j<=13;j++)for(const s of [-1,1]){
     for(const y of [-1.86,-1.37,-.89,-.46]){
       const c=y===-.46?(rnd()<.6?sod:grass):[soil,sand,'#855238','#b27852'][Math.floor(rnd()*4)];
       block(j*1.1,y,s*13.32,1.09,.47,.39,c);
       if(Math.abs(j)<=11)block(s*14.82,y,j*1.13,.39,.47,1.12,c);
     }
   }
   for(let i=0;i<530;i++)block((rnd()-.5)*29.6,.019,(rnd()-.5)*26.6,.34,.01,.34,rnd()<.5?'#acd957':'#85bf43');
 }
 block(0,.05,0,22.8,.09,19.6,path,.5);
 block(0,.14,0,14.5,.16,12,grass);
 for(const s of [-1,1]){
   block(0,.06,11.58*s,30.12,.06,1.59,road);
   block(s*12.9,.06,0,1.5,.06,23.2,road);
   for(let j=-14;j<=14;j+=1.4){
     if(Math.abs(j)>2)block(j,.1,11.58*s,.71,.02,.061,white);
     if(Math.abs(j)<10.4)block(12.9*s,.1,j,.062,.02,.65,white);
   }
   for(let i=-4;i<=4;i++)block(.34*i,.1,11.58*s,.16,.02,1.39,white);
   block(0,.09,s*10.1,23,.12,1.13,path,.35);
   block(0,.09,s*12.95,3.28,.11,1.12,path,.35);
 }
 const H=toy?6.1:6.3;
 // Repeated stone piers and inset glass. Reflections use a stepped pattern.
 function facade(x,z,w,d,h,axis,s,rows,bays){
   if(toy)bays=Math.max(2,bays-1);
   const pitch=(axis?w:d)/bays,step=h/rows;
   function bar(u,v,y,a,b,c,color,outline=0,lit=false){
     if(axis)block(x+u,y,z+s*(d/2+v),a,b,c,color,outline,lit);
     else block(x+s*(w/2+v),y,z+u,c,b,a,color,outline,lit);
   }
   for(let i=0;i<bays;i++){
     const u=pitch*(i+.5-bays/2);
     for(let j=0;j<rows;j++){
       const y=.17+step*(j+.5),r=rnd();
       const on=night&&r<.48;
       const color=on?(r<.23?lamp:shine):r<.34&&!night?(sakura?'#8bb8ca':toy?'#799dbe':'#509ecd'):glass;
       const gw=pitch*(toy?.72:.8),gh=step*(toy?.67:.76);
       bar(u,.04,y,gw,gh,.11,pen?shine:color,.54,on);
       if(toy)bar(u-gw*.21,.11,y+.19*gh,.17,.17,.04,shine,.25);
       if(pen&&j%2)for(let t=0;t<3;t++)bar(u,.107,y+(.08*t-.25)*gh,gw*.94,.013,.02,glass);
       if(sakura&&j%2===0){
         bar(u,.15,y-gh*.42,gw,.084,.23,trim);
         bar(u,.19,y-gh*.29,gw*.84,.19,.16,(i+j)%3?lime:leaf);
       }
       if(!toy&&!on){
         bar(u,.102,y+.23*gh,gw,.23*gh,.025,pen?glass:shine);
         if(pixel){
           bar(u-.23*gw,.107,y+.065*gh,.23*gw,.13*gh,.026,shine);
           bar(u-.06*gw,.107,y-.06*gh,.14*gw,.12*gh,.027,shine);
         }
       }
     }
     if(!toy&&i&&i%2===0)bar(u-pitch/2,.12,h*.5+.12,.155,h,.17,trim,.36);
   }
 }
 function wing(x,z,w,d,high=true){
   const h=high?H:H*.57,rows=high?(toy?4:5):toy?2:3;
   block(x,.15+h/2,z,w,h,d,wall,1.1);
   block(x,.29,z,w+.34,.31,d+.34,roof,.7);
   for(const s of [-1,1]){
     facade(x,z,w,d,h,true,s,rows,Math.round(w/1.22));
     facade(x,z,w,d,h,false,s,rows,Math.round(d/1.22));
   }
   block(x,h+.06,z,w+.32,.21,d+.32,night?shine:trim,1,night);
   block(x,h+.31,z,w+.49,.34,d+.49,roof,1);
   block(x,h+.5,z,w+.16,.14,d+.16,trim,.65);
   if(night){
     for(const s of [-1,1])for(const k of [-1,1])
       block(x+s*w/2,h*.52,z+k*d/2,.075,h*.94,.075,red,0,true);
   }
   if(sakura){
     // A shallow hipped roof with a broad overhang and tile ridges.
     if(!geometries.tile){
       const top=new T.BoxGeometry(1,1,1),p=top.attributes.position;
       for(let i=0;i<p.count;i++)if(p.getY(i)>0){
         p.setX(i,p.getX(i)*.61);p.setZ(i,p.getZ(i)*.19);
       }
       top.computeVertexNormals();geometries.tile=top;
     }
     shape(x,h+.82,z,w+.52,.85,d+.52,roof,0,'tile');
     block(x,h+1.26,z,w*.73,.13,.23,red);
     return;
   }
   if(toy){
     block(x,h+.77,z,w*.56,.65,d*.58,roof,1);
     block(x,h+1.1,z,w*.42,.14,d*.43,trim,1);
     return;
   }
   for(const u of w>6?[-1.86,1.86]:[0]){
     block(x+u,h+.62,z,1.98,.15,1.53,roof,.8);
     block(x+u,h+.71,z,1.63,.05,1.22,glass);
     for(let i=-1;i<=1;i++)block(x+u+i*.47,h+.75,z,.064,.052,1.22,trim);
     block(x+u-1.28,h+.77,z-.85,.56,.43,.59,wall,.58);
     block(x+u-1.28,h+1,z-.85,.58,.11,.61,roof);
   }
 }
 for(const s of [-1,1]){
   wing(s*7.23,7.6,7.33,3.32);
   wing(s*8.99,0,3.75,3.8);
   wing(s*8.99,-7.6,3.75,3.32);
   for(const k of [-1,1]){
     wing(s*8.99,k*3.91,3.72,3.64,false);
     for(const v of [-1,1]){
       block(s*9+v*1.84,H+.27,k*3.91,.18,.31,4.2,wall,.55);
       block(s*9+v*1.84,H*.83,k*3.91,.17,H*.34,.16,trim,.55);
     }
   }
   wing(4.53*s,-7.6,4.45,3.31,false);
   block(s*3.4,3.13,7.6,.66,6.12,3.35,trim,.8);
   block(s*7.17,1.41,9.56,1.95,.24,.86,roof,.76);
   block(s*7.17,.79,9.36,1.53,1.16,.29,glass,.76);
   if(toy||id===1){
     for(let k=-3;k<=3;k++)block(s*7.17+k*.29,1.39,9.94,.29,.39,.26,k%2?trim:red,1);
   }
   if(id===1){
     block(s*7.24,H+1.64,7.6,.09,2.3,.09,road,.5);
     block(s*7.24+.57,H+2.43,7.6,1.14,.74,.1,red,.8);
   }
 }
 wing(0,-7.6,4.3,3.34);
 block(0,H-.74,7.6,6.92,1.66,3.25,wall,1);
 block(0,H+.25,7.6,7.03,.38,3.66,trim,.85);
 block(0,H-1.57,7.6,6.76,.17,3.49,roof,.72);
 for(let i=-4;i<=4;i++){
   for(const s of [-1,1])block(i*.708,H-.74,7.6+s*1.65,.63,1.19,.09,glass,.36);
   block(i*.59,H+.49,7.6,.4,.15,1.77,roof);
 }
 // Four custom bitmap letters above the north portal.
 const glyphs=['11110100011000111110100011000111110','10001100011000110001100011000101110',
  '01110100011000111111100011000110001','01110100011000111111100011000110001'];
 glyphs.forEach((bits,i)=>[...bits].forEach((b,j)=>{
   if(b==='1')block((i-1.5)*.88+(j%5-2)*.134,H-.73+(3-Math.floor(j/5))*.134,9.323,.136,.136,.025,night?lamp:white,0,true);
 }));
 for(let j=0;j<10;j++)block(0,.15+j*.1,9.72-j*.27,3.9,.21,.29,trim,.28);
 block(0,.87,0,7.36,.68,6.6,wall,1);
 block(0,1.14,0,14.6,.24,1.15,path,.7);
 block(0,1.14,.7,3.9,.24,13.5,path,.7);
 for(const s of [-1,1])for(const k of [-1,1]){
   block(s*2.41,1.33,k*1.84,2.23,.2,2.29,grass,.7);
   block(s*2.41,1.49,k*1.84,1.42,.18,1.1,shine,.6);
   for(let i=-1;i<=1;i++)block(s*2.41+i*.43,1.6,k*1.84,.07,.06,1.11,trim);
   block(5.38*s,1.41,.56*k,3.54,.24,.1,wood,.4);
 }

 function tree(x,z,size){
   const c=rnd()<.47?leaf:lime;
   const bit=(a,y,b,w,h,d,col,shapeName='box',line=.65)=>shape(x+a*size,y*size,z+b*size,w*size,h*size,d*size,col,line,shapeName);
   bit(0,.7,0,.3,1.4,.3,wood);
   if(pixel){
     bit(0,1.66,0,1.39,1.08,1.39,c);
     bit(0,2.38,0,.93,.5,.93,c);
     bit(-.6,1.76,.21,.63,.59,.93,leaf);
     bit(.53,1.57,-.15,.66,.75,.91,c);
     for(let i=0;i<12;i++){
       const a=rnd()-.5,b=rnd()-.5;
       bit(a*1.29,1.3+rnd()*.88,.69,.19,.18,.056,rnd()<.5?leaf:lime);
       bit(a*.8,2.63,b*.8,.19,.048,.18,rnd()<.5?lime:'#a3de47');
     }
   }else if(!toy&&!sakura&&rnd()<.35){
     bit(0,1.75,0,1.76,2.35,1.76,c,'cone');
     bit(0,2.4,0,1.24,1.82,1.24,c,'cone');
   }else{
     bit(0,1.78,0,1.68,2.11,1.63,c,'ball',1);
     if(!toy){
       bit(.43,1.69,.39,1.23,1.19,1.19,c,'ball');
       bit(-.42,1.87,.37,1.08,1.34,1.1,c,'ball');
       if(sakura)bit(-.21,2.35,-.12,1.33,1.28,1.27,'#ffe1e6','ball');
     }
   }
 }
 for(const s of [-1,1]){
   for(let i=-5;i<6;i++)tree(s*14.32,2.41*i,.79+rnd()*.51);
   for(let j=0;j<6;j++){
     const x=s*(3.5+j*1.84);
     tree(x,-12.84,1+rnd()*.42);
     if(j!==2&&j!==1)tree(x,12.84,.75+rnd()*.27);
   }
   for(const k of [-1,1])for(const q of [1.72,3.67])tree(5.49*s,k*q,1.06);
   for(let i=0;i<24;i++){
     const x=(1.98+rnd()*11.53)*s,z=12.54+rnd()*.73;
     block(x,.2,z,.09,.37,.09,leaf);
     shape(x,.42,z,.25,.21,.23,[red,white,yellow][i%3],0,pixel?'box':'ball');
   }
   for(const x of [2.35,8.77,11.58]){
     block(x*s,1.1,10.49,.09,1.99,.09,road,.35);
     block(x*s,2.18,10.49,.28,.43,.28,lamp,.55,true);
     block(x*s,2.46,10.49,.37,.12,.37,road,.36);
   }
 }
 // Shuttle bus, cars and small figures establish scale.
 function vehicle(x,z,bus,c){
   const l=bus?2.56:1.39;
   block(x,.48,z,l,.55,.8,c,.85);
   block(x,.91,z,l-.23,.44,.72,glass,.72);
   block(x,1.17,z,l-.18,.12,.76,trim,.7);
   for(let i=-1;i<=1;i++)block(x+i*l*.29,.89,z,.064,.47,.75,c);
   for(const s of [-1,1])for(const k of [-1,1]){
     shape(x+s*l*.33,.35,z+k*.39,.43,.44,.19,'#303856',.5,pixel?'box':'ball');
     block(x+s*l*.5,.55,z+k*.24,.04,.16,.19,lamp,0,true);
   }
 }
 vehicle(-5.92,11.93,true,pen?red:yellow);vehicle(6.23,11.34,false,red);vehicle(4.5,-11.56,true,shine);
 for(const [x,z,c,y] of [[-1,10.41,red,.16],[1.72,10.33,shine,.16],[-.41,12.79,yellow,.15],[.92,2.4,red,1.26],[-.42,4.8,glass,1.26],[-4.85,10.34,white,.16]]){
   block(x,y+.19,z,.19,.38,.17,road,.4);block(x,y+.49,z,.3,.38,.24,c,.5);
   shape(x,y+.8,z,.28,.3,.27,'#ffcd95',.5,pixel?'box':'ball');
   block(x,y+.95,z,.29,.13,.3,wood,.42);
 }
 if(sakura)for(let i=0;i<410;i++)block((rnd()-.5)*29,rnd()*8,(rnd()-.5)*26,.08,.05,.11,'#ffd5ec');
 const obj=new T.Object3D();
 for(const {type,mat,items} of batches.values()){
   const mesh=new T.InstancedMesh(geometries[type],materials[mat],items.length);
   items.forEach(([x,y,z,w,h,d,c],i)=>{
     obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.updateMatrix();
     mesh.setMatrixAt(i,obj.matrix);if(mat!=='line')mesh.setColorAt(i,new T.Color(c));
   });
   mesh.receiveShadow=mesh.castShadow=mat==='solid';
   scene.add(mesh);
 }
 return scene;
}
