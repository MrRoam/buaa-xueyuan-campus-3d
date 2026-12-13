import {startXueyuan} from './app.js';
import {startCampus} from './new-campuses.js';
const q=new URLSearchParams(location.search),key=['shahe','hangzhou'].includes(q.get('campus'))?q.get('campus'):'xueyuan';
const nav=document.createElement('nav');nav.className='campus-switch';nav.setAttribute('aria-label','切换校区');
for(const [id,name]of [['xueyuan','学院路'],['shahe','沙河'],['hangzhou','杭州']]){const a=document.createElement('a'),u=new URL(location.href);u.search='';u.searchParams.set('campus',id);a.href=u.href;a.textContent=name;if(id===key)a.setAttribute('aria-current','page');nav.append(a);}
document.querySelector('header').append(nav);
if(key==='xueyuan'){
  const preview=document.createElement('button');
  preview.textContent='像素北航 · 全校画风图鉴';
  preview.onclick=()=>location.assign('pixel.html');
  document.querySelector('#about').before(preview);
}
document.querySelector('#place').addEventListener('change',()=>document.querySelector('#browse-panel').hidePopover());
document.querySelector('#about').addEventListener('click',()=>document.querySelector('#more-panel').hidePopover());
if(key==='xueyuan')startXueyuan().catch(error=>{
  console.error(error);
  document.querySelector('#loading p').textContent='模型加载失败，请使用新版浏览器刷新重试。';
});else startCampus(key);
