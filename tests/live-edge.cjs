const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const LiveEdge=require('../app/src/main/assets/www/live_edge.js');
const ranges=(start,end)=>({length:1,start:()=>start,end:()=>end});
const video=()=>({readyState:4,currentTime:20,paused:true,ended:false,buffered:ranges(10,100),seekable:ranges(10,100)});
const live={type:'live'},media={ext:'ts',epoch:1,request:2,generation:3};
test('paused HLS jumps to safe sync point; old unbuffered window reconnects',()=>{
 assert.equal(LiveEdge.status(video(),live,media,'hls',{liveSyncPosition:96},false).target,96);
 assert.equal(LiveEdge.status(video(),live,media,'hls',{liveSyncPosition:130},false).target,null);
 assert.equal(LiveEdge.status(video(),live,media,'hls',{},false).target,null);
});
test('TS reconnects rather than presenting old paused data as latest',()=>assert.equal(LiveEdge.status(video(),live,media,'ts',{},false).target,null));
test('native seekable live window keeps three seconds margin',()=>assert.equal(LiveEdge.status(video(),live,media,'native',{},false).target,97));
test('live badge requires playing near available edge',()=>{
 for(const [patch,want] of [[{paused:true,currentTime:98},false],[{paused:false,currentTime:98},true],[{paused:false,currentTime:20},false],[{paused:false,currentTime:98,readyState:2},false]])assert.equal(LiveEdge.status({...video(),...patch},live,media,'ts',{},false).atLive,want);
});
test('movies, episodes, offline items and failed/missing players cannot go live',()=>{
 for(const item of [{type:'vod'},{type:'episode'},{type:'live',offline:true},null])assert.equal(LiveEdge.status(video(),item,media,'ts',{},false).enabled,false);
 assert.equal(LiveEdge.status(video(),live,null,'ts',{},false).enabled,false);
 assert.equal(LiveEdge.status(video(),live,media,'ts',{},true).enabled,false);
});
const app=fs.readFileSync('app/src/main/assets/www/app.js','utf8');
const action=app.slice(app.indexOf('function goLive(){'),app.indexOf('function cancelSeek(){'));
function execute({phone=false,valid=true,target=null,enabled=true,seekThrows=false}={}){
 const calls=[];const v={};Object.defineProperty(v,'currentTime',{set:n=>{calls.push(['seek',n]);if(seekThrows)throw Error('seek');}});
 const context={v,activeMedia:media,current:live,playGeneration:3,Controller:{isPhone:()=>phone,command:a=>calls.push(a),matches:()=>valid},liveStatus:()=>({enabled,target}),cancelVideoRecovery(){},cancelSeek(){},play:(item,ext)=>calls.push(['reload',ext]),resume:()=>calls.push('resume')};
 vm.runInNewContext(action+';goLive();',context);return calls;
}
test('phone dispatches only, stale car lease ignored',()=>{assert.deepEqual(execute({phone:true}),['goLive']);assert.deepEqual(execute({valid:false}),[]);assert.deepEqual(execute({enabled:false}),[]);});
test('action retains TS format, resumes safe HLS seek, reloads failed seek',()=>{assert.deepEqual(execute(),[['reload','ts']]);assert.deepEqual(execute({target:96}),[['seek',96],'resume']);assert.deepEqual(execute({target:96,seekThrows:true}),[['seek',96],['reload','ts']]);});
