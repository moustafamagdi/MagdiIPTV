const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('app/src/main/assets/www/app.js','utf8');
function setup(){let timer,attempts=0,failures=0;const op={generation:1,epoch:1,request:1,reloaded:false,wasPlaying:false,target:511};const c={pendingSeek:op,activeMedia:{url:'synthetic',ext:'mp4'},playGeneration:1,seekTimer:null,playIntent:false,playbackFault:false,Controller:{matches:()=>true},setTimeout:(fn,ms)=>{timer={fn,ms};return 1},clearTimeout:()=>{},destroyEngine:()=>{c.activeMedia=null;c.pendingSeek=null},setPlaybackPhase:()=>{},message:()=>{},t:x=>x,emit:()=>{},playbackDiagnostic:()=>{},attach:(url,ext,live,generation,target)=>{attempts++;c.activeMedia={url,ext,generation};assert.equal(target,511);},failSeek:()=>{failures++;c.pendingSeek=null;}};vm.createContext(c);vm.runInContext(source.slice(source.indexOf('function seekValid'),source.indexOf('function failSeek'))+source.slice(source.indexOf('const SEEK_ATTEMPT_MS'),source.indexOf('function trackSeek')),c);return {c,op,timer:()=>timer,attempts:()=>attempts,failures:()=>failures};}
test('slow range response gets 45s, one retry, then stops',()=>{const s=setup();s.c.armSeek(s.op);assert.equal(s.timer().ms,45000);s.timer().fn();assert.equal(s.attempts(),1);assert.equal(s.c.playIntent,false);s.timer().fn();assert.equal(s.failures(),1);assert.equal(s.attempts(),1);});
test('network failure can retry before deadline and stale timer cannot restart selection',()=>{const s=setup();s.c.retrySeek(s.op);assert.equal(s.attempts(),1);s.c.playGeneration++;s.timer().fn();assert.equal(s.attempts(),1);assert.equal(s.failures(),0);});
test('disconnected controller cannot retry',()=>{const s=setup();s.c.Controller.matches=()=>false;s.c.retrySeek(s.op);assert.equal(s.attempts(),0);});
test('repeated metadata assigns a saved seek only once per attachment; retry remains bounded',()=>{
 const s=setup();let assignments=0;s.c.v={set currentTime(value){assignments++;assert.equal(value,511);}};
 for(let i=0;i<20;i++)s.c.applySeek(s.op);
 assert.equal(assignments,1);s.c.retrySeek(s.op);
 for(let i=0;i<20;i++)s.c.applySeek(s.op);
 assert.equal(assignments,2);assert.equal(s.op.reloaded,true);
 s.timer().fn();assert.equal(s.failures(),1);assert.equal(s.attempts(),1);
});
test('obsolete metadata cannot seek after restart or selection change',()=>{
 const s=setup();s.c.v={set currentTime(value){throw Error('stale seek');}};
 s.c.pendingSeek=null;s.c.applySeek(s.op);assert.equal(s.attempts(),0);
});
const seekContext=vm.createContext({carHostVisible:true});
vm.runInContext(source.slice(source.indexOf('function seekHasProgress'),source.indexOf('function finishSeek')),seekContext);
function sample(time,frames,options={}){return {currentTime:time,seeking:false,paused:false,ended:false,readyState:4,videoWidth:640,getVideoPlaybackQuality:()=>({totalVideoFrames:frames,droppedVideoFrames:0}),...options};}
test('playing seek requires target, real clock progress and new frames, not just a seeked event',()=>{
 const op={target:20,wasPlaying:true};
 assert.equal(seekContext.seekHasProgress(op,sample(5,100)),false);
 assert.equal(seekContext.seekHasProgress(op,sample(20,101)),false);
 assert.equal(seekContext.seekHasProgress(op,sample(20.2,101)),false);
 assert.equal(seekContext.seekHasProgress(op,sample(20.3,103)),true);
});
test('paused seek completes with a prepared frame without unpausing',()=>{
 const op={target:20,wasPlaying:false};
 assert.equal(seekContext.seekHasProgress(op,sample(20,9,{paused:true,readyState:1})),false);
 assert.equal(seekContext.seekHasProgress(op,sample(20,10,{paused:true,readyState:2})),true);
});
test('a backward counter reset cannot confirm progress; missing frame API can use the clock',()=>{
 const op={target:20,wasPlaying:true};
 assert.equal(seekContext.seekHasProgress(op,sample(20,30)),false);
 assert.equal(seekContext.seekHasProgress(op,sample(20.1,5)),false);
 assert.equal(seekContext.seekHasProgress(op,sample(20.2,6)),true);
 const clockOnly={target:20,wasPlaying:true};
 assert.equal(seekContext.seekHasProgress(clockOnly,sample(20,0,{getVideoPlaybackQuality:undefined})),false);
 assert.equal(seekContext.seekHasProgress(clockOnly,sample(20.2,0,{getVideoPlaybackQuality:undefined})),true);
});
test('seek failure snapshots diagnostic data before teardown',()=>{
 const order=[];const ctx={pendingSeek:{origin:'saved'},playGeneration:1,playbackDiagnostic:(...a)=>order.push(a.slice(0,2)),emit:(...a)=>order.push(a),destroyEngine:()=>order.push('destroy'),setPlaybackPhase:()=>{},message:()=>{},t:x=>x};
 vm.runInNewContext(source.slice(source.indexOf('function failSeek'),source.indexOf('// A range request')),ctx);ctx.failSeek('media-error');
 assert.deepEqual(order,[['seek-failed','media-error'],['seek-failed',1],'destroy']);
});

test('hidden car seek confirms advancing audio clock without rendered frames',()=>{
 const ctx=vm.createContext({carHostVisible:false});
 vm.runInContext(source.slice(source.indexOf('function seekHasProgress'),source.indexOf('function finishSeek')),ctx);
 const op={target:20,wasPlaying:true};
 assert.equal(ctx.seekHasProgress(op,sample(20,100)),false);
 assert.equal(ctx.seekHasProgress(op,sample(20,100)),false);
 assert.equal(ctx.seekHasProgress(op,sample(20.2,100)),true);
});
test('AVI buffered clock ticks can complete a seek without relaxing HTML media checks',()=>{
 const op={target:20,wasPlaying:true};
 assert.equal(seekContext.seekHasProgress(op,sample(20,100,{__aviPlayback:true})),false);
 assert.equal(seekContext.seekHasProgress(op,sample(22.5,110,{__aviPlayback:true})),true);
 assert.equal(seekContext.seekHasProgress({target:20,wasPlaying:true},sample(22.5,110)),false);
 assert.equal(seekContext.seekHasProgress({target:20,wasPlaying:true},sample(27,120,{__aviPlayback:true})),false);
});
