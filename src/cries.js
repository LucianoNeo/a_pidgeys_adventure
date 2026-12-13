// Original animal calls, indexed in the same order as the six encounter slots.
// Each phrase is [delay, length, start Hz, end Hz, amplitude, rasp].
const calls=[
 [[0,.14,990,1760,.17,.1],[.17,.19,1520,890,.14,.06]], // Caterpie
 [[0,.21,420,220,.21,.54],[.24,.27,305,198,.15,.43]], // Metapod
 [[0,.4,192,236,.104,.68],[.36,.46,236,192,.104,.68]], // Beedrill
 [[0,.085,820,480,.19,.42],[.105,.08,910,530,.18,.48],[.21,.13,1090,610,.17,.42]], // Weedle
 [[0,.09,1340,520,.16,.63],[.12,.37,660,395,.16,.58]], // Kakuna
 [[0,.22,1280,1890,.11,.03],[.18,.28,1690,2180,.09,.02],[.43,.33,1920,1140,.095,.04]] // Butterfree
]
export function proximity(distance){
 const u=Math.min(1,Math.max(0,(9-distance)/8))
 return u*u*(3-2*u)
}
export function callSamples(i,rate){
 const period=[1.62,2.18,1.5,1.36,1.93,2.06][i]
 const data=new Float32Array(Math.round(rate*period)),tau=2*Math.PI
 for(const [delay,len,a,b,amp,rasp] of calls[i]){
  let phase=0
  for(let n=0;n<len*rate;n++){
   const t=n/rate,u=t/len
   phase+=tau*(a+(b-a)*u+5*Math.sin(t*51))/rate
   const env=Math.sin(Math.PI*u)**.72
   data[Math.round(delay*rate)+n]+=amp*env*(Math.sin(phase)+rasp*Math.sin(2.01*phase)+rasp*.48*Math.sin(3*phase))
  }
 }
 if(i===2||i===5){
  // Sustained wing flutter between the calls, with a slower beat for Butterfree.
  for(let n=0;n<data.length;n++){
   const t=n/rate
   const phase=tau*(i===2?166:360)*t+.74*Math.sin(tau*6*t)
   const beat=.68+.32*Math.cos(tau*(i===2?22:8)*t)
   data[n]+=(i===2?.062:.024)*beat*(Math.sin(phase)+.68*Math.sin(2*phase)+.38*Math.sin(4*phase))*Math.min(1,n/300,(data.length-1-n)/300)
  }
 }
 return data
}
