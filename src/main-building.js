import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import compressed from '../models/main.glb';

// The glazing is recessed behind the piers. Shade wall bases, frame reveals
// and the base of the light wells without a full-screen occlusion pass.
function tint(o){
  const {geometry:g,material:m}=o;
  const glass=['Sky','Blue','Lit','Glass'].includes(m.name);
  if(!glass&&!['Limestone','Eave','Edge','Paver','Lawn'].includes(m.name))return;
  const p=g.getAttribute('position'),n=g.getAttribute('normal');
  const colors=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){
    const h=p.getY(i);
    const up=n.getY(i);
    const s=up>.8?1:up<-.8?.63:.68+.32*Math.min(1,h/15);
    const v=glass?.55+h*.017:1;
    colors.set([s*v,s*v,s*v*(glass?1.08:1)],i*3);
  }
  g.setAttribute('color',new T.BufferAttribute(colors,3));
  m.vertexColors=true;
}

export async function loadMain(scene, pickables) {
  const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));
  const bytes = await new Response(stream).arrayBuffer();
  const {scene: root} = await new GLTFLoader().parseAsync(bytes, '');
  root.position.set(-5,0,9);
  root.rotation.y=.034;
  scene.add(root);
  root.updateMatrixWorld(true);
  const lights=new Map(), fine=[];
  const groups=new Map();
  for(const block of root.children) {
    const key=block.name.replace('Main_','');
    groups.set(key,block);
    block.traverse(o=>{
      if(!o.isMesh)return;
      const m=o.material;
      tint(o);
      o.receiveShadow=true;
      o.castShadow=!['Steel','Lantern','Lit','Blue','Sky'].includes(m.name);
      if(['Steel','Lantern'].includes(m.name))fine.push(o);
      if(['Lit','Lantern','Sky','Blue'].includes(m.name)){
        const warm=['Lit','Lantern'].includes(m.name);
        m.emissive.set(warm?'#ffc781':'#80c3df');
        lights.set(m,m.name==='Lantern'?1:warm?.58:.043);
      }
    });
    pickables.push(block);
  }
  function register(key, info) {
    const mesh=groups.get(key);
    if(!mesh)throw new Error('缺少新主楼分组 '+key);
    const b={...info,mesh,main:true,key,
      source:'Blender 建模 · 位置参考地图，塔楼 11 层、裙楼 6 层，尺寸及庭院景观为估算',
      description:key==='Court'?'会议中心屋顶为大平台，步桥连接两侧楼座，下方为庭院。':
        key==='Gate'?'北侧架空连接横跨入口，下方台阶通往大平台。':'新主楼'+key+'座。石材框架、分层玻璃幕墙和屋顶采光井参考北航竣工照片。'};
    mesh.traverse(o=>{if(o.isMesh)o.userData.building=b;});
    return b;
  }
  const bridge=register('Gate',{id:'gate',name:'新主楼北侧架空连接',height:42,center:[-8,-67]});
  return {register,bridge,
    light(v){for(const [m,k] of lights)m.emissiveIntensity=k*v;},
    detail(distance){for(const mesh of fine)mesh.visible=distance<830;},
  };
}
