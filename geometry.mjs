import * as k from './kit/iso-kit.mjs';
import * as G from './kit/lathe.mjs';
import * as A from './kit/audit.mjs';
export function apparatus(top=false,N=16,gap=4,ball=3,phase=0){
  const TAU=Math.PI*2,n=(m,fn)=>Array.from({length:m},(_,j)=>fn(j)).join(''),plan=(x,y,w,d,r=1.5)=>({x,y,w,d,r});
  const base=plan(-118,-118,236,271,14),glass=plan(-109,-109,218,218,12);
  const W=top?470:720,H=top?510:476;
  const pose=top?{azimuth:89.999,elevation:89.99}:{azimuth:58,elevation:32};
  const P=k.fitProjection([...k.boxCorners(base,-23,0),...k.boxCorners(glass,42,54)],W,H,{pad:12,...pose});
  const R=A.recorder(P),cam=k.cameraOf(P),at=(x,y,z)=>k.iso([x,y,z],P),ring=(x,y,r,z)=>k.ring(x,y,r,z,P,Math.max(24,Math.ceil(4*r)));
  const L=(d,tone='lo',extra={})=>k.lineSvg(d,{tone,...extra}),line=(x,y,xx,yy,z)=>k.lineOnTop([x,y],[xx,yy],z,P);
  const seal=(p,z,t='mid')=>L(k.planOutline(p,z,P),t);
  const seam=(z,r)=>L(k.sideArc(0,0,r,z,P,120),'mid');
  const slot=(x,y,z,l,w=1.2)=>`<path d="${k.planOutline(plan(x,y,l,w,w/2),z,P)}" class="cut"/>`;
  const dot=(x,y,z,r=.55)=>k.dotsSvg([at(x,y,z)],{size:r,tone:'hi'});
  const screw=(x,y,z,r=1.5)=>L(ring(x,y,r,z),'mid')+`<path class="cut" d="${ring(x,y,r*.61,z)}"/>`+dot(x,y,z,.48);
  const screws=(p,margin,z,r)=>k.corners(p,margin).map(([x,y])=>screw(x,y,z,r)).join('');
  const rad=(x,y,r,m,z,fn)=>n(m,j=>fn(x+r*Math.cos(j*TAU/m),y+r*Math.sin(j*TAU/m),z,j));
  const ticks=(x,y,r,count,every,z,short,long)=>{
    const t=k.radialTicks(x,y,r,count,every,z,[short,long],P);
    return L(ring(x,y,r,z),'mid')+L(t.minor,'lo')+L(t.major,'hi');
  };
  function put(name,at,shape,svg,attrs=''){
    R.put({name,at,piece:name,svg:`<g data-part="${name}" ${attrs}>${svg}</g>`,shapes:[R.solid(shape)]});
  }
  function slab(name,p,z,h,cl,skin='',tone='mid',b=.5,attrs=''){
    put(name,[p.x+p.w/2,p.y+p.d/2,z+h/2],A.slab(p,z,h,{name}),k.solidSvg(k.slabOf(p,z,h,P,8,b),{tone,className:cl,crease:'lo'})+skin,attrs);
  }
  function cyl(name,x,y,r,z,h,cl='steel',skin='',tone='mid',b=.35,attrs=''){
    const g=k.cylinder(x,y,r,z,h,P,Math.max(48,Math.ceil(r*4.5)),b);
    put(name,[x,y,z+h/2],A.cylinder(x,y,r,z,h,{name,ground:name.startsWith('pad')}),k.solidSvg(g,{tone,className:cl,crease:'lo'})+skin,attrs);
  }
  const mtx=(x,y,z)=>k.topMatrix([x,y],z,P);
  const kn=(x,y,r,z,h,c)=>L(k.knurl(x,y,r,z,z+h,c,P,0),'mid');
  const rise=cam.k*cam.cosE;
  k.corners(base,18).forEach(([x,y],i)=>{
    cyl('pad'+i,x,y,10,-23,3,'rubber',L(k.sideArc(x,y,10,-21,P,22)),'lo');
    cyl('foot'+i,x,y,8,-20,6,'steel',kn(x,y,8,-20,5.7,40),'lo');
  });
  const vents=`<g transform="${k.sideMatrix([0,153],-8,P,'left')}">${n(2,t=>n(11,j=>`<rect x="${-102+148*t+j*4.7}" y="-2.9" width="2.1" height="5.8" rx="1" class="vent"/>`))}<rect x="-32" y="-3.6" width="64" height="7.2" rx="1" class="badge"/><text x="0" y="1.35" text-anchor="middle" class="etch">MC—16 / MAGNETICS</text></g>`;
  slab('chassis',base,-14,11,'shell',L(k.sideSeam(base,-12.4,P,8),'lo')+vents,'mid',1.35);
  const lid=k.insetPlan(base,1);
  slab('lid',lid,-3,3,'brushed',seal(k.insetPlan(lid,3),0,'lo')+screws(lid,8.2,0,1.75)+n(2,i=>n(5,j=>slot(i?81:-89,112+j*2.9,0,8))),'mid',.8);
  const ruler=plan(-69,144,138,4,.5);
  const rt=k.topTicks(-65,65,2.6,5,144,.45,[1.2,2.6],P);
  slab('scale',ruler,0,.45,'rubber',L(rt.minor,'mid')+L(rt.major,'hi')+dot(-67.2,146,.45)+dot(67.2,146,.45),'lo',.12);
  cyl('driveSeat',0,0,64,0,3,'rubber',seam(1,64),'lo');
  cyl('motor',0,0,58,3,14,'shell',kn(0,0,58,3,13.5,124),'mid',.5);
  cyl('bearing',0,0,50,17,4,'steel',seam(18.5,50));
  cyl('shaft',0,0,30,21,3,'rubber');
  cyl('rotor',0,0,99,24,7,'steel',seam(25,99)+seam(29.5,99)+kn(0,0,99,25,4.5,220),'mid',.6);
  let deck=L(ring(0,0,95.7,34),'lo')+`<g data-disc-ticks>${ticks(0,0,98.4,180,5,34,1,2.5)}</g>`+L([93.4,72,70,57,55,28,27].map(r=>ring(0,0,r,34)).join(''),'mid');
  deck+=`<g transform="${mtx(0,0,34)}"><g data-rotates>${n(8,j=>`<g transform="rotate(${j*45})"><rect x="34" y="-3.6" width="16" height="7.2" rx="3.6" class="milling"/><rect x="35" y="-2.6" width="14" height="5.2" rx="2.6" class="cut"/><circle cx="63.5" cy="0" r="2.4" class="milling"/><circle cx="63.5" cy="0" r="1.2" class="cut"/><circle cx="63.5" cy="0" r=".4" class="pin"/></g>`)}<path d="M69 0L65 -2L65 2Z" class="index-notch"/></g></g>`;
  cyl('platter',0,0,100,31,3,'turntable',deck,'hi',.6);
  cyl('hub',0,0,23,34,1.8,'steel',L(ring(0,0,20.8,35.8),'mid')+`<g data-bolts>${rad(0,0,17,6,35.8,(x,y,z)=>screw(x,y,z,1.4))}</g>`,'mid');
  cyl('collar',0,0,12,35.8,.9,'rubber',L(ring(0,0,10.5,36.7),'hi'));
  cyl('cap',0,0,8,36.7,1.4,'steel',L(ring(0,0,6.1,38.1),'mid')+L(k.ring(0,0,3,38.1,P,6),'hi'));
  for(let i=0;i<N;i++){
    const t=phase+i*TAU/N,x=83*Math.cos(t),y=-83*Math.sin(t), [ox,oy]=at(x,y,38);
    const face=L(ring(x,y,7.45,38),'mid')+`<path class="pole-mark" d="${line(x-2.5,y,x+2.5,y,38)}${i%2?'':line(x,y-2.5,x,y+2.5,38)}"/>`;
    cyl('mag'+i,x,y,9,34,4,'pole '+(i%2?'south':'north'),face,'hi',.55,'data-magnet="'+i+'" data-x="'+ox+'" data-y="'+oy+'"');
  }

const z0=38+gap,z1=z0+5, move='data-lift';
k.corners(glass,10).forEach(([x,y],i)=>{
  const threads=(z,r)=>L(k.sideArc(x,y,r,z,P,30),'mid');
  cyl('base'+i,x,y,10,0,4.4,'rubber',threads(1.3,10));
  cyl('sleeve'+i,x,y,7.8,4.4,14,'shell',kn(x,y,7.8,6.5,9,36)+threads(6.5,7.8)+threads(15.5,7.8));
  cyl('rod'+i,x,y,4.6,18.4,z0-21.4,'steel',threads(21.5,4.6)+threads(23,4.6),'mid',.25,'data-shaft="'+i+'"');
  cyl('support'+i,x,y,7.2,z0-3,3,'steel',threads(z0-1.2,7.2),'hi',.25,move);
  cyl('washer'+i,x,y,7.3,z1,1.25,'rubber','','mid',.15,move);
  cyl('lock'+i,x,y,5.8,z1+1.25,4.5,'steel',kn(x,y,5.8,z1+1.25,4.15,35)+screw(x,y,z1+5.75,2.45),'hi',.35,move);
});
const track=L(ring(0,0,83,z1),'hi',{className:'reference'})+seal(k.insetPlan(glass,2.2),z1,'mid');
slab('acrylic',glass,z0,5,'glass',track,'hi',.75,move);
const [gx,gy]=at(0,0,z1);
const bx=83*Math.cos(phase),by=-83*Math.sin(phase),br=ball*2,center=[bx,by,z1+br];
const [sx,sy]=k.iso(center,P);
const ballSvg=k.solidSvg(G.sphereOf(center,br,P),{lit:true,className:'orb'})+`<circle cx="${sx}" cy="${sy}" r="${br*cam.k}" fill="url(#steel${+top})" stroke="var(--rim)" stroke-width=".95"/><circle class="spin-dot" cx="${sx}" cy="${sy}" r="${br*cam.k*.13}"/>`;
put('sphere',center,A.ball(center,br,{name:'sphere'}),ballSvg,'data-ball data-x="'+sx+'" data-y="'+sy+'"');
const cp=plan(-78,113,156,28,5);
slab('console',cp,0,4,'rubber',L(k.sideSeam(cp,2,P,8)),'mid',.6);
slab('panel',k.insetPlan(cp,1),4,2.5,'shell',screws(k.insetPlan(cp,1),3.5,6.5,1.1)+n(8,j=>slot(-13,118+j*2.35,6.5,21,1)),'mid',.5);
slab('frame',plan(-65,118,45,18,2.5),6.5,1,'steel','','mid',.2);
const disp=`<g transform="${mtx(-42.5,127,7.8)}"><clipPath id="display${+top}"><rect x="-20" y="-7" width="40" height="14"/></clipPath><g clip-path="url(#display${+top})"><text x="-6" y="3.6" class="digit" text-anchor="middle">120</text><text x="12" y="2" class="unit" text-anchor="middle">RPM</text></g></g>`;
slab('display',plan(-63,119.5,41,15,1),7.5,.3,'display',disp,'lo',.1);
cyl('dialBase',52,127,12,6.5,.7,'shell',ticks(52,127,11.5,36,3,7.2,.95,1.94),'mid',.15);
cyl('dial',52,127,8.8,7.2,6.2,'steel',kn(52,127,8.8,7.2,5.7,52)+L(k.sideArc(52,127,8.8,12.9,P,40),'mid'),'hi',.5);
cyl('dialTop',52,127,7.5,13.4,.5,'turntable',`<g transform="${mtx(52,127,13.9)}"><path class="needle" d="M0 -3V-7.5"/></g>`,'hi',.2);
cyl('switchBase',25,127,7,6.5,1.5,'rubber');
cyl('switch',25,127,5.5,8,1.6,'steel',`<path d="${ring(25,127,2.4,9.6)}" class="led"/>`,'mid',.5);
A.settle(R,P,{step:.5});
R.items.sort((a,b)=>a.key-b.key);
const grad=`<defs><radialGradient id="steel${+top}" cx=".33" cy=".25" r=".73"><stop stop-color="#fff"/><stop offset=".14" stop-color="#fff"/><stop offset=".36" stop-color="#d2e1ee"/><stop offset=".57" stop-color="#8695a9"/><stop offset=".74" stop-color="#303c50"/><stop offset=".89" stop-color="#52627a"/><stop offset="1" stop-color="#e7f0fa"/></radialGradient></defs>`;
const meta={gx,gy,k:cam.k,rise,az:cam.sinA,ax:cam.cosA,se:cam.sinE,ce:cam.cosE};
const body=grad+'<path class="iso-halo" d="'+k.haloOf(base,-23,5,P)+'"/>'+R.items.map(o=>o.svg).join('');
const svg=k.figureSvg({width:W,height:H,label:'电机驱动交替磁极圆盘，钢球在四柱支撑的固定透明板上运动',body});
A.auditOrExit(R,P);
return {svg,meta,P};

}
