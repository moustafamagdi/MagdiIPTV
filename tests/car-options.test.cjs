const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('app/src/main/assets/www/app.js','utf8');
function setup(){
 const current={type:'episode',id:'1',series:'a',season:'1'},next={...current,id:'2'};
 const state={nextTimer:null,current,filtered:[current,next],Controller:{isPhone:()=>false,credentials:()=>({epoch:1,request:2}),matches:()=>true},
  v:{ended:true},playGeneration:3,carPrefs:{nextEpisode:true},key:x=>x.id,play:item=>state.played=item,
  document:{getElementById:()=>null,createElement:()=>({style:{}}),documentElement:{lang:'ar'}},
  $:()=>({append:b=>state.button=b}),setInterval:f=>state.tick=f,clearInterval:()=>state.tick=null};
 vm.runInNewContext(source.slice(source.indexOf('function cancelNext'),source.indexOf('function destroyEngine')),state);
 return state;
}
test('plays once after ten ticks',()=>{
 const s=setup();s.offerNext();for(let i=0;i<9;i++)s.tick();assert.equal(s.played,undefined);
 s.tick();assert.equal(s.played.id,'2');assert.equal(s.tick,null);
});
test('cancel and session replacement suppress next',()=>{
 const s=setup();s.offerNext();s.button.onclick();assert.equal(s.tick,null);
 s.offerNext();s.playGeneration++;s.tick();assert.equal(s.tick,null);assert.equal(s.played,undefined);
});
test('never wraps seasons or advances live streams',()=>{
 const s=setup();s.filtered[1].season='2';s.offerNext();assert.equal(s.tick,null);
 s.current.type='live';s.offerNext();assert.equal(s.tick,null);
});
