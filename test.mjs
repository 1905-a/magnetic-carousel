import {strict as assert} from 'node:assert';
import {defaults,simulate,R,hz} from './model.mjs';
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
console.log('Reference runs and 48 boundary cases passed.');
