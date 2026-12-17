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
const presetNames={rest:'静止释放',forward:'同向起动',reverse:'反向起动'};
const specs=[['rpm','磁盘转速','rpm',30,360,5],['N','磁铁数量','块',6,24,2],['a','钢球半径','mm',2,5,.1],['gap','板下净空','mm',2,14,1],['mu','静摩擦系数','',.01,.14,.005],['torque','基准磁转矩','μN·m',0,48,1],['force','基准牵引力','mN',0,12,.25]];
const prefs=matchMedia('(prefers-reduced-motion: reduce)');
let s={...defaults},m,t=0,playing=!prefs.matches,camIndex=0,tab='lab',visible=false,raf=0,last=0,channel='ratio',trail=true,toastId,rate=.25;
const max=duration*hz,at=()=>Math.min(max,Math.round(t*hz));
const text=(id,str)=>{const el=$(id);if(el.textContent!==str)el.textContent=str};
const fmt=(x,d=3,plus=false)=>{if(Math.abs(x)<.5*10**(-d))x=0;return (plus&&x>0?'+':'')+x.toFixed(d).replace('-','−')};
const val=(v,id)=>id==='mu'?v.toFixed(3):id==='a'?v.toFixed(1):String(v);
function toast(str){clearTimeout(toastId);text('#toast',str);$('#toast').classList.add('show');toastId=setTimeout(()=>$('#toast').classList.remove('show'),2300)}
const fill=(e)=>e.style.setProperty('--perc',(e.valueAsNumber-Number(e.min))*100/(e.max-e.min)+'%');
specs.forEach(([id,title,unit,min,high,step],i)=>{
  const wrap=document.createElement('label');wrap.className='param';
  wrap.innerHTML=`<span class="label">${title}<output><span id="${id}Value"></span><small>${unit}</small></output></span><span class="rng"><span>${min}</span><input aria-label="${title}" id="${id}" type="range" min="${min}" max="${high}" step="${step}"><span>${high}</span></span>`;
  $(i<4?'#knobs':'#more').append(wrap);
  $('#'+id).oninput=e=>{s[id]=e.target.valueAsNumber;calculate()};
});
const storeKey='magnetic-carousel-log-v1';
let log=[],stored=true;
try{log=JSON.parse(localStorage.getItem(storeKey)||'[]').filter(o=>o.s&&Object.hasOwn(presetNames,o.s.mode)&&specs.every(([key,,,min,high])=>Number.isFinite(o.s[key])&&o.s[key]>=min&&o.s[key]<=high)&&Number.isInteger(o.s.N/2)&&Number.isInteger(o.s.gap)&&['ratio','w','slip','coh'].every(k=>Number.isFinite(o.mean[k]))&&Number.isFinite(o.theory))}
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
const info={ratio:['公转速比','',3],w:['钢球自转','rad/s',2],slip:['接触点滑速','m/s',3]};
let chartMap,paint;
function sizePlot(){
  if(!m||tab!=='lab'||!plot.clientWidth)return;
  const w=plot.clientWidth,h=plot.clientHeight,dpr=Math.min(2,devicePixelRatio||1);
  chart.width=cache.width=Math.round(w*dpr);chart.height=cache.height=Math.round(h*dpr);
  const sc=getComputedStyle(document.body),color=k=>sc.getPropertyValue('--'+k);
  const data=m.data[channel],ref=channel==='ratio'?m.theory:channel==='w'?-m.theory*m.c/m.a:0;
  const min=Math.min(...data),high=Math.max(...data);
  const span=Math.max(high-min,channel==='ratio'?.035:channel==='w'?1:.01);
  const bottom=(min+high)/2-.65*span,top=(min+high)/2+.65*span,l=54,r=w-15,u=12,b=h-24;
  const X=i=>l+(r-l)*i/max,Y=x=>u+(top-x)/(top-bottom)*(b-u);
  chartMap={l,r,X,Y,b,u};paint=color('accent');
  g.setTransform(dpr,0,0,dpr,0,0);g.font='11px Consolas, monospace';g.strokeStyle=color('axis');g.fillStyle=color('quiet');g.lineWidth=.7;
  const rule=(a,b,c,d)=>{g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke()};
  g.textAlign='right';g.textBaseline='middle';
  for(let j=0;j<=4;j++){const y=u+j*(b-u)/4;rule(l,y,r,y);g.fillText(fmt(top-j*(top-bottom)/4,span<.06?3:span<1?2:span<100?1:0),l-9,y)}
  g.textAlign='center';
  for(let j=0;j<=6;j++){const x=X(j*1000);rule(x,u,x,b);g.fillText(j+(j===6?' s':''),x,b+15)}
  $('#refname').hidden=ref<bottom||ref>top;
  text('#refname',channel==='slip'?'无滑动':channel==='ratio'?'理想反向速比':'理想反向自转');
  const [title,unit]=info[channel];text('#quantity',title+(unit?' ('+unit+')':''));
  if(!$('#refname').hidden){g.save();g.setLineDash([5,4]);g.strokeStyle=color('cold');g.lineWidth=1.3;rule(l,Y(ref),r,Y(ref));g.restore()}
  g.beginPath();for(let j=0;j<=max;j++){const y=Y(data[j]);if(j===0)g.moveTo(l,y);else g.lineTo(X(j),y)}
  g.strokeStyle=paint;g.lineWidth=1.35;g.lineJoin='round';g.stroke();
  trace(at());
}
function trace(i){
  if(!chartMap)return;
  const {X,Y,u,b}=chartMap,x=X(i),y=Y(m.data[channel][i]);
  ctx.resetTransform();ctx.clearRect(0,0,chart.width,chart.height);ctx.drawImage(cache,0,0);
  const scale=chart.width/plot.clientWidth;ctx.scale(scale,scale);ctx.fillStyle=paint;ctx.strokeStyle=paint;
  ctx.globalAlpha=.6;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,u);ctx.lineTo(x,b);ctx.stroke();ctx.globalAlpha=1;ctx.beginPath();ctx.arc(x,y,4,0,Math.PI*2);ctx.fill();
}
function sampleAt(e){const {l,r}=chartMap;return Math.round(max*Math.max(0,Math.min(1,(e.clientX-chart.getBoundingClientRect().left-l)/(r-l))))}
chart.onpointermove=e=>{const i=sampleAt(e),tip=$('#tip');tip.hidden=false;text('#tip',fmt(i/hz,3)+' s　'+fmt(m.data[channel][i],info[channel][2])+' '+info[channel][1]);tip.style.left=Math.max(0,Math.min(plot.clientWidth-tip.offsetWidth,chartMap.X(i)-tip.offsetWidth/2))+'px'};
chart.onpointerleave=()=>$('#tip').hidden=true;
chart.onclick=e=>seek(sampleAt(e));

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
function calculate(){
  m=simulate(s);t=0;last=0;
  specs.forEach(([id])=>{const e=$('#'+id);e.value=s[id];fill(e);text('#'+id+'Value',val(s[id],id))});
  mark('[data-mode]','mode',s.mode);
  camerasUI.forEach(x=>x.setup());
  text('#prediction',`当前几何条件下 q = ${fmt(m.q)}，理想反向速比为 ${fmt(m.theory)}。${presetNames[s.mode]}的末段平均速比为 ${fmt(m.mean.ratio,3,true)}。`);
  const {forwardPin,forwardT,reverseT,reverseF,reqT,reqF}=m.limits;
    text('#bounds','反向锁相纯滚动所需的平均转矩为 '+fmt(reqT*1e6,2)+' μN·m，合静摩擦力为 '+fmt(reqF*1e3,2)+' mN，静摩擦上限为 '+fmt(m.fs*1e3,2)+' mN。'+(reverseT&&reverseF?'两项必要条件均满足。':'至少有一项条件不满足，不能据理想公式预测反向速度。')+'同向滑行的牵引力与转矩条件'+(forwardPin&&forwardT?'均满足。':'未同时满足。')+'这些条件未检验向心磁力或稳定性。');
    text('#paramsNow',`本轮有效牵引力幅值 ${fmt(m.Fp*1e3,2)} mN，有效磁转矩幅值 ${fmt(m.T0*1e6,2)} μN·m，法向载荷 ${fmt(m.P)} N。`);
  sizePlot();render();schedule();
}
let graphVisible=false;
const active=()=>playing&&(visible||graphVisible)&&tab==='lab'&&!document.hidden&&!$('#guide').open;
function tick(now){
  raf=0;
  if(!active()){last=0;return}
  if(last)t=(t+Math.min((now-last)/1000,.05)*rate)%duration;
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
$('#play').onclick=()=>toggle();$('#step').onclick=()=>seek(at()+10);
$('#again').onclick=()=>{t=0;render();toggle(true)};
$('#scrub').oninput=e=>seek(e.target.valueAsNumber);
$('#rate').onchange=e=>rate=Number(e.target.value);
$('#enlarge').onclick=expand;
$('#trail').onclick=e=>{trail=!trail;e.currentTarget.setAttribute('aria-pressed',trail);render()};
$('#reset').onclick=()=>{s={...defaults};calculate();toast('已恢复默认实验参数')};
all('[data-view]').forEach(e=>e.onclick=()=>setView(+e.dataset.view));
all('[data-channel]').forEach(e=>e.onclick=()=>{channel=e.dataset.channel;mark('[data-channel]','channel',channel);sizePlot()});
all('[data-mode]').forEach(e=>e.onclick=()=>{s.mode=e.dataset.mode;calculate()});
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
const headers=['起动方式','磁盘转速_rpm','磁铁数','球半径_mm','净空_mm','静摩擦系数','基准转矩_uNm','基准牵引力_mN'];
const vals=p=>[presetNames[p.mode],...specs.map(([id])=>p[id])];
function download(name,rows){
  const csv=rows.map(x=>x.join(',')).join('\r\n');
  const url=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download=name+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function exportTrace(run){
  const d=run.data,param=vals(run.s);
  const rows=[['时间_s','球心公转_rpm','速比','球速_m_s','自转_rad_s','滑速_m_s','磁场相位_rad','相位差_rad',...headers]];
  for(let i=0;i<=max;i++)rows.push([(i/hz).toFixed(3),...[d.ratio[i]*run.s.rpm,d.ratio[i],d.v[i],d.w[i],d.slip[i],d.phi[i],d.delta[i]].map(x=>x.toFixed(8)),...param]);
  download('磁性旋转木马_'+presetNames[run.s.mode]+'_'+run.s.rpm+'rpm_'+Date.now(),rows);
}
$('#traceCsv').onclick=()=>exportTrace(m);
$('#export').onclick=()=>download('磁性旋转木马_实验汇总_'+Date.now(),[['编号',...headers,'理想反向速比','末段平均速比','末段平均自转_rad_s','末段平均绝对滑速_m_s','相位相干度','运动状态'],...log.map((o,i)=>[i+1,...vals(o.s),o.theory,o.mean.ratio,o.mean.w,o.mean.slip,o.mean.coh,classify(o)])]);
function rows(){
  text('#count',log.length);$('#export').disabled=!log.length;
  text('#recordNote','每次记录取 6 秒模拟的最后 1.5 秒平均值。'+(stored?'数据保存在当前浏览器。':'当前仅保存在内存中，请及时导出。'));
  if(!log.length){
    $('#rows').innerHTML='<div class="empty"><h3>还没有实验记录</h3><p>在模拟实验中点击“记录本次实验”，就能在这里比较结果。</p><button class="main" data-return>开始实验</button></div>';return;
  }
  $('#rows').innerHTML='<table><thead><tr>'+['编号','起动方式','盘速 rpm','磁铁数','球半径 mm','净空 mm','平均速比','平均自转 rad/s','运动状态','操作'].map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+log.map((o,i)=>`<tr><td>${String(i+1).padStart(2,'0')}</td><td>${presetNames[o.s.mode]}</td><td>${o.s.rpm}</td><td>${o.s.N}</td><td>${o.s.a}</td><td>${o.s.gap}</td><td>${fmt(o.mean.ratio,4,true)}</td><td>${fmt(o.mean.w,2)}</td><td>${classify(o)}</td><td><button data-load="${i}">复现</button><button data-csv="${i}">曲线 CSV</button><button data-delete="${i}">删除</button></td></tr>`).reverse().join('')+'</tbody></table>';
}
$('#rows').onclick=e=>{
  const d=e.target.dataset;
  if('return'in d)switchTab('lab');
  if('load'in d){s={...log[d.load].s};switchTab('lab');calculate();toggle(!prefs.matches);toast('已载入第 '+(+d.load+1)+' 次实验')}
  if('csv'in d)exportTrace(simulate(log[d.csv].s));
  if('delete'in d&&confirm('删除这条实验记录？')){log.splice(+d.delete,1);persist();rows()}
};
$('#save').onclick=()=>{log.push({s:{...s},mean:m.mean,theory:m.theory});persist();rows();toast((stored?'已记录':'仅保存在本页')+'第 '+log.length+' 次实验，末段平均速比 '+fmt(m.mean.ratio,3,true))};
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
rows();theme(document.body.dataset.theme);calculate();toggle(playing);setView(0);
mark('[data-mode]','mode',s.mode);mark('[data-channel]','channel',channel);mark('[data-tab]','tab',tab);
