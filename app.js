const $=q=>document.querySelector(q),all=q=>Array.from(document.querySelectorAll(q));
const icons={
  cube:'M12 2 3 7v10l9 5 9-5V7L12 2ZM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5',
  list:'M4 4h16v16H4zM4 9h16M9 9v11M4 14h16',
  book:'M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5Q16 3 12 6v15',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 4 2.85q-1 .4-1 2M12 17h.01',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.6 1.6m12.8 12.8L20 20M4 20l1.6-1.6M18.4 5.6 20 4',
  moon:'M21 14a10 10 0 1 1-11-11A9 9 0 0 0 21 14Z',
  max:'M9 3H3v6M15 3h6v6M3 15v6h6m12-6v6h-6',min:'M3 9h6V3M21 9h-6V3M9 21v-6H3m12 6v-6h6',
  top:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 1v5m0 12v5M1 12h5m12 0h5M12 12h.01',
  trail:'M6 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm0 0h10a3 3 0 0 0 0-6H8a3 3 0 0 1 0-6h10m0 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0Z',
  play:'M6 4 20 12 6 20Z',pause:'M6 4H9V20H6ZM15 4H18V20H15Z',step:'M5 5l10 7-10 7ZM19 5v14',
  reset:'M3 4v6h6M3 10a9 9 0 1 1 2 8',down:'m6 9 6 6 6-6',go:'M4 12h16m-6-6 6 6-6 6',
  sliders:'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM17 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM11 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  plus:'M12 4v16M4 12h16',close:'M5 5l14 14M5 19 19 5',
  chart:'M3 3v17h18M6 14l4-5 4 3 6-7',pulse:'M2 12h5l3-9 4 18 3-9h5',
  download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  cw:'M21 3v7h-7M21 10a9 9 0 1 0-2 8',ccw:'M3 3v7h7M3 10a9 9 0 1 1 2 8'
};
const icon=key=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="${['pause','play'].includes(key)?'currentColor':'none'}" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[key]}"/></svg>`;
all('[data-i]').forEach(e=>e.innerHTML=icon(e.dataset.i));
function mark(sel,key,val){all(sel).forEach(e=>{const active=e.dataset[key]===String(val);e.classList.toggle('on',active);e.setAttribute('aria-pressed',active)})}
const presetNames={rest:'静止释放',forward:'同向起动',reverse:'反向起动',custom:'自定义'};
// id, name, symbol, unit, min, max, slider step, group, digits
const specs=[
  ['v0','初速度','v₀','m/s',-8,8,.01,'start',3],
  ['w0','初始自转','ω₀','rad/s',-4000,4000,1,'start',1],
  ['phi0','场相位','φ₀','°',0,180,1,'start',1],
  ['delta0','相位差','δ₀','°',-180,180,1,'start',1],
  ['T','模拟时长','','s',4,20,1,'run',0],
  ['rpm','磁盘转速','Ω','rpm',30,360,5,'rig',0],
  ['N','磁铁数量','N','块',6,24,2,'rig',0],
  ['a','钢球半径','a','mm',2,5,.1,'rig',2],
  ['gap','板下净空','h','mm',2,14,1,'rig',0],
  ['mu','静摩擦系数','μₛ','',0,.3,.005,'contact',3],
  ['muk','动摩擦系数','μₖ','',0,.3,.005,'contact',3],
  ['load','基准法向载荷','P₀','mN',20,500,5,'contact',0],
  ['torque','基准磁转矩','T₀','μN·m',0,60,1,'field',1],
  ['force','基准牵引力','Fₚ','mN',0,15,.25,'field',2],
  ['b','平动线性阻力','b','mN·s/m',0,10,.1,'field',2],
  ['d','平动二次阻力','d','mg/m',0,100,1,'field',1],
  ['ell','自转阻力矩系数','ℓ','nN·m·s',0,50,.5,'field',1]
].map(([id,title,sym,unit,min,max,step,group,dig])=>({id,title,sym,unit,min,max,step,group,dig}));
const spec=Object.fromEntries(specs.map(p=>[p.id,p]));
const startIds=['v0','w0','phi0','delta0'];
const prefs=matchMedia('(prefers-reduced-motion: reduce)');
let s={...defaults},m,t=0,playing=!prefs.matches,camIndex=0,tab='lab',visible=false,raf=0,last=0,channel='ratio',trail=true,toastId,rate=.25,ptab='start';
let max=duration*hz;const at=()=>Math.min(max,Math.round(t*hz));
const text=(id,str)=>{const el=$(id);if(el.textContent!==str)el.textContent=str};
const fmt=(x,d=3,plus=false)=>{if(Math.abs(x)<.5*10**(-d))x=0;return (plus&&x>0?'+':'')+x.toFixed(d).replace('-','−')};
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
const wrapDeg=(x,lo)=>{x=((x-lo)%360+360)%360+lo;return x};
function toast(str){clearTimeout(toastId);text('#toast',str);$('#toast').classList.add('show');toastId=setTimeout(()=>$('#toast').classList.remove('show'),2600)}
const fill=e=>e.style.setProperty('--perc',(e.valueAsNumber-Number(e.min))*100/(e.max-e.min)+'%');
const tickLabel=x=>String(x).replace('-','−');
// Build parameter rows. The faint notch on each track marks the default value.
specs.forEach(p=>{
  if(p.group==='run')return;
  const row=document.createElement('div');row.className='param';row.dataset.id=p.id;
  const def=defaults[p.id],perc=(def-p.min)*100/(p.max-p.min);
  row.innerHTML=`<div class="label"><span class="pname" title="双击恢复默认值">${p.title}${p.sym?` <em>${p.sym}</em>`:''}</span><span class="pval"><input class="num" type="number" id="${p.id}Num" min="${p.min}" max="${p.max}" step="any" aria-label="${p.title}数值" inputmode="decimal">${p.unit?`<small>${p.unit}</small>`:''}</span></div><div class="rng"><span>${tickLabel(p.min)}</span><div class="slot"><input aria-label="${p.title}" id="${p.id}" type="range" min="${p.min}" max="${p.max}" step="${p.step}">${p.group==='start'&&p.id!=='T'?'':`<i class="def" style="left:${perc}%" title="默认值 ${def}"></i>`}</div><span>${tickLabel(p.max)}</span></div>`;
  $(`.knobs[data-group=${p.group}]`).append(row);
  $('#'+p.id).oninput=e=>setParam(p.id,e.target.valueAsNumber);
  const num=$('#'+p.id+'Num');
  num.onchange=()=>{if(Number.isFinite(num.valueAsNumber))setParam(p.id,num.valueAsNumber);num.value=shown(p.id).toFixed(p.dig)};
  num.onblur=()=>{num.value=shown(p.id).toFixed(p.dig)};
  row.querySelector('.pname').ondblclick=()=>{setParam(p.id,defaults[p.id]);toast(p.title+'已恢复默认值')};
});
// Spin choice sits between the velocity and the spin rows.
const spinBox=document.createElement('div');spinBox.className='spinrow';
spinBox.innerHTML='<span class="label">自转初值</span><div class="segment spins"><button data-spin="roll" title="ω₀ = −v₀/a，接触点不滑动">纯滚动</button><button data-spin="none">无自转</button><button data-spin="set">指定</button></div>';
$('.param[data-id=w0]').before(spinBox);
const v0Sub=document.createElement('div');v0Sub.className='psub';v0Sub.id='v0Sub';$('.param[data-id=v0] .label').after(v0Sub);
// A preset becomes the starting point of a custom start when any start value is touched.
function adopt(){
  if(s.mode==='custom')return;
  const st=m.start;
  s.spin=s.mode==='reverse'?'roll':'none';
  s.v0=st.v;s.w0=st.w;s.phi0=st.phi;s.delta0=st.delta;
  s.mode='custom';
}
function setParam(id,x){
  const p=spec[id];x=Number(clamp(x,p.min,p.max).toFixed(p.dig));
  if(id==='N')x=clamp(2*Math.round(x/2),p.min,p.max);
  if(id==='gap'||id==='T')x=Math.round(x);
  if(startIds.includes(id)){adopt();if(id==='w0')s.spin='set'}
  s[id]=x;
  if(id==='mu'&&s.muk>s.mu){s.muk=s.mu;toast('动摩擦系数不能大于静摩擦系数，已一并调到 '+s.mu.toFixed(3))}
  if(id==='muk'&&s.muk>s.mu){s.mu=s.muk;toast('静摩擦系数不能小于动摩擦系数，已一并调到 '+s.muk.toFixed(3))}
  calculate();
}
function shown(id){
  if(id==='v0')return m.start.v;if(id==='w0')return m.start.w;
  if(id==='phi0')return m.start.phi;if(id==='delta0')return m.start.delta;
  return s[id];
}
const storeKey='magnetic-carousel-log-v1';
let log=[],stored=true;
function validRecord(o){
  if(!o||!o.s||!o.mean)return false;
  o.s=recordSettings(o.s);
  if(o.start&&!['v','w','phi','delta'].every(k=>Number.isFinite(o.start[k])))delete o.start;
  return Object.hasOwn(presetNames,o.s.mode)&&Object.hasOwn(spinNames,o.s.spin)&&specs.every(p=>Number.isFinite(o.s[p.id])&&o.s[p.id]>=p.min&&o.s[p.id]<=p.max)
    &&Number.isInteger(o.s.N/2)&&Number.isInteger(o.s.gap)&&[4,6,10,15,20].includes(o.s.T)&&o.s.muk<=o.s.mu
    &&['ratio','w','slip','coh'].every(k=>Number.isFinite(o.mean[k]))&&Number.isFinite(o.theory);
}
try{log=JSON.parse(localStorage.getItem(storeKey)||'[]').filter(validRecord)}
catch{stored=false;log=[]}
function persist(){try{localStorage.setItem(storeKey,JSON.stringify(log));stored=true}catch{stored=false}}
// The projected XY basis points clockwise in screen coordinates. Use (cos θ, −sin θ) for positive counterclockwise angles.
const camerasUI=all('.camera').map((el,j)=>{
  const get=sel=>el.querySelector(sel),select=sel=>[...el.querySelectorAll(sel)],c=cameras[j],ball=get('[data-ball]'),dot=get('.spin-dot');
  const mags=select('[data-magnet]').sort((a,b)=>a.dataset.magnet-b.dataset.magnet);
  for(let i=mags.length;i<24;i++){
    const copy=mags[i%2].cloneNode(true);copy.dataset.magnet=i;copy.dataset.part='mag'+i;
    mags.at(-1).after(copy);mags.push(copy);
  }
  const trailObj=document.createElementNS('http://www.w3.org/2000/svg','g');
  trailObj.innerHTML=Array.from({length:18},(_,i)=>`<path class="trail-line" opacity="${.035+i*.044}" stroke-width="${.8+.14*i}"/>`).join('');
  ball.before(trailObj);
  const lines=[...trailObj.children],wheel=get('[data-rotates]'),bx=+ball.dataset.x,by=+ball.dataset.y;
  const digit=get('.digit'),needle=get('.needle'),bolts=get('[data-bolts]'),ticks=get('[data-disc-ticks]');
    const marks=mags.map(mag=>{const node=mag.querySelector('.pole-mark');node.style.transformOrigin=mag.dataset.x+'px '+mag.dataset.y+'px';return node});
    const parent=mags[0].parentNode,boundary=document.createComment('magnet layer end');
    parent.insertBefore(boundary,select('[data-magnet]').at(-1).nextSibling);
    function rotateFace(node,z,a){
      const x=c.gx,y=c.gy+(47-z)*c.rise,co=Math.cos(a),si=Math.sin(a);
      node.setAttribute('transform','translate('+x+' '+y+') matrix('+[co,-si*c.se,si/c.se,co,0,0].join(' ')+') translate('+(-x)+' '+(-y)+')');
    }
  const post=select('[data-shaft]'),moves=select('[data-lift]');
  let gap=4;
  function setup(){
    digit.textContent=s.rpm;needle.setAttribute('transform','rotate('+(-140+(s.rpm-30)*280/330)+')');
    if(gap!==s.gap){
      moves.forEach(node=>node.setAttribute('transform','translate(0 '+(-(s.gap-4)*c.rise)+')'));
      post.forEach(node=>node.innerHTML=c.rods[s.gap][node.dataset.shaft]);gap=s.gap;
    }
    mags.forEach((b,i)=>b.style.display=i<s.N?'':'none');
  }
  const polar=(a,z)=>[c.gx+c.k*83*Math.sin(Math.atan2(c.az,c.ax)+a),c.gy+c.k*83*c.se*Math.cos(Math.atan2(c.az,c.ax)+a)-z*c.rise];
  function draw(i){
    const {disc,theta,beta}=m.data;
    const angle=disc[i]+.25, bAngle=theta[i]+.25;
    wheel.setAttribute('transform','rotate('+(-angle*180/Math.PI)+')');
    rotateFace(bolts,35.8,angle);rotateFace(ticks,34,angle);
      if(s.N>20 && j===0){
        const depth=a=>Math.cos(Math.atan2(c.az,c.ax)+angle+(+a.dataset.magnet)*2*Math.PI/s.N);
        const ordered=mags.slice(0,s.N).sort((a,b)=>depth(a)-depth(b));
        let next=boundary;
        for(let q=s.N-1;q>=0;q--){if(ordered[q].nextSibling!==next)parent.insertBefore(ordered[q],next);next=ordered[q]}
      }
      for(let p=0;p<s.N;p++){
      const b=mags[p],ang=angle+p*2*Math.PI/s.N,[x,y]=polar(ang,-9);
      b.setAttribute('transform','translate('+(x-b.dataset.x)+' '+(y-b.dataset.y)+')');
      
      marks[p].setAttribute('transform','matrix('+[Math.cos(ang),-Math.sin(ang)*c.se,Math.sin(ang)/c.se,Math.cos(ang),0,0].join(' ')+')');
    }
    const up=s.gap-4+2*s.a,[x,y]=polar(bAngle,up);
    ball.setAttribute('transform','translate('+x+' '+y+') scale('+(s.a/3)+') translate('+(-bx)+' '+(-by)+')');
    // Surface fiducial. Its normal follows the measured spin in the local tangent/vertical plane.
    const p=Math.atan2(c.az,c.ax)+bAngle,sa=Math.sin(beta[i]),ca=Math.cos(beta[i]);
    dot.setAttribute('cx',bx-5.5*c.k*sa*Math.cos(p));
    dot.setAttribute('cy',by+5.5*c.k*(sa*c.se*Math.sin(p)-ca*c.ce));
    dot.style.opacity=Math.max(0,Math.min(1,6*(sa*c.ce*Math.sin(p)+ca*c.se)));
    trailObj.style.display=trail&&i>0?'':'none';
    if(trail&&i>0){
      let a=polar(theta[Math.max(0,i-160)]+.25,up);
      lines.forEach((node,q)=>{
        const b=polar(theta[Math.round(Math.max(0,i-160)+(q+1)*Math.min(160,i)/lines.length)]+.25,up);
        node.setAttribute('d','M'+a.join(' ')+' L'+b.join(' '));a=b;
      });
    }
  }
  select('[data-part=switch],[data-part=switchBase]').forEach(node=>node.onclick=()=>toggle());
  select('[data-part=dial],[data-part=dialTop],[data-part=dialBase]').forEach(node=>node.onclick=e=>{s.rpm=Math.min(360,Math.max(30,s.rpm+(e.shiftKey?-5:5)));calculate()});
  return {el,setup,draw};
});
const chart=$('#chart'),ctx=chart.getContext('2d'),plot=$('#plot'),cache=document.createElement('canvas'),g=cache.getContext('2d');
const info={ratio:['公转速比','',3],w:['钢球自转','rad/s',2],slip:['接触点滑速','m/s',3],torque:['归一化磁转矩 T/T₀','',3]};
let chartMap,paint;
function series(){
  if(channel!=='torque')return m.data[channel];
  if(!m.data.torque)m.data.torque=m.T0===0?new Float64Array(m.samples+1):m.data.delta.map(Math.sin);
  return m.data.torque;
}
function sizePlot(){
  if(!m||tab!=='lab'||!plot.clientWidth)return;
  const w=plot.clientWidth,h=plot.clientHeight,dpr=Math.min(2,devicePixelRatio||1);
  chart.width=cache.width=Math.round(w*dpr);chart.height=cache.height=Math.round(h*dpr);
  const sc=getComputedStyle(document.body),color=k=>sc.getPropertyValue('--'+k);
  const data=series(),reqTorque=m.T0>0?m.limits.reqT/m.T0:NaN;
  const ref=channel==='ratio'?m.theory:channel==='w'?-m.theory*m.c/m.a:channel==='slip'?0:reqTorque;
  let min=Infinity,high=-Infinity;for(const x of data){if(x<min)min=x;if(x>high)high=x}
  const span=Math.max(high-min,channel==='ratio'?.035:channel==='w'?1:channel==='torque'?.05:.01);
  const bottom=(min+high)/2-.62*span,top=(min+high)/2+.62*span,l=54,r=w-15,u=12,b=h-24;
  const X=i=>l+(r-l)*i/max,Y=x=>u+(top-x)/(top-bottom)*(b-u);
  chartMap={l,r,X,Y,b,u};paint=color('accent');
  g.setTransform(dpr,0,0,dpr,0,0);g.font='11px Consolas, monospace';g.strokeStyle=color('axis');g.fillStyle=color('quiet');g.lineWidth=.7;
  const rule=(a,b,c,d)=>{g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke()};
  g.textAlign='right';g.textBaseline='middle';
  for(let j=0;j<=4;j++){const y=u+j*(b-u)/4;rule(l,y,r,y);g.fillText(fmt(top-j*(top-bottom)/4,span<.06?3:span<1?2:span<100?1:0),l-9,y)}
  g.textAlign='center';
  const T=m.T,stepT=T===15?3:T<=8?1:T<=16?2:5;
  for(let j=0;j<=T+1e-9;j+=stepT){const x=X(j*hz);rule(x,u,x,b);g.fillText(j+(j+stepT>T?' s':''),x,b+15)}
  // Shade the averaging window used for the verdict and the records.
  g.fillStyle=color('window');g.fillRect(X(.75*max),u,r-X(.75*max),b-u);
  g.fillStyle=color('quiet');g.textAlign='left';g.textBaseline='top';g.fillText((r-l)<320?'末段':'末段平均区间',X(.75*max)+6,u+5);g.textAlign='right';g.textBaseline='middle';
  const hasRef=Number.isFinite(ref)&&ref>=bottom&&ref<=top;$('#refname').hidden=!hasRef;
  text('#refname',channel==='slip'?'无滑动':channel==='ratio'?'理想反向速比':channel==='w'?'理想反向自转':'反向锁相所需');
  info.torque=m.T0===0?['磁转矩 T','μN·m',3]:['归一化磁转矩 T/T₀','',3];
  const [title,unit]=info[channel];text('#quantity',title+(unit?' ('+unit+')':''));
  if(hasRef){g.save();g.setLineDash([5,4]);g.strokeStyle=color('cold');g.lineWidth=1.3;rule(l,Y(ref),r,Y(ref));g.restore()}
  g.beginPath();for(let j=0;j<=max;j++){const y=Y(data[j]);if(j===0)g.moveTo(l,y);else g.lineTo(X(j),y)}
  g.strokeStyle=paint;g.lineWidth=1.2;g.lineJoin='round';g.stroke();
  trace(at());
}
function trace(i){
  if(!chartMap)return;
  const {X,Y,u,b}=chartMap,x=X(i),y=Y(series()[i]);
  ctx.resetTransform();ctx.clearRect(0,0,chart.width,chart.height);ctx.drawImage(cache,0,0);
  const scale=chart.width/plot.clientWidth;ctx.scale(scale,scale);ctx.fillStyle=paint;ctx.strokeStyle=paint;
  ctx.globalAlpha=.6;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,u);ctx.lineTo(x,b);ctx.stroke();ctx.globalAlpha=1;ctx.beginPath();ctx.arc(x,y,4,0,Math.PI*2);ctx.fill();
}
function sampleAt(e){const {l,r}=chartMap;return Math.round(max*Math.max(0,Math.min(1,(e.clientX-chart.getBoundingClientRect().left-l)/(r-l))))}
chart.onpointermove=e=>{const i=sampleAt(e),tip=$('#tip');tip.hidden=false;text('#tip',fmt(i/hz,3)+' s　'+fmt(series()[i],info[channel][2])+' '+info[channel][1]);tip.style.left=Math.max(0,Math.min(plot.clientWidth-tip.offsetWidth,chartMap.X(i)-tip.offsetWidth/2))+'px'};
chart.onpointerleave=()=>$('#tip').hidden=true;
chart.onclick=e=>seek(sampleAt(e));

// Unrolled-track sketch of the start state. +x is the disc direction; field and moment arrows are drawn inside the ball.
function drawStart(){
  const st=m.start,vr=st.v/m.c,ra=12+(s.a-2)*3.2,cx=140,plateY=74,cy=plateY-ra,ns='http://www.w3.org/2000/svg';
  const shift=wrapDeg(st.phi,0)/180*40;
  let mags='';
  for(let n=-6;n<=6;n++){const x=cx+shift+n*40;if(x<-20||x>300)continue;const north=((n%2)+2)%2===0;
    mags+=`<rect class="${north?'mn':'ms'}" x="${x-15}" y="88" width="30" height="11" rx="2.5"/><text class="ml" x="${x}" y="96.6">${north?'N':'S'}</text>`}
  const dir=(ang,len)=>[cx-len*Math.sin(ang),cy-len*Math.cos(ang)];
  const phi=st.phi*Math.PI/180,beta=(st.phi-st.delta)*Math.PI/180;
  const [fx,fy]=dir(phi,ra*.82),[bx,by]=dir(beta,ra*.72);
  const L=clamp(vr,-1.2,1.2)*52,vy=cy-ra-11;
  let vArrow='';
  if(Math.abs(L)>2.5){const e=cx+L,sgn=Math.sign(L);vArrow=`<path class="va" d="M${cx} ${vy}H${e}"/><path class="vah" d="M${e} ${vy}l${-7*sgn} -4.2v8.4z"/>`}
  else vArrow=`<circle class="vah" cx="${cx}" cy="${vy}" r="2.2"/>`;
  const labelLeft=L< -2.5||vy<33;
  const vLabelX=labelLeft?cx+Math.min(0,L)-8:cx+L+8,anchor=labelLeft?'end':'start';
  let spin='';
  if(Math.abs(st.w)>.05){
    // Positive spin is counterclockwise here, so the bottom of the ball moves along +x relative to its centre.
    const R=ra+6,a0=-.55*Math.PI,a1=.05*Math.PI,ccw=st.w>0,p=a=>[cx+R*Math.cos(a),cy+R*Math.sin(a)];
    const [x0,y0]=p(ccw?a1:a0),[x1,y1]=p(ccw?a0:a1),end=ccw?a0:a1,tang=ccw?-1:1;
    const tx=-Math.sin(end)*tang,ty=Math.cos(end)*tang,nx=Math.cos(end),ny=Math.sin(end);
    spin=`<path class="sa" d="M${x0} ${y0}A${R} ${R} 0 0 ${ccw?0:1} ${x1} ${y1}"/><path class="sah" d="M${x1+tx*6} ${y1+ty*6}L${x1+nx*3.6} ${y1+ny*3.6}L${x1-nx*3.6} ${y1-ny*3.6}z"/><text class="lab" x="${cx+R+7}" y="${cy+6}">ω₀ ${fmt(st.w,0,true)} rad/s</text>`;
  }
  $('#startFig').innerHTML=`<defs><radialGradient id="ballg" cx=".36" cy=".3" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#aab6c6"/><stop offset="1" stop-color="#3f4a5a"/></radialGradient></defs>
<g class="mags">${mags}</g><path class="disc" d="M12 106H48"/><path class="disch" d="M48 106l-5 -3v6z"/><text class="lab dim" x="54" y="108.6">磁盘运动</text>
<rect class="plate" x="0" y="${plateY}" width="280" height="6"/><text class="lab dim" x="276" y="${plateY-4}" text-anchor="end">固定板</text>
<circle cx="${cx}" cy="${cy}" r="${ra}" fill="url(#ballg)" class="ballc"/>
<path class="fa" d="M${cx} ${cy}L${fx} ${fy}"/><path class="ma" d="M${cx} ${cy}L${bx} ${by}"/><circle cx="${cx}" cy="${cy}" r="1.6" class="hub"/>
${spin}${vArrow}<text class="lab" x="${vLabelX}" y="${vy+3.6}" text-anchor="${anchor}">v₀ ${fmt(st.v,2,true)} m/s</text>
<g class="key"><path class="fa" d="M218 10h12"/><text class="lab dim" x="234" y="13">场方向</text><path class="ma" d="M218 23h12"/><text class="lab dim" x="234" y="26">有效磁矩</text></g>`;
  const slip=st.v+m.a*st.w;
  text('#startCap','接触点滑速 s₀ = '+fmt(slip,3,true)+' m/s'+(Math.abs(slip)<5e-4?'，纯滚动':'，起始即滑动'));
}
let lastPhase='';
function render(force=true){
  const i=at(),data=m.data,r=data.ratio[i];if(visible||force)camerasUI[camIndex].draw(i);if(graphVisible||force)trace(i);
  const phase=direction(r);
  if(lastPhase!==phase){
    $('#phase').innerHTML=`<i data-i="direction">${icon(phase==='反向'?'cw':phase==='同向'?'ccw':'top')}</i>${phase==='近静止'?phase:phase+'公转'}`;lastPhase=phase;
  }
  text('#time',fmt(i/hz,2));$('#scrub').value=i;fill($('#scrub'));
  text('#rpmVal',fmt(r*s.rpm,1,true));text('#qVal',fmt(r,3,true));text('#spinVal',fmt(data.w[i],2));text('#slipVal',fmt(data.slip[i],3));
}
function dirtyGroups(){
  const groups={start:s.mode!=='reverse'};
  specs.forEach(p=>{if(p.group!=='start'&&p.group!=='run'&&s[p.id]!==defaults[p.id])groups[p.group]=true});
  return groups;
}
function calculate(){
  m=simulate(s);t=0;last=0;max=m.samples;
  $('#scrub').max=max;text('#endTime',m.T.toFixed(2)+' s');
  $('#dur').value=String(s.T);
  specs.forEach(p=>{
    if(p.group==='run')return;
    const x=shown(p.id),e=$('#'+p.id),n=$('#'+p.id+'Num');
    e.value=clamp(x,p.min,p.max);fill(e);
    if(document.activeElement!==n)n.value=x.toFixed(p.dig);
  });
  const custom=s.mode==='custom';
  all('.knobs[data-group=start] .param').forEach(e=>e.classList.toggle('derived',!custom&&e.dataset.id!=='T'));
  $('.param[data-id=w0]').classList.toggle('derived',!custom||s.spin!=='set');
  mark('[data-mode]','mode',s.mode);mark('[data-spin]','spin',custom?s.spin:(s.mode==='reverse'?'roll':'none'));$('.spins').classList.toggle('derived',!custom);
  text('#v0Sub','= '+fmt(m.start.v/m.c,3,true)+' c，相当于公转 '+fmt(m.start.v/m.c*s.rpm,1,true)+' rpm'+(custom?'':'，拖动即转为自定义'));
  const dg=dirtyGroups();all('[data-ptab]').forEach(e=>e.classList.toggle('dirty',!!dg[e.dataset.ptab]));
  const changed=specs.filter(p=>p.group!=='start'&&s[p.id]!==defaults[p.id]).length+(s.mode!=='reverse');
  text('#dirty',changed?'相对默认值改动 '+changed+' 处，双击参数名可单项恢复':'');
  camerasUI.forEach(x=>x.setup());drawStart();
  const {forwardPin,forwardT,reverseT,reverseF,reqT,reqF}=m.limits;
  text('#prediction',`当前几何条件下 q = ${fmt(m.q)}，理想反向速比为 ${fmt(m.theory)}。${presetNames[s.mode]}的末段平均速比为 ${fmt(m.mean.ratio,3,true)}。`);
  text('#bounds','反向锁相纯滚动所需的平均转矩为 '+fmt(reqT*1e6,2)+' μN·m，合静摩擦力为 '+fmt(reqF*1e3,2)+' mN，静摩擦上限为 '+fmt(m.fs*1e3,2)+' mN。'+(reverseT&&reverseF?'两项必要条件均满足。':'至少有一项条件不满足，不能据理想公式预测反向速度。')+'同向滑行的牵引力与转矩条件'+(forwardPin&&forwardT?'均满足。':'未同时满足。')+'这些条件未检验向心磁力或稳定性。');
  text('#paramsNow',`本轮有效牵引力幅值 ${fmt(m.Fp*1e3,2)} mN，有效磁转矩幅值 ${fmt(m.T0*1e6,2)} μN·m，法向载荷 ${fmt(m.P*1e3,1)} mN，静、动摩擦系数 ${s.mu.toFixed(3)}、${s.muk.toFixed(3)}。`);
  text('#constNow',`钢密度 7800 kg/m³，基准法向载荷 ${s.load} mN。b = ${s.b} mN·s/m，d = ${s.d} mg/m，ℓ = ${s.ell} nN·m·s。`);
  $('#contactNow').innerHTML=`<div><span>法向载荷 P</span><b>${fmt(m.P*1e3,1)} mN</b></div><div><span>静摩擦上限 μₛP</span><b>${fmt(m.fs*1e3,2)} mN</b></div><div><span>滑动摩擦 μₖP</span><b>${fmt(m.fk*1e3,2)} mN</b></div><div class="${reverseF?'ok':'no'}"><span>反向纯滚动所需</span><b>${fmt(reqF*1e3,2)} mN</b></div>`;
  const state=classify(m);text('#stateChip',state);$('#stateChip').dataset.kind=state.startsWith('反向')?'rev':state.startsWith('同向')?'fwd':'rest';
  text('#meanVal',fmt(m.mean.ratio,3,true));text('#theoryVal',fmt(m.theory,3));
  $('#checks').innerHTML=[['反向转矩',reverseT],['反向摩擦',reverseF],['同向牵引',forwardPin],['同向转矩',forwardT]].map(([k,ok])=>`<span class="${ok?'ok':'no'}" title="${ok?'必要条件满足':'必要条件不满足'}">${ok?'✓':'✕'} ${k}</span>`).join('');
  text('#recordNote','每次记录取模拟时长最后 1/4 的平均值。'+(stored?'数据保存在当前浏览器。':'当前仅保存在内存中，请及时导出。'));
  sizePlot();render();schedule();
}
let graphVisible=false;
const active=()=>playing&&(visible||graphVisible)&&tab==='lab'&&!document.hidden&&!$('#guide').open;
function tick(now){
  raf=0;
  if(!active()){last=0;return}
  if(last)t=(t+Math.min((now-last)/1000,.05)*rate)%m.T;
  last=now;render(false);schedule();
}
function schedule(){
  if(active()){if(!raf)raf=requestAnimationFrame(tick)}
  else {cancelAnimationFrame(raf);last=0;raf=0}
}
function toggle(next=!playing){
  playing=next;
  $('#play i').innerHTML=icon(playing?'pause':'play');$('#play').title=playing?'暂停（空格）':'播放（空格）';
  $('#play').setAttribute('aria-label',playing?'暂停':'播放');
  text('#liveState',playing?'运行中':'已暂停');
  $('#liveState').classList.toggle('hold',!playing);
  $('#bench').classList.toggle('paused',!playing);
  schedule();
}
function seek(i){toggle(false);t=Math.max(0,Math.min(max,i))/hz;render()}
function setView(j){camIndex=j;mark('[data-view]','view',j);camerasUI.forEach((x,q)=>x.el.hidden=j!==q);render()}
function expand(){
  const big=$('#bench').classList.toggle('large'),but=$('#enlarge');
  but.querySelector('i').innerHTML=icon(big?'min':'max');
  but.title=big?'还原装置':'放大装置';but.setAttribute('aria-label',but.title);
  all('header,.controls,.results,.foot').forEach(e=>e.inert=big);
  if(!big)sizePlot();
}
function setPtab(name){ptab=name;mark('[data-ptab]','ptab',name);all('[data-ptab]').forEach(e=>e.setAttribute('aria-selected',e.dataset.ptab===name));all('.pane').forEach(e=>e.hidden=e.dataset.pane!==name)}
all('[data-ptab]').forEach(e=>e.onclick=()=>setPtab(e.dataset.ptab));
$('#play').onclick=()=>toggle();$('#step').onclick=()=>seek(at()+10);
$('#again').onclick=()=>{t=0;render();toggle(true)};
$('#scrub').oninput=e=>seek(e.target.valueAsNumber);
$('#rate').onchange=e=>rate=Number(e.target.value);
$('#dur').onchange=e=>setParam('T',Number(e.target.value));
$('#enlarge').onclick=expand;
$('#trail').onclick=e=>{trail=!trail;e.currentTarget.setAttribute('aria-pressed',trail);render()};
$('#reset').onclick=()=>{s={...defaults};calculate();toast('已恢复全部默认参数')};
all('[data-view]').forEach(e=>e.onclick=()=>setView(+e.dataset.view));
all('[data-channel]').forEach(e=>e.onclick=()=>{channel=e.dataset.channel;mark('[data-channel]','channel',channel);sizePlot()});
all('[data-mode]').forEach(e=>e.onclick=()=>{const k=e.dataset.mode;if(k==='custom')adopt();else s.mode=k;calculate()});
all('[data-spin]').forEach(e=>e.onclick=()=>{adopt();const k=e.dataset.spin;if(k==='set')s.w0=m.start.w;s.spin=k;calculate()});
$('.stage').onkeydown=e=>{
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','Enter','Home','End'].includes(e.key))e.preventDefault();
  if(e.key===' '||e.key==='Enter')toggle();
  if(e.key==='ArrowRight'||e.key==='ArrowLeft')seek(at()+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?100:10));
  if(e.key==='Home'||e.key==='End')seek(e.key==='Home'?0:max);
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){s.rpm=Math.min(360,Math.max(30,s.rpm+(e.key==='ArrowUp'?5:-5)));calculate()}
};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&$('#bench').classList.contains('large'))expand();
  if(e.code==='Space'&&tab==='lab'&&document.activeElement===document.body&&!$('#guide').open){e.preventDefault();toggle()}
});
$('#guideBtn').onclick=()=>{$('#guide').showModal();schedule()};
$('#guide').onclose=schedule;
function theme(name){
  document.body.dataset.theme=name;$('#theme i').innerHTML=icon(name==='dark'?'sun':'moon');sizePlot();
}
$('#theme').onclick=()=>theme(document.body.dataset.theme==='light'?'dark':'light');
const startHeaders=['初速度_m_s','初始自转_rad_s','初始场相位_deg','初始相位差_deg'];
const headers=['起动方式','自转初值',...startHeaders,...specs.filter(p=>!startIds.includes(p.id)).map(p=>p.title+(p.unit?'_'+p.unit.replaceAll('·','').replace('/','_'):''))];
const startOf=o=>o.start||startOfRun(o.s);
const vals=(p,st)=>[presetNames[p.mode],p.mode==='custom'?spinNames[p.spin]:'预设',...[st.v,st.w,st.phi,st.delta].map(x=>+x.toFixed(6)),...specs.filter(q=>!startIds.includes(q.id)).map(q=>p[q.id])];
function download(name,rows){
  const csv=rows.map(x=>x.join(',')).join('\r\n');
  const url=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download=name+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function exportTrace(run){
  const d=run.data,param=vals(run.s,run.start);
  const rows=[['时间_s','球心公转_rpm','速比','球速_m_s','自转_rad_s','滑速_m_s','磁场相位_rad','相位差_rad',...headers,'磁转矩_μN·m']];
  for(let i=0;i<=run.samples;i++)rows.push([(i/hz).toFixed(3),...[d.ratio[i]*run.s.rpm,d.ratio[i],d.v[i],d.w[i],d.slip[i],d.phi[i],d.delta[i]].map(x=>x.toFixed(8)),...param,(run.T0*1e6*Math.sin(d.delta[i])).toFixed(8)]);
  download('磁性旋转木马_'+presetNames[run.s.mode]+'_'+run.s.rpm+'rpm_'+Date.now(),rows);
}
$('#traceCsv').onclick=()=>exportTrace(m);
$('#export').onclick=()=>download('磁性旋转木马_实验汇总_'+Date.now(),[['编号',...headers,'理想反向速比','末段平均速比','末段平均自转_rad_s','末段平均绝对滑速_m_s','相位相干度','运动状态'],...log.map((o,i)=>[i+1,...vals(o.s,startOf(o)),o.theory,o.mean.ratio,o.mean.w,o.mean.slip,o.mean.coh,classify(o)])]);
function rows(){
  text('#count',log.length);$('#export').disabled=!log.length;
  text('#recordNote','每次记录取模拟时长最后 1/4 的平均值。'+(stored?'数据保存在当前浏览器。':'当前仅保存在内存中，请及时导出。'));
  if(!log.length){
    $('#rows').innerHTML='<div class="empty"><h3>还没有实验记录</h3><p>在模拟实验中点击“记录本次实验”，就能在这里比较结果。</p><button class="main" data-return>开始实验</button></div>';return;
  }
  $('#rows').innerHTML='<table><thead><tr>'+['编号','起动方式','初速 m/s','盘速 rpm','磁铁数','球半径 mm','净空 mm','μₛ / μₖ','平均速比','平均自转 rad/s','运动状态','操作'].map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+log.map((o,i)=>`<tr><td>${String(i+1).padStart(2,'0')}</td><td>${presetNames[o.s.mode]}</td><td>${fmt(startOf(o).v,2,true)}</td><td>${o.s.rpm}</td><td>${o.s.N}</td><td>${o.s.a}</td><td>${o.s.gap}</td><td>${o.s.mu.toFixed(3)} / ${o.s.muk.toFixed(3)}</td><td>${fmt(o.mean.ratio,4,true)}</td><td>${fmt(o.mean.w,2)}</td><td>${classify(o)}</td><td><button data-load="${i}">复现</button><button data-csv="${i}">曲线 CSV</button><button data-delete="${i}">删除</button></td></tr>`).reverse().join('')+'</tbody></table>';
}
$('#rows').onclick=e=>{
  const d=e.target.dataset;
  if('return'in d)switchTab('lab');
  if('load'in d){s={...defaults,...log[d.load].s};switchTab('lab');calculate();toggle(!prefs.matches);toast('已载入第 '+(+d.load+1)+' 次实验')}
  if('csv'in d)exportTrace(simulate(log[d.csv].s));
  if('delete'in d&&confirm('删除这条实验记录？')){log.splice(+d.delete,1);persist();rows()}
};
$('#save').onclick=()=>{log.push({s:{...s},start:{...m.start},mean:m.mean,theory:m.theory});persist();rows();toast((stored?'已记录':'仅保存在本页，')+'第 '+log.length+' 次实验，末段平均速比 '+fmt(m.mean.ratio,3,true))};
function switchTab(next){
  tab=next;all('.page').forEach(e=>e.hidden=e.id!==next);mark('[data-tab]','tab',next);window.scrollTo(0,0);
  if(next==='lab'){sizePlot();render()}schedule()
}
all('[data-tab]').forEach(e=>e.onclick=()=>switchTab(e.dataset.tab));
$('[data-back]').onclick=()=>switchTab('lab');
new IntersectionObserver(items=>{visible=items.at(-1).isIntersecting;if(visible)render();schedule()}).observe($('#bench'));
new IntersectionObserver(items=>{graphVisible=items.at(-1).isIntersecting;if(graphVisible)render();schedule()}).observe($('.results'));
new ResizeObserver(sizePlot).observe(plot);document.addEventListener('visibilitychange',schedule);
prefs.addEventListener('change',()=>{if(prefs.matches)toggle(false)});
rows();theme(document.body.dataset.theme);calculate();toggle(playing);setView(0);setPtab(ptab);
mark('[data-mode]','mode',s.mode);mark('[data-channel]','channel',channel);mark('[data-tab]','tab',tab);
