const fs=require('fs'),assert=require('assert'),src=fs.readFileSync(__dirname+'/../source/tweaks/FreezeLastSeenForWhatsApp/tweak.js','utf8');
function run(prefs,has=true){const made=[],logs=[];let changed;
 const api={log:t=>logs.push(t),cls:()=>has?{instancesRespondToSelector_:()=>true}:null,pref:k=>prefs[k],onPrefs:f=>changed=f,always:(c,s,v)=>{const m={c,s,v,on:true};made.push(m);return o=>{m.on=o}}};
 new Function(...Object.keys(api),src)(...Object.values(api));return{made,logs,prefs,changed};}
let r=run({freeze:false,typing:false});assert.strictEqual(r.made.length,0);
r.prefs.freeze=true;r.changed();assert.strictEqual(r.made.length,1);assert(r.made[0].on&&r.made[0].v===0&&r.made[0].s.startsWith('reallySendPresence'));
r.prefs.freeze=false;r.changed();assert.strictEqual(r.made[0].on,false);r.prefs.freeze=true;r.changed();assert(r.made[0].on&&r.made.length===1);
r.prefs.typing=true;r.changed();assert(r.made[1].s.startsWith('reportChatState'));
r=run({freeze:true,typing:true},false);assert.strictEqual(r.made.length,0);assert(r.logs.join().includes('NOT in this'));console.log('PASS');
