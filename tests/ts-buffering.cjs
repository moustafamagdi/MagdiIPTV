// Headless, synthetic-only TS regression. No phone or provider access.
// Fixture: 330s MPEG-TS, constant muxrate 400000 bits/s, in work/ts-buffer-fixture.ts.
const fs=require('node:fs'),http=require('node:http'),vm=require('node:vm'),assert=require('node:assert/strict');
const {chromium}=require(process.env.MM_PLAYWRIGHT_MODULE||'playwright-core');
const app=fs.readFileSync('app/src/main/assets/www/app.js','utf8');
const attach=app.slice(app.indexOf('function attach('),app.indexOf('function cancelSeek('));
function configuration(live){
 let captured;const player={on(){},attachMediaElement(){},load(){},play:()=>Promise.resolve()};
 const context={Controller:{isPhone:()=>false,credentials:()=>({})},v:{},window:{mpegts:{isSupported:()=>true}},mpegts:{createPlayer:(source,config)=>{captured={source,config};return player;},Events:{ERROR:'error'}},setTimeout:()=>0,playIntent:true};
 vm.runInNewContext(attach+';attach("/stream","ts",'+live+',1);',context);return JSON.parse(JSON.stringify(captured));
}
(async()=>{
 const config=configuration(true).config;
 assert.equal(config.enableStashBuffer,true);assert.equal(config.liveBufferLatencyChasing,false);
 assert.equal(configuration(false).source.isLive,false);
 const data=fs.readFileSync('work/ts-buffer-fixture.ts');
 const server=http.createServer((req,res)=>{
  if(req.url==='/mpegts.js'){res.setHeader('Content-Type','application/javascript');res.end(fs.readFileSync('app/src/main/assets/www/vendor/mpegts.js'));return;}
  if(req.url==='/stream'){
   res.setHeader('Content-Type','video/mp2t');let offset=0;
   // Same deterministic four-second bursts for each player; enough total throughput.
   const send=()=>{const end=Math.min(data.length,offset+188*Math.floor(200000/188));res.write(data.subarray(offset,end));offset=end;if(offset===data.length){clearInterval(timer);res.end();}};
   const timer=setInterval(send,4000);send();res.on('close',()=>clearInterval(timer));return;
  }
  res.setHeader('Content-Type','text/html');res.end('<video muted></video><script src="/mpegts.js"></script>');
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--autoplay-policy=no-user-gesture-required']});
  const pages=[];
  for(const [label,settings] of [['previous',{...config,enableStashBuffer:false,liveBufferLatencyChasing:true}],['fixed',config]]){
   const page=await browser.newPage();await page.goto('http://127.0.0.1:'+server.address().port);
   await page.evaluate(({label,settings})=>{
    const video=document.querySelector('video');window.stats={label,waiting:0,waitMs:0,errors:0};let waitingAt=0;
    video.addEventListener('waiting',()=>{stats.waiting++;if(!waitingAt)waitingAt=performance.now();});
    video.addEventListener('playing',()=>{if(waitingAt){stats.waitMs+=performance.now()-waitingAt;waitingAt=0;}});
    const player=mpegts.createPlayer({type:'mpegts',isLive:true,url:'/stream'},settings);window.player=player;
    player.on(mpegts.Events.ERROR,()=>stats.errors++);player.attachMediaElement(video);player.load();player.play();
   },{label,settings});pages.push(page);
  }
  for(let i=0;i<6;i++){
   await new Promise(r=>setTimeout(r,50000));
   for(const p of pages)console.log(JSON.stringify(await p.evaluate(()=>({...stats,time:document.querySelector('video').currentTime,frames:document.querySelector('video').getVideoPlaybackQuality().totalVideoFrames}))));
  }
  const results=await Promise.all(pages.map(p=>p.evaluate(()=>({...stats,time:document.querySelector('video').currentTime}))));
  assert.equal(results[1].errors,0);assert(results[1].time>280,'fixed stream must advance beyond four minutes');
  assert(results[1].waitMs<results[0].waitMs,'buffered policy must reduce observed waiting on identical burst delivery');
  const p=pages[1];const paused=await p.evaluate(()=>{player.pause();return document.querySelector('video').currentTime;});
  await new Promise(r=>setTimeout(r,5000));assert(Math.abs(await p.evaluate(()=>document.querySelector('video').currentTime)-paused)<.2,'manual pause retained');
  await p.evaluate(()=>player.play());await new Promise(r=>setTimeout(r,4000));assert(await p.evaluate(()=>document.querySelector('video').currentTime)>paused+2,'resume advances');
  console.log('PASS: five-minute TS burst comparison, manual pause/resume',JSON.stringify(results));
 }finally{if(browser)await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});

