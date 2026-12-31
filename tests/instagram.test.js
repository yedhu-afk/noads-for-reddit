const fs=require('fs'),assert=require('assert');
function run(hide,methods,probe=true){
  const logs=[],filters=[],hooks={}; let tick,done=false;
  const obj=(c,a={})=>({__h:1,class:()=>c,description:()=>`<${c}: 0x1; SECRET TEXT>`,respondsToSelector_:s=>s in a,...a});
  const items=[obj('IGMedia',{isSponsored:()=>false}),obj('IGMedia',{isSponsored:()=>true}),obj('IGAdItem'),obj('IGStoryDataController'),'plain'];
  const src=obj('IGMainFeedListAdapterDataSource'), ad=obj('IGListAdapter',{dataSource:()=>src,objects:()=>items});
  const api={log:t=>logs.push(t),pref:k=>k==='probe'?probe:hide,cls:()=>({instancesRespondToSelector_:s=>methods.includes(s),_shortMethodDescription:()=>" - (id) x:(id)arg1 objects:(id)arg2; (0x1)"}),
    filter:(c,s,n,f)=>{const x={c,s,n,f,on:null};filters.push(x);return v=>x.on=v},hook:(c,s,f)=>{hooks[c]=f;return true},
    views:()=>[{dataSource:()=>{throw RangeError('stack')}},{dataSource:()=>null},{dataSource:()=>ad}],
    every:(s,f)=>{tick=()=>done||f();return()=>{done=true}},after:(s,f)=>f(),onPrefs:()=>{}};
  new Function(...Object.keys(api),fs.readFileSync(__dirname+'/../source/tweaks/NoAdsForInstagram/tweak.js','utf8'))(...Object.values(api));
  for(let i=0;i<20;i++) tick(); assert(!logs.join().includes('SECRET')); assert.strictEqual(logs.includes('checks finished'),probe);
  return {logs,filters,hooks,items};
}
let r=run(true,['_generateTransitionDataWithObjects:dataSource:']); assert.strictEqual(r.filters.length,1); assert.strictEqual(r.filters[0].on,true); assert.deepStrictEqual(r.hooks,{}); console.log(r.logs.join('\n')); if(process.argv[2]) fs.writeFileSync(process.argv[2],r.filters[0].f);
assert.strictEqual(run(false,['_updateObjects:dataSource:']).filters[0].on,false);
r=run(true,[]); let h=r.hooks.IGMainFeedListAdapterDataSource; assert.deepStrictEqual(h(null,()=>r.items).map(x=>r.items.indexOf(x)),[0,3,4]);
r=run(false,[]); assert.strictEqual(r.hooks.IGMainFeedListAdapterDataSource(null,()=>r.items),undefined);
run(true,['_generateTransitionDataWithObjects:dataSource:'],false);
console.log('PASS');
