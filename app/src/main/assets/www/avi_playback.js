'use strict';
// Native AVI/MKV adapter: keep the existing history/controller state machine and DOM events.
window.AviPlayback=(()=>{
 const video=document.querySelector('video'),original={},descriptors={};
 let active=false,token=0,serial=0,credentials=null,state={},source='',layoutTimer=0;
 Object.defineProperty(video,'__aviPlayback',{get:()=>active});
 const defaults=()=>({time:0,duration:0,paused:true,wanted:false,ready:0,ended:false,error:false,seeking:false,seekable:false,muted:false,frames:0,dropped:0,width:0,height:0});
 const send=(action,extra={})=>{if(active)Android.avi(JSON.stringify({...credentials,token,action,...extra}));};
 const fire=name=>video.dispatchEvent(new Event(name));
 // Keep the underlying HTML mute in sync: the next engine reads it after native teardown.
 // Resume-cover unmute must not leave a stale true value behind for the next selection.
 for(const key of ['currentTime','duration','paused','ended','readyState','error','seeking','seekable','muted','videoWidth','videoHeight']){
  let p=video,d;while(p&&!d){d=Object.getOwnPropertyDescriptor(p,key);p=Object.getPrototypeOf(p);}descriptors[key]=d;
  Object.defineProperty(video,key,{configurable:true,get(){if(!active)return d.get.call(video);switch(key){case 'currentTime':return state.time;case 'duration':return state.duration;case 'readyState':return state.ready;case 'error':return state.error?{code:4}:null;case 'seekable':return {length:state.seekable&&state.duration>0?1:0,start:()=>0,end:()=>state.duration};case 'videoWidth':return state.width;case 'videoHeight':return state.height;default:return state[key];}},set(value){if(!active){if(d.set)d.set.call(video,value);return;}if(key==='currentTime'){if(!Number.isFinite(value)||value<0)return;state.seeking=true;state.time=value;send('seek',{value});fire('seeking');}else if(key==='muted'){state.muted=!!value;if(d.set)d.set.call(video,state.muted);send('mute',{value:state.muted});}}});
 }
 for(const key of ['play','pause','load','removeAttribute','getAttribute','getVideoPlaybackQuality'])if(typeof video[key]==='function')original[key]=video[key].bind(video);
 video.play=()=>{if(!active)return original.play();state.paused=false;state.wanted=true;send('play');fire('play');return Promise.resolve();};
 video.pause=()=>{if(!active)return original.pause();state.paused=true;state.wanted=false;send('pause');fire('pause');};
 video.load=()=>{if(!active)return original.load();};
 video.getAttribute=name=>active&&name==='src'?source:original.getAttribute(name);
 video.removeAttribute=name=>{if(active&&name==='src')stop();return original.removeAttribute(name);};
 video.getVideoPlaybackQuality=()=>active?{totalVideoFrames:state.frames+state.dropped,droppedVideoFrames:state.dropped}:original.getVideoPlaybackQuality?.();
 function layout(){if(!active)return;const box=document.getElementById('player-box'),r=box.getBoundingClientRect(),fit=window.MMVideoFit?.state();send('layout',{x:r.x,y:r.y,width:r.width,height:r.height,viewport:innerWidth,hidden:!!document.querySelector('dialog[open]'),covered:video.classList.contains('resume-pending'),restart:!document.getElementById('restart-start').hidden,full:!!fit?.fullscreen,fill:!!fit?.fill,ar:document.documentElement.lang==='ar'});}
 function stop(){if(!active)return;send('stop');active=false;credentials=null;source='';clearInterval(layoutTimer);++serial;}
 function start(url,lease){stop();original.pause();original.removeAttribute('src');original.load();state=defaults();state.muted=descriptors.muted.get.call(video);source=url;credentials={...lease};token=++serial;active=true;send('start',{url,muted:state.muted});layout();layoutTimer=setInterval(layout,250);return {destroy:stop};}
 function receive(id,next,event){if(!active||id!==token||!window.Controller?.matches(credentials.epoch,credentials.request))return;const previous=state;state={...defaults(),...next};if(!previous.duration&&state.duration)fire('loadedmetadata');if(!previous.ready&&state.ready)fire('canplay');if(previous.paused&&!state.paused)fire('play');if(!state.paused&&state.ready>=3&&(previous.paused||previous.ready<3))fire('playing');if(!previous.paused&&state.paused&&event!=='waiting')fire('pause');if(event)fire(event);}
 return {start,stop,receive,active:()=>active};
})();
