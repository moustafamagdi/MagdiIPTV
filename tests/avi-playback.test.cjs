const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
class Video extends EventTarget {
 constructor(){super();this.values={currentTime:0,duration:0,paused:true,ended:false,readyState:0,error:null,seeking:false,seekable:{length:0},muted:false,videoWidth:0,videoHeight:0};this.attrs={};this.classList={contains:()=>false};}
 play(){this.values.paused=false;return Promise.resolve();} pause(){this.values.paused=true;} load(){} removeAttribute(n){delete this.attrs[n];}getAttribute(n){return this.attrs[n]||null;}getVideoPlaybackQuality(){return {totalVideoFrames:7,droppedVideoFrames:0};}
}
for(const k of Object.keys(new Video().values))Object.defineProperty(Video.prototype,k,{configurable:true,get(){return this.values[k];},set(v){this.values[k]=v;}});
const v=new Video(),calls=[],events=[];for(const n of ['playing','pause','loadedmetadata','seeked'])v.addEventListener(n,()=>events.push(n));
const context={Event,console,Number,JSON,setInterval:()=>1,clearInterval:()=>{},innerWidth:800,Android:{avi:s=>calls.push(JSON.parse(s))},document:{querySelector:s=>s==='video'?v:null,getElementById:()=>({getBoundingClientRect:()=>({x:0,y:0,width:800,height:400})}),documentElement:{lang:'en'}},Controller:{matches:(e,r)=>e===3&&r===7}};context.window=context;
vm.runInNewContext(fs.readFileSync('app/src/main/assets/www/avi_playback.js','utf8'),context);
const adapter=context.AviPlayback;
assert.equal(v.getVideoPlaybackQuality().totalVideoFrames,7);
v.muted=true;let engine=adapter.start('https://app.magdi.local/media/opaque',{epoch:3,request:7});let first=calls.find(c=>c.action==='start');assert.equal(first.muted,true);assert.equal(first.request,7);
v.play();assert.equal(calls.at(-1).action,'play');
adapter.receive(first.token,{time:10,duration:100,paused:false,wanted:true,ready:4,frames:50,width:1920,height:1080,seekable:true},'timeupdate');assert.equal(v.currentTime,10);assert.equal(v.videoWidth,1920);assert(events.includes('playing'));assert.equal(v.seekable.end(0),100);
v.currentTime=50;assert.equal(calls.at(-1).action,'seek');assert.equal(v.seeking,true);
adapter.receive(first.token,{time:50,duration:100,paused:false,ready:4,frames:60,seekable:true},'seeked');assert.equal(v.seeking,false);
v.pause();assert.equal(calls.at(-1).action,'pause');assert.equal(v.paused,true);
engine.destroy();assert.equal(adapter.active(),false);assert.equal(v.getVideoPlaybackQuality().totalVideoFrames,7);assert.equal(calls.at(-1).action,'stop');
adapter.start('https://app.magdi.local/media/new',{epoch:3,request:7});adapter.receive(first.token,{time:99},'playing');assert.equal(v.currentTime,0,'stale native event must not overwrite new selection');
adapter.stop();v.play();assert.equal(v.values.paused,false,'ordinary HTML playback still works');
console.log('PASS AVI adapter: metadata, native controls, muted resume, stale callback isolation, HTML playback restoration');

// Exercise the real resume-cover functions across native/native and native/HTML handoff.
context.v=v;context.resumeCover=null;
v.classList={contains:()=>false,add(){},remove(){}};
const app=fs.readFileSync('app/src/main/assets/www/app.js','utf8');
vm.runInNewContext(app.slice(app.indexOf('function coverResume()'),app.indexOf('let pendingSeek=')),context);
for(let selection=0;selection<3;selection++){
 v.muted=false;context.coverResume();
 adapter.start('https://app.magdi.local/media/fixture',{epoch:3,request:7});
 assert.equal(calls.filter(c=>c.action==='start').at(-1).muted,true,'resume starts silently');
 context.uncoverResume();assert.equal(v.muted,false,'resume restores audio');
 adapter.stop();assert.equal(v.muted,false,'stopping native playback must not resurrect temporary resume mute');
 adapter.start('https://app.magdi.local/media/next',{epoch:3,request:7});
 assert.equal(calls.filter(c=>c.action==='start').at(-1).muted,false,'next movie/episode starts with audio');
 adapter.stop();
}
v.muted=true;context.coverResume();adapter.start('fixture',{epoch:3,request:7});context.uncoverResume();adapter.stop();
assert.equal(v.muted,true,'explicit user mute survives resume and handoff');
v.muted=false;context.coverResume();adapter.start('fixture',{epoch:3,request:7});adapter.stop();context.uncoverResume();
assert.equal(v.muted,false,'aborting a pending resume restores original mute');
console.log('PASS resume audio handoff: repeated selections, HTML restoration, explicit mute and cancelled resume');
