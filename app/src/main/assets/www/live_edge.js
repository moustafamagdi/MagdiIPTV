'use strict';
// Targets the latest available live window, retaining safety buffer. Never seeks VOD.
(function(root){
 function status(video,item,media,name,engine,fault){
  const live=!!item&&item.type==='live'&&!item.offline;
  const enabled=live&&!!media&&!fault&&video.readyState>0;
  let target=null,end=null;
  const ranges=name==='native'?video.seekable:video.buffered;
  if(ranges?.length){const i=ranges.length-1;end=ranges.end(i);if(name!=='ts'&&end-ranges.start(i)>=3)target=Math.max(ranges.start(i),end-3);}
  // HLS liveSyncPosition reflects the playlist's moving live edge, unlike an old buffer.
  if(name==='hls'){
   const sync=engine?.liveSyncPosition;
   end=Number.isFinite(sync)&&sync>=0?sync+3:null;
   target=null;
   if(end!==null)for(let i=0;i<(ranges?.length||0);i++)if(sync>=ranges.start(i)&&sync<ranges.end(i)){target=sync;break;}
  }
  const lag=end===null?Infinity:end-video.currentTime;
  return {live,enabled,target,atLive:enabled&&!video.paused&&!video.ended&&video.readyState>=3&&lag>=0&&lag<=6};
 }
 const api={status};if(typeof module!=='undefined')module.exports=api;else root.LiveEdge=api;
})(typeof window==='undefined'?globalThis:window);
