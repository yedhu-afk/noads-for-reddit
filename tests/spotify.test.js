'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict'), test = require('node:test');
const read = name => fs.readFileSync(path.join(__dirname, '..', name),'utf8');
const index = JSON.parse(read('docs/repo.json'));
const entry = index.packages.find(p=>p.id==='noads-for-spotify');
const payload = read('docs/'+entry.file), pkg = JSON.parse(payload);
test('Source, settings, bundle ID and published checksum agree',()=>{
  assert.equal(entry.app,'com.spotify.client');
  assert.equal(new Set(index.packages.map(p=>p.id)).size,index.packages.length);
  assert.equal(require('node:crypto').createHash('sha256').update(payload).digest('hex'),entry.sha256);
  assert.deepEqual(pkg,{...JSON.parse(read('source/tweaks/NoAdsForSpotify/package.json')),script:read('source/tweaks/NoAdsForSpotify/tweak.js')});
});
function device() {
  const prefs = Object.fromEntries(pkg.prefs.filter(p=>p.key).map(p=>[p.key,p.default]));
  const d = {now:0,info:null,state:0,muted:false,changes:[],logs:[],tick:null};
  const classes = {
    UIApplication:{sharedApplication:()=>({applicationState:()=>d.state})},
    MPNowPlayingInfoCenter:{defaultCenter:()=>({nowPlayingInfo:()=>d.info})},
    AVAudioSession:{sharedInstance:()=>({
      isOutputMuted:()=>d.muted,call:(sel,val,err)=>{
        assert.equal(sel,'setOutputMuted:error:');assert.equal(err,null);
        d.changes.push(val);d.muted=val;return true;
      }})}
  };
  vm.runInNewContext(pkg.script,{
    pref:k=>prefs[k],log:m=>d.logs.push(m),cls:k=>classes[k],
    Date:{now:()=>d.now}, onSwitch:f=>d.toggle=f, onPrefs:f=>d.configure=f,
    hook:(name,selector,f)=>{assert.equal(name,'NSURLSessionTask');assert.equal(selector,'resume');d.handler=f;return true;},
    every:(s,f)=>{assert(s>0);assert.equal(d.tick,null);d.tick=f;return ()=>{d.tick=null;};}
  });
  d.set = p=>{Object.assign(prefs,p);d.configure();};
  d.request = (host,fail=false)=>{
    const actions=[];
    d.handler({currentRequest:()=>({URL:()=>({host:()=>host})}),cancel:()=>{if(fail)throw Error();actions.push('cancel');}},()=>actions.push('resume'));
    return actions.join(',');
  };
  return d;
}
test('Only exact ad hostnames are cancelled',()=>{
  const d=device();assert.equal(d.tick,null);
  for(const h of ['audio-ads.spotify.com','Ads-Fa.Spotify.Com.','pubads.g.doubleclick.net']) assert.equal(d.request(h),'cancel');
  for(const h of ['audio-ads.spotify.com.example.com','ap.spotify.com','spclient.wg.spotify.com','audio-fa.scdn.co','accounts.spotify.com','api.spotify.com',null])assert.equal(d.request(h),'resume');
  assert.equal(d.request('ads.spotify.com',true),'resume');
  assert.deepEqual(d.logs,[]);
});
test('Retry threshold pauses filter and switch restores it',()=>{
  const d=device(),h='ads.spotify.com';
  for(let i=0;i<6;i++)assert.equal(d.request(h),'cancel');
  assert.equal(d.request(h),'resume');d.set({block:false});assert.equal(d.request(h),'resume');
  d.set({block:true});assert.equal(d.request(h),'cancel');
  d.toggle(false);assert.equal(d.request(h),'resume');
});
test('Metadata ad markers mute locally, songs and unknown items restore',()=>{
  const d=device();d.set({mute:true});
  for(const info of [{title:'Advertisement'}, {artist:'Advertisement • 1 of 3'}, {externalContentIdentifier:'spotify:ad:abc'}]){
    d.info=info;d.tick();assert(d.muted);
    d.info={title:'Song'};d.tick();assert(!d.muted);
  }
  d.info={title:'Advertisement',identifier:'spotify:track:abc'};d.tick();assert(!d.muted);
  d.info={artist:'Advertisement',playbackDuration:200};d.tick();assert(!d.muted);
  d.set({label:'Publicité'});d.info={artist:'Publicité'};d.tick();assert(d.muted);
  d.info=null;d.tick();assert(!d.muted);
});
test('Leaving foreground, disabling, and time limit release an owned mute',()=>{
  const d=device();d.info={artist:'Advertisement'};d.set({mute:true});assert(d.muted);
  d.state=2;d.tick();assert(!d.muted);d.state=0;d.tick();assert(d.muted);
  d.now=66000;d.tick();d.tick();assert(!d.muted);
  d.info=null;d.tick();d.info={title:'Advertisement'};d.tick();assert(d.muted);
  d.toggle(false);assert(!d.muted);assert.equal(d.tick,null);
  d.toggle(true);assert(d.muted);d.set({mute:false});assert(!d.muted);
});
test('Does not unmute a pre-muted session or fight an external unmute',()=>{
  const d=device();d.muted=true;d.info={title:'Advertisement'};d.set({mute:true});
  d.info=null;d.tick();assert.deepEqual(d.changes,[]);
  d.muted=false;d.info={artist:'Advertisement'};d.tick();d.muted=false;d.tick();d.tick();
  assert.deepEqual(d.changes,[true]);
});
test('Status logs do not contain track data or hostnames',()=>{
  const d=device();d.info={artist:'Advertisement',title:'SECRET'};d.set({mute:true,debug:true});
  d.request('ads.spotify.com');d.request('SECRET');
  assert(d.logs.length);assert(!/SECRET|spotify\.com/.test(d.logs.join(' ')));
});
