import {readFileSync as read,writeFileSync as write,existsSync,mkdirSync} from 'node:fs';
import {apparatus} from './geometry.mjs';
import * as k from './kit/iso-kit.mjs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const flag=x=>process.argv.includes(x),file=f=>read(f,'utf8');
mkdirSync('checks',{recursive:true});
const cache='checks/geometry.json';
if(!flag('--quick')||!existsSync(cache)||flag('--audit')){
  const views=[false,true].map(top=>{
    const {svg,meta,P}=apparatus(top);
    const rods={};
    for(let gap=2;gap<=14;gap++){
      rods[gap]=k.corners({x:-109,y:-109,w:218,d:218},10).map(([x,y])=>
        k.solidSvg(k.cylinder(x,y,4.6,18.4,16.6+gap,P,48,.25),{tone:'mid',className:'steel',crease:'lo'})+
        [21.5,23].map(z=>k.lineSvg(k.sideArc(x,y,4.6,z,P,30),{tone:'mid'})).join(''));
    }
    return {svg,meta,rods};
  });
  write(cache,JSON.stringify(views));
}
if(flag('--rig'))process.exit();
const views=JSON.parse(file(cache)), css=file('kit/iso.css').split('.iso-figure{')[0]+file('style.css');
const code='const cameras='+JSON.stringify(views.map(({meta,rods})=>({...meta,rods})))+';\n'+file('model.mjs').replaceAll('export ','')+'\n'+file('app.js');
const result=file('template.html').replace('@STYLE',()=>css).replace('@VIEWS',()=>views.map((v,i)=>'<div class="camera" data-camera="'+i+'" '+(i?'hidden':'')+'>'+v.svg+'</div>').join('')).replace('@APP',()=>code).replace('@THEME',flag('--light')?'light':'dark').replace('@LICENSE',file('kit/LICENSE'));
write(flag('--light')?'checks/index-light.html':'index.html',result);
console.log('Built single-page lab',result.length);
