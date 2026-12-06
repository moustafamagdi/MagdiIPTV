const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const app=fs.readFileSync('app/src/main/assets/www/app.js','utf8'),controller=fs.readFileSync('app/src/main/assets/www/controller.js','utf8');
test('metadata during retry cannot rearm resume after successful completion',()=>{
 let assignments=0;const op={target:983,generation:2};
 const c={activeMedia:{generation:2,resumeApplied:false,resumeAt:983},playGeneration:2,current:{type:'vod'},pendingSeek:op,pendingResume:983,v:{readyState:1,duration:6400},applySeek:()=>assignments++,uncoverResume:()=>{},trackSeek:()=>{throw Error('resume repeated')}};
 vm.runInNewContext(app.slice(app.indexOf('function prepareResume'),app.indexOf("for(const event of ['loadedmetadata'")),c);
 c.prepareResume();assert.equal(c.activeMedia.resumeApplied,true);assert.equal(assignments,1);
 c.pendingSeek=null;c.prepareResume();assert.equal(assignments,1);
});
function elements(){const nodes={};return id=>nodes[id]??(nodes[id]={hidden:false,parentElement:{},classList:{toggle(){}},setAttribute(){}});}
test('phone restart is available throughout waiting, hidden for live/normal playback and disabled disconnected',()=>{
 const $=elements(),c={$,last:{revision:-1},t:x=>x,phaseLabel:x=>x,seekDragging:false,clock:String,source:'fixture',current:null,playbackPhase:'idle',setPlaybackPhase(){},updateCards(){}};
 vm.runInNewContext(controller.slice(controller.indexOf('function display'),controller.indexOf('async function poll')),c);
 for(const phase of ['loading','buffering','seeking','recovering','error']){
  c.display({connected:true,revision:1,playback:{item:{type:'vod'},phase}});
  assert.equal($('controller-restart').hidden,false,phase);assert.equal($('controller-restart').disabled,false);
 }
 for(const phase of ['playing','paused','ended']){c.display({connected:true,revision:1,playback:{item:{type:'vod'},phase}});assert.equal($('controller-restart').hidden,true);}
 c.display({connected:true,revision:1,playback:{item:{type:'live'},phase:'loading'}});assert.equal($('controller-restart').hidden,true);
 c.display({connected:false,revision:2});assert.equal($('controller-restart').disabled,true);
});
test('car restart is available while waiting without a fatal error',()=>{
 const $=elements();$('selection-feedback').hidden=true;
 const c={$,document:{body:{classList:{toggle(){}}}},Controller:{isPhone:()=>false,publish(){}},current:{type:'vod'},playbackFault:false,updateCards(){}};
 vm.runInNewContext(app.slice(app.indexOf('function setPlaybackPhase'),app.indexOf('function showSelection')),c);
 for(const phase of ['loading','seeking','recovering','buffering']){c.setPlaybackPhase(phase);assert.equal($('restart-start').hidden,false);assert.equal(c.playbackFault,false);}
 c.setPlaybackPhase('playing');assert.equal($('restart-start').hidden,true);
 c.current={type:'live'};c.setPlaybackPhase('loading');assert.equal($('restart-start').hidden,true);
});
