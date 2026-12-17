import {strict as assert} from 'node:assert';
import {defaults,simulate,R,hz,recordSettings,startOfRun} from './model.mjs';
const close=(x,y,tol)=>assert(Math.abs(x-y)<tol,x+' vs '+y);
const ref=simulate(defaults);
close(ref.mean.ratio,-.40682323,1e-7);
close(ref.mean.w,141.44006302,1e-5);
close(simulate({...defaults,mode:'forward'}).mean.ratio,.99998745,1e-7);
close(simulate({...defaults,torque:0}).mean.ratio,.00025704,1e-6);
for(const mode of ['reverse','forward','rest']){
 for(const a of [2,5])for(const N of [6,24])for(const rpm of [30,360])for(const gap of [2,14]){
  const run=simulate({...defaults,mode,a,N,rpm,gap});
  const {theta,disc,v,slip,w,phi,ratio}=run.data;
  assert.equal(v.length,6*hz+1);
  for(let i=1;i<v.length;i+=9){
   close(theta[i]+2*phi[i]/N,disc[i],1e-9);
   close(v[i],(theta[i]-theta[i-1])*hz*R,.13);
   close(v[i]+a/1000*w[i],slip[i],1e-9);
   close(v[i]/run.c,ratio[i],1e-9);
  }
 }
}
// A custom start copied from a preset reproduces the preset.
const rev=simulate(defaults),c={...defaults,mode:'custom',spin:'roll',v0:rev.start.v,phi0:rev.start.phi,delta0:rev.start.delta};
close(simulate(c).mean.ratio,rev.mean.ratio,1e-9);
const fwd=simulate({...defaults,mode:'forward'});
close(simulate({...defaults,mode:'custom',spin:'none',v0:fwd.start.v,phi0:fwd.start.phi,delta0:fwd.start.delta}).mean.ratio,fwd.mean.ratio,1e-9);
assert.equal(simulate({...defaults,T:20}).data.v.length,20*hz+1);
for(const spin of ['roll','none','set'])for(const v0 of [-3,0,3])for(const mu of [0,.3]){
  const run=simulate({...defaults,mode:'custom',spin,v0,w0:-1500,mu,muk:mu/2,phi0:90,delta0:-180});
  assert(Number.isFinite(run.mean.ratio)&&Number.isFinite(run.mean.w),'finite '+spin+v0+mu);
  if(spin==='roll')close(run.data.slip[0],0,1e-12);
}
const legacy={rpm:120,N:16,a:3,gap:4,mu:.1,torque:24,force:6,mode:'forward'};
const old=recordSettings(legacy);
close(old.muk,.05,1e-12);
close(recordSettings({...old,muk:.01}).muk,.01,1e-12);
assert.deepEqual(startOfRun(old),simulate(old).start);
for(const T of [4,6,10,15,20]){
  const run=simulate({...defaults,T,mode:'custom',v0:-8,spin:'roll',a:2,phi0:180,delta0:180,torque:0});
  assert.equal(run.samples,T*hz);
  assert.equal(run.start.w,4000);
  assert.equal(run.start.phi,180);
  assert.equal(run.start.delta,180);
  assert.equal(run.T0,0);
  assert.ok(Number.isFinite(run.mean.ratio));
}
console.log('Reference, 48 boundary cases, custom starts, V1 friction and all durations passed.');
