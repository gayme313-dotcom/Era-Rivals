const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

class MockStorage {
 constructor(){this.data=new Map()}
 getItem(k){return this.data.has(k)?this.data.get(k):null}
 setItem(k,v){this.data.set(k,String(v))}
 removeItem(k){this.data.delete(k)}
}
const storage=new MockStorage();
const document={readyState:'loading',addEventListener(){},getElementById(){return null}};
const window={addEventListener(){},removeEventListener(){}};
const context={Storage:MockStorage,localStorage:storage,document,window,location:{search:'?sport=nfl'},URLSearchParams,console,Math,Date,JSON,Number,String,Object,Array,Map,Set,confirm:()=>true,setTimeout:()=>0,clearTimeout(){}};
vm.createContext(context);
vm.runInContext(fs.readFileSync('career-system.js','utf8'),context);
const api=window.ERCareerRatings;
assert(api,'career rating API is exposed for deterministic regression tests');
const attrs={'Throw Power':80,'Short Accuracy':80,'Deep Accuracy':80,'Throw on Run':80,'Catching':80,'Route Running':80,'Speed':80,'Acceleration':80,'Carrying':80,'Tackling':80,'Awareness':80,'Stamina':80};
function player(position,extra={}){return {sport:'nfl',position,attrs:{...attrs,...extra}}}
function test(name,fn){fn();console.log('PASS',name)}
test('NFL position maps have complete 100-point weights',()=>{
 for(const [position,weights] of Object.entries(api.weights)){
  assert.equal(Object.values(weights).reduce((a,b)=>a+b,0),100,position+' weights total 100');
 }
});
test('same build gets position-specific overall ratings',()=>{
 const qb=api.rating(player('QB',{Catching:100}));
 const wr=api.rating(player('WR',{Catching:100}));
 assert.equal(qb,80,'QB ignores receiver-only catching in the QB formula');
 assert.equal(wr,85,'WR weights catching at 25 percent');
});
test('QB passing accuracy has more influence than speed',()=>{
 const base=api.rating(player('QB'));
 const accuracy=api.rating(player('QB',{'Short Accuracy':90}));
 const speed=api.rating(player('QB',{Speed:90}));
 assert.equal(accuracy-base,2);
 assert.equal(speed-base,1);
});
test('RB ball security and carrying influence the rating',()=>{
 const base=api.rating(player('RB'));
 assert.equal(api.rating(player('RB',{Carrying:90}))-base,3);
});
test('ratings clamp attribute values to the 0–99 scale',()=>{
 assert.equal(api.rating(player('QB',{'Short Accuracy':150})),84);
 assert.equal(api.rating(player('QB',{'Short Accuracy':-20})),64);
});
test('missing weighted attributes renormalize available weights safely',()=>{
 assert.equal(api.rating({sport:'nfl',position:'WR',attrs:{Catching:91}}),91);
 assert.equal(api.rating({sport:'nfl',position:'QB',attrs:{}}),70);
});
test('non-football career ratings preserve the existing average formula',()=>{
 assert.equal(api.rating({sport:'nba',position:'PG',attrs:{A:60,B:80}}),70);
});
test('unknown positions safely fall back to the average',()=>{
 assert.equal(api.rating({sport:'nfl',position:'P',attrs:{A:60,B:80}}),70);
});

test('career mode delegates to the shared player-builder overall when available',()=>{
 window.ERPro={getOverall:()=>88};
 assert.equal(api.rating(player('QB')),88);
 window.ERPro=null;
});

console.log('ALL POSITION RATING CHECKS PASSED');
