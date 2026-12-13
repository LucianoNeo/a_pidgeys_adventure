import assert from 'node:assert/strict'
import {callSamples,proximity} from '../src/cries.js'
const fingerprints=new Set()
for(const [i,name] of ['Caterpie','Metapod','Beedrill','Weedle','Kakuna','Butterfree'].entries()){
 const audio=callSamples(i,24000)
 const rms=Math.sqrt(audio.reduce((sum,x)=>sum+x*x,0)/audio.length)
 assert.ok(rms>.015&&audio.every(x=>Math.abs(x)<1))
 fingerprints.add(audio.slice(0,1000).join())
 const levels=[1,3,5,7,9].map(d=>proximity(d)*rms)
 assert.equal(levels.at(-1),0)
 assert.ok(levels.slice(1).every((level,j)=>levels[j]>level))
 console.log(name,levels.map(x=>x.toFixed(3)).join(' '))
}
assert.equal(fingerprints.size,6)
