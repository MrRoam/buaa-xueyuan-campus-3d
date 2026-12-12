import * as T from 'three';
import entries from '../data/entrances.json';

// Smaller polygons contained in a larger building. Keep the name and point
// of interest; avoid drawing a second roof through the occupied volume.
export const parentWay=new Map([
  ...[1271964665,1368221396,1368221397,1368221398,1368221399,1368221400].map(i=>[i,122348740]),
  [1367997878,739520313],[1368221401,255737642],[1368221402,255737642],
  ...[1368356809,1368356810,1368356811,1368356812].map(i=>[i,370806843]),
  [1368385730,190427810],[1368834144,1105974776]
].map(([a,b])=>['way/'+a,'way/'+b]));

const levels={'五号楼':4,'第一馆':5,'学生13公寓':7,'学生15公寓':7};
const historic=/^(主楼|主北|主南|主M|[一二三四五]号楼|第一馆)$/;
export function buildingSpec(f,name,heights) {
  const kind=historic.test(name)?'heritage':name==='北航图书馆'?'library':
    /食堂|合一楼/.test(name)?'dining':
    /住宅|公寓|嘉园/.test(name)||['apartments','dormitory','residential'].includes(f.p.building)?'home':
    /大厦|银座/.test(name)?'tower':'school';
  const size={heritage:3.95,library:4,dining:4.15,home:3.2,tower:3.8,school:3.6}[kind];
  const known=levels[name]||Number(f.p['building:levels']);
  const fallback={home:6,heritage:4,school:4,library:6,dining:4,tower:11}[kind];
  const low=/附楼|器材室|超市|食苑|小吃街|咖啡|便利|看台|浴室/.test(name)||f.p.building==='service';
  const height=parseFloat(f.p.height)||heights[name]||(known||(low?2:fallback))*size;
  const floors=known||Math.max(1,Math.round(height/size));
  const basis=parseFloat(f.p.height)?'地图标注高度':levels[name]?'北航总务部项目资料':known?'地图标注层数':'用途及外形估算';
  return {kind,height,floors,source:basis+' · 地上约 '+floors+' 层，展示高度约 '+Number(height.toFixed(1))+' 米'};
}

export function campusDetails(scene,M,xy,pointIn,rand){
  const groups=new Map(),fine=[],doors=[];
  const material=color=>new T.MeshStandardMaterial({color,roughness:.87});
  const ivory=material('#f2e6ce'),ledge=material('#b1a897'),slate=material('#4c5f68');
  const steel=material('#869899'),wood=material('#976849'),hedge=material('#56804c');
  const blue=material('#466879'),base=material('#867d70'),glass=material('#53778a');
  const paving=material('#b7a38e'),warm=material('#ac7858'),vent=material('#d8d7cd');
  const libraryBrick=material('#535e67');
  const cube=new T.BoxGeometry(),pane=new T.PlaneGeometry(),temp=new T.Object3D();
  const detailMat=material('#ffffff');
  const shells={heritage:material('#ceb890'),library:material('#c5b399'),
    dining:material('#c3a88a'),home:material('#ccb59b'),tower:material('#9caeb1'),school:M.stone};
  const homeAlt=material('#c4bfae'),teaching=material('#d4c2ac');
  function shell(kind,id){
    const odd=Number(id.at(-1))%2;
    return odd&&kind==='home'?homeAlt:odd&&kind==='school'?teaching:shells[kind];
  }
  // Instance identical primitives. Detailed trim is only drawn at street scale.
  function put(m,x,z,y,w,d,h,yaw=0,small=false){
    const cx=Math.floor(x/150),cz=Math.floor(z/150);
    const key=(small?'trim/'+cx+'/'+cz:m.id)+':'+(d===0);
    if(!groups.has(key))groups.set(key,{m:small?detailMat:m,small,plane:d===0,items:[],cx,cz});
    temp.rotation.y=yaw;
    temp.position.set(x,y+h/2,z);
    temp.scale.set(w,h,d||1);
    temp.updateMatrix();
    groups.get(key).items.push({matrix:temp.matrix.clone(),color:m.color});
  }
  // South entrance only. The two convex cheeks are tangent to the glass atrium.
  function libraryEntrance(door){
    door(ivory,0,.42,1,36,1.1,21);
    door(blue,0,1.14,1,17,.45,18);
    for(let i=-6;i<=6;i++)door(steel,i*1.32,1.42,1,.12,.21,17);
    for(let i=0;i<13;i++)door(slate,0,1.58,15+i*.27,17,.34,.17);
    for(const s of [-1,1]){
      door(steel,5*s,1.6,1,.44,.56,17.6);
      door(ivory,5*s,4.7,1,.45,.5,5.76);
      door(hedge,17*s,10,1,10,2,1.16);
      for(let i=0;i<13;i++){
        const u=i/12;
        const x=s*(8.1+8.5*u),d=2+3.5*Math.sin(u*Math.PI/2);
        door(libraryBrick,x,d/2,1,.76,d,17.5);
        door(ivory,x,d/2,18.5,.77,d+.42,1.35);
      }
    }
    for(let i=-2;i<=2;i++)door(M.lit,2.16*i,1.72,1.2,2,.22,4.35);
    door(ivory,0,3.8,6.7,24,6.7,.43);
    door(slate,0,7,6.5,24,.32,.21);
    door(ivory,0,1.47,18.6,17,.75,1.1);
    for(let i=0;i<5;i++)door(ledge,0,3.35,1+.14*i,21,8-i*.76,.14);
    door(paving,0,12,.9,26,13,.13);
  }
  function facade(b){
    const {rings,height:h,kind,floors,name,id}=b;
    const home=kind==='home',classic=kind==='heritage',wide=['tower','library','dining'].includes(kind);
    const points=(entries[id]||[]).map(xy);
    for(const ring of rings){
      const area=ring.slice(1).reduce((s,[x,z],i)=>s+ring[i][0]*z-ring[i][1]*x,0);
      const sign=(area<0?1:-1)*(ring===rings[0]?1:-1);
      for(let i=1;i<ring.length;i++){
        const [x,z]=ring[i-1],dx=ring[i][0]-x,dz=ring[i][1]-z,l=Math.hypot(dx,dz);
        if(l<.4)continue;
        const ux=dx/l,uz=dz/l,nx=-uz*sign,nz=ux*sign,angle=Math.atan2(nx,nz);
        function bar(m,u,v,y,w,d,ht,near=false){
          put(m,x+ux*u+nx*v,z+uz*u+nz*v,y,w,d,ht,angle,near);
        }
        bar(ledge,l/2,0,h+1.48,l,.48,.53);
        bar(base,l/2,0,1,l,.32,.72);
        if(classic){
          bar(ivory,l/2,0,h+.76,l,1.14,.45);
          bar(ivory,l/2,0,5,l,.65,.31);
          bar(ledge,l/2,0,h-.12,l,.86,.22);
        }
        if(l<4)continue;
        const step=h/floors,n=Math.max(1,Math.round(l/(wide?4:home?3.65:4.5))),bay=l/n;
        for(let j=0;j<n;j++){
          const u=(j+.5)*bay;
          if(classic)bar(ivory,u-.49*bay,.17,5.25,.56,.49,Math.max(.5,h-4.5));
          for(let k=0;k<floors;k++){
            if(!k&&points.some(([a,c])=>Math.hypot(a-x-u*ux,c-z-u*uz)<3))continue;
            const win=wide?bay*.88:bay*(classic?.51:.61);
            const ht=step*(wide?.7:classic?.58:.51),y=1+k*step+(step-ht)*.58;
            const tint=rand()<.20?M.lit:wide?glass:M.window;
            bar(tint,u,.095,y,win,0,ht);
            bar(classic?ivory:steel,u,.13,y-.14,win+.23,.41,.15,true);
            bar(steel,u,.13,y,.085,0,ht,true);
            if(home&&k>0&&j%3===1){
              bar(ivory,u,.38,y-.2,win+.56,1.12,.19,true);
              bar(slate,u,.92,y,win+.53,.12,.58,true);
              bar(steel,u,.92,y+.63,win+.54,.14,.07,true);
            }else if(home&&j%3===0&&k){
              bar(vent,u,.26,y-.61,1,.58,.55,true);
              bar(slate,u,.56,y-.54,.77,0,.33,true);
            }
          }
        }
        // Roof service rooms and grilles set back from long walls.
        if(l>26&&ring===rings[0]&&name!=='主楼'){
          const u=l*.3;
          if([[u-4,-1],[u+4,-1],[u-4,-6],[u+4,-6],[u,-4]].every(([a,v])=>pointIn([x+ux*a+nx*v,z+uz*a+nz*v],ring))){
            bar(ledge,u,-3.6,h+1.55,7,4,1.47);
            bar(vent,u,-3.6,h+3.02,7.35,4.35,.3);
            for(let j=-2;j<=2;j++)bar(slate,u+j,-3.6,h+3.32,.55,2,.12,true);
          }
        }
      }
    }
    for(const [a,c] of points){
      const r=rings[0],count=r.length-1,i=r.slice(0,-1).findIndex(([x,z])=>Math.hypot(a-x,c-z)<.05);
      if(i<0)continue;
      const [x,z]=r[(i+count-1)%count],[xx,zz]=r[(i+1)%count];
      const len=Math.hypot(xx-x,zz-z);
      if(len<1)continue;
      let nx=(z-zz)/len,nz=(xx-x)/len;
      if(pointIn([a+nx*.45,c+nz*.45],r)){nx=-nx;nz=-nz;}
      const yaw=Math.atan2(nx,nz);
      const front=name==='主楼'&&nx>.7;
      const w=front?19:kind==='library'?15:wide?9:classic?7:4.4;
      const H=front?10:kind==='library'?8:classic?5:3.75;
      function door(m,u,v,y,width,d,ht){
        put(m,a+u*nz+v*nx,c-u*nx+v*nz,y,width,d,ht,yaw);
      }
      if(kind==='library'){
        libraryEntrance(door);
        doors.push([a+nx*9,c+nz*9,14]);
        continue;
      }
      doors.push([a+nx*2,c+nz*2,w/2+1]);
      door(slate,0,.27,1,w,.66,H);
      const n=front?6:wide?4:2;
      for(let j=0;j<n;j++)door(M.lit,((j+.5)/n-.5)*w,.63,1.38,w/n-.21,.13,H-.72);
      for(const s of [-1,1])door(ivory,s*w/2,1.44,1,.68,3,H);
      door(classic?ivory:steel,0,1.8,H+.85,w+1.5,4.2,.51);
      for(let k=0;k<5;k++)door(ledge,0,2,1+.14*k,w+2-k*.25,6-k*.79,.14);
      if(front){
        for(let j=0;j<=n;j++)door(ivory,w*(j/n-.5),3.12,1.6,.64,.78,H-.47);
        door(ledge,0,1.82,H+1.36,w+1,3.97,.68);
        door(ivory,0,1.82,H+2,w+1.74,4.52,.29);
        for(let j=-6;j<=6;j++)door(ivory,j*1.5,1,H+2.4,.53,.85,.6);
        door(ivory,0,1.12,h+.85,w+4,3.4,.86);
        for(let j=-5;j<=5;j++)door(ledge,j*1.94,2,h+.25,.84,.88,.6);
      }
    }
  }

  // East gate axis, aligned with the two mapped paths in front of the old hall.
  function plaza(){
    const yaw=.035;
    function tile(m,x,z,y,w,d,h){put(m,x,-422.4-.035*x+z,y,w,d,h,yaw);}
    tile(paving,32,0,.91,130,15,.13);
    for(let j=-1;j<=1;j++)tile(ivory,32,j*6,1.04,130,.32,.03);
    for(let x=-30;x<97;x+=6)tile(ivory,x,0,1.04,.16,14,.028);
    for(const s of [-1,1]){
      for(let x=10;x<94;x+=15){
        tile(hedge,x,s*10,1,11,2.8,.83);
        tile(wood,x,s*8,1,3.7,.86,.48);
        tile(wood,x,s*8.36,1.47,3.7,.15,.52);
        tile(slate,x-6,s*8,1,.22,.22,4);
        tile(M.lamp,x-6,s*8,5,.54,.54,.78);
      }
    }
    for(const r of [15,18]){
      for(let i=0;i<48;i++){
        const a=i*Math.PI/24;
        put(r===15?warm:ivory,42+r*Math.cos(a),-424+r*Math.sin(a),.95,2*Math.PI*r/48+.09,1.12,.18,-a-Math.PI/2);
      }
    }
  }
  function streets(roads){
    const lamps=[];
    for(const {line,pedestrian,width} of roads){
      if(pedestrian||width<4)continue;
      for(let i=1;i<line.length;i++){
        const [x,z]=line[i-1],dx=line[i][0]-x,dz=line[i][1]-z,l=Math.hypot(dx,dz);
        if(l<7)continue;
        const yaw=-Math.atan2(dz,dx);
        for(let j=4;j<l-3;j+=8){
          const a=x+dx*j/l,b=z+dz*j/l;
          if(a<-998||a>188||b<-727||b>388)continue;
          put(ivory,a,b,.87,3.4,.15,.017,yaw,true);
          if(j%32!==4||a<-992||a>182||b<-720||b>380)continue;
          const r=width*.5+.6,px=a-dz*r/l,pz=b+dx*r/l;
          if(Math.abs(px+5)<123&&Math.abs(pz-9)<106)continue;
          if(doors.some(([a,b,r])=>Math.hypot(a-px,b-pz)<r+1))continue;
          if(lamps.some(([u,v])=>Math.hypot(u-px,v-pz)<21))continue;
          put(slate,px,pz,.84,.18,.18,5,yaw);
          put(M.lamp,px,pz,5.84,.56,1.3,.29,yaw);
          lamps.push([px,pz]);
        }
      }
    }
    return lamps;
  }
  function build(){
    for(const {m,small,plane,items,cx,cz} of groups.values()){
      const mesh=new T.InstancedMesh(plane?pane:cube,m,items.length);
      items.forEach(({matrix,color},i)=>{
        mesh.setMatrixAt(i,matrix);
        if(small)mesh.setColorAt(i,color);
      });
      mesh.castShadow=!plane&&!small;
      mesh.receiveShadow=true;
      if(small)fine.push({mesh,x:150*cx+75,z:150*cz+75});
      scene.add(mesh);
    }
    groups.clear();
  }
  return {shell,facade,plaza,streets,build,doors,
    detail(distance,target){
      for(const {mesh,x,z} of fine){
        mesh.visible=distance<620&&Math.hypot(x-target.x,z-target.z)<255;
      }
    }};
}
