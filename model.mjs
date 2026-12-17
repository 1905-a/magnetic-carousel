// SI units internally. The recorded series is sampled at 1 kHz.
// Page units: a, gap in mm; load, force in mN; torque in μN·m; b in mN·s/m; d in 10⁻⁶ kg/m; ell in nN·m·s.
// v0 in m/s, w0 in rad/s, phi0 and delta0 in degrees, T in s.
export const defaults={rpm:120,N:16,a:3,gap:4,mu:0.05,muk:0.025,load:160,torque:24,force:6,b:1.5,d:17,ell:9,
  mode:"reverse",v0:0,spin:"roll",w0:0,phi0:0,delta0:0,T:6};
export const duration=defaults.T, hz=1000, dt=0.00005, R=.083;
export const spinNames={roll:'纯滚动',none:'无自转',set:'指定'};
// V1 stored only the static coefficient and always used half of it for sliding.
export function recordSettings(raw){
  const s={...defaults,...raw};
  if(!Object.hasOwn(raw,'muk'))s.muk=s.mu/2;
  return s;
}
// Initial state of one run. Presets start near the corresponding ideal branch, custom uses the page values.
function initialState(s,x){
  const {a,c,vn,reqT,T0,pin,Fp,fk}=x,angle=(p,q)=>q>0?Math.asin(Math.min(1,p/q)):0;
  if(s.mode==='reverse'){const v=.95*vn;return {v,w:-v/a,phi:0,delta:angle(reqT,T0)}}
  if(s.mode==='forward')return {v:.95*c,w:0,phi:.5*angle(pin,Fp),delta:angle(a*fk,T0)};
  if(s.mode==='custom'){
    const v=s.v0,w=s.spin==='roll'?-v/a:s.spin==='none'?0:s.w0;
    return {v,w,phi:s.phi0*Math.PI/180,delta:s.delta0*Math.PI/180};
  }
  return {v:0,w:0,phi:0,delta:0};
}
function prepare(s) {
  s={...defaults,...s};
  const a=s.a/1000,k=s.N/(2*R),q=a*k,Omega=s.rpm*Math.PI/30,c=R*Omega,
    vol=(s.a/3)**3,M=4*Math.PI*7800*a**3/3,I=.4*M*a*a,ell=s.ell*1e-9,b=s.b*1e-3,d=s.d*1e-6;
  // At fixed geometry, referenced to a 4 mm gap and a 3 mm radius ball.
  const field=Math.exp(-k*(s.gap+s.a-7)/1000);
  const Fp=s.force*.001*vol*field**2,T0=s.torque*1e-6*vol*field;
  const P=Math.max(0,M*9.81+(s.load/1000-M*9.81/vol)*vol*field**2);
  const fs=P*s.mu,fk=P*Math.min(s.muk,s.mu),inv=1/M+a*a/I,drag=v=>(b+d*Math.abs(v))*v;
  const theory=-q/(1-q),vn=theory*c,wn=-vn/a;
  const reqT=(ell*wn-a*drag(vn))/(1-q),reqF=Math.hypot((ell*wn-reqT)/a,.4*M*vn*vn/R);
  const pin=drag(c)+(1-q)*fk;
  const init=initialState(s,{a,c,vn,reqT,T0,pin,Fp,fk});
  const start={v:init.v,w:init.w,phi:init.phi*180/Math.PI,delta:init.delta*180/Math.PI};
  return {s,a,k,q,Omega,c,M,I,ell,drag,inv,field,Fp,T0,P,fs,fk,theory,pin,reqT,reqF,init,start};
}
export function startOfRun(s){return prepare(s).start}
export function simulate(settings) {
  const {s,a,k,q,Omega,c,M,I,ell,drag,inv,field,Fp,T0,P,fs,fk,theory,pin,reqT,reqF,init,start}=prepare(settings);
  let {v,w,phi,delta}=init;
  const T=s.T,samples=Math.round(T*hz), sub=Math.round(1/hz/dt), stepCount=samples*sub;
  const names=['ratio','v','w','slip','phi','delta','theta','beta','disc'];
  const data=Object.fromEntries(names.map(t=>[t,new Float64Array(samples+1)]));
  let ratio=0,spin=0,slipAbs=0,co=0,si=0,n=0;
  for(let j=0;j<=stepCount;j++) {
    const slip=v+a*w;
    if(j*4>=stepCount*3){ratio+=v/c;spin+=w;slipAbs+=Math.abs(slip);co+=Math.cos(delta);si+=Math.sin(delta);n++}
    if(j%sub===0){
      const i=j/sub;
      data.ratio[i]=v/c;data.v[i]=v;data.w[i]=w;data.slip[i]=slip;data.phi[i]=phi;
      data.delta[i]=delta;data.disc[i]=Omega*i/hz;data.theta[i]=data.disc[i]-2*phi/s.N;data.beta[i]=phi-delta;
    }
    if(j===stepCount)break;
    const Tq=T0*Math.sin(delta),F=Fp*Math.sin(2*phi)+k*Tq;
    const vf=v+dt*(F-drag(v))/M, wf=w+dt*(Tq-ell*w)/I, sf=vf+a*wf;
    let J=-sf/inv;
    const cap=(Math.abs(slip)<1e-11||slip*sf<0)?fs:fk;
    if(Math.abs(J)>dt*cap)J=-dt*fk*Math.sign(sf);
    v=vf+J/M;w=wf+a*J/I;phi+=dt*k*(c-v);delta+=dt*(k*(c-v)-w);
  }
  const mean={ratio:ratio/n,w:spin/n,slip:slipAbs/n,coh:Math.hypot(co,si)/n};
  const limits={forwardPin:pin<=Fp,forwardT:a*fk<=T0,reverseT:reqT<=T0,reverseF:reqF<=fs,reqT,reqF,pin};
  return {s,a,k,q,Omega,c,M,field,Fp,T0,P,fs,fk,theory,data,mean,limits,start,T,samples};
}
export function direction(r) {return Math.abs(r)<.01?'近静止':r>0?'同向':'反向'}
export function classify(m) {
  const t=m.mean;
  if(Math.abs(t.ratio)<.01)return '近静止';
  if(t.coh>.97 && Math.abs(t.ratio-1)<.015)return '同向同步';
  if(t.coh>.97 && Math.abs(t.ratio-m.theory)<.015 && t.slip<.001)return '反向滚动';
  return direction(t.ratio)+'运动';
}
