package com.magdi.iptv;
import org.json.*;
import java.util.regex.*;
/** Closed vocabulary: unknown log messages and all free text are dropped. */
final class SupportPolicy {
 static final String MEDIA="play|pause|waiting|playing|error|ended|telemetry|fullscreen|video-frozen|video-recovery-start|video-recovered|video-recovery-failed|video-recovery-exhausted|video-recovery-complete|seek-start|seek-retry|seek-failed|seek-complete";
 static JSONObject event(String s,long at){try{
  JSONObject detail=VodSupportPolicy.event(s,at);if(detail!=null)return detail;
  JSONObject o=new JSONObject().put("at",at);Matcher m=Pattern.compile("^(car|phone) media=("+MEDIA+") time=(\\d+) ready=(\\d+) frames=(\\d+) engine=(native|hls|ts|unknown) code=(-?\\d+)$").matcher(s);
  if(m.matches())return o.put("kind","media").put("state",mediaState(m.group(2))).put("time",bounded(m.group(3))).put("ready",bounded(m.group(4))).put("frames",bounded(m.group(5))).put("code",bounded(m.group(7))).put("source",m.group(1)).put("engine",m.group(6));
  m=Pattern.compile("^Range response id=([0-9]{1,16}) status=([1-5][0-9]{2}) headers-ms=([0-9]{1,12})$").matcher(s);
  if(m.matches())return o.put("kind","seek-http").put("requestId",Long.parseLong(m.group(1))).put("code",Integer.parseInt(m.group(2))).put("elapsedMs",Long.parseLong(m.group(3)));
  if(s.startsWith("Playback source=car ")){int start=s.indexOf('{');if(start<0)return null;JSONObject j=new JSONObject(s.substring(start));o.put("kind","media").put("state",j.optBoolean("playing")?"playing":"pause");for(String k:new String[]{"time","ready","sampleDelayMs","callbackMs","appJavaHeapMiB"})if(j.has(k))o.put(k,bounded(j.optString(k)));for(String k:new String[]{"muted","resumeWanted","fullscreen"})if(j.opt(k) instanceof Boolean)o.put(k,j.getBoolean(k));Matcher visibility=Pattern.compile(" visible=(true|false) ").matcher(s.substring(0,start));if(visibility.find())o.put("visible",Boolean.parseBoolean(visibility.group(1)));JSONObject p=j.optJSONObject("performance");if(p!=null){o.put("frames",bounded(p.optString("totalFrames")));o.put("dropped",bounded(p.optString("droppedFrames")));for(String k:new String[]{"waiting","stalled","loads"})if(p.has(k))o.put(k,bounded(p.optString(k)));}return o;}
  m=Pattern.compile("^IPTV provider connect failed=([0-9]|10|[1-5][0-9]{2})$").matcher(s);
  if(m.matches())return o.put("kind","provider-connect").put("state","failed").put("code",Integer.parseInt(m.group(1)));
  m=Pattern.compile("^Power state saver=(true|false) restricted=(true|false) exempt=(true|false) battery=(-1|[0-9]{1,2}|100)$").matcher(s);
  if(m.matches())return o.put("kind","power-state").put("powerSave",Boolean.parseBoolean(m.group(1))).put("backgroundRestricted",Boolean.parseBoolean(m.group(2))).put("batteryExempt",Boolean.parseBoolean(m.group(3))).put("batteryPercent",Integer.parseInt(m.group(4)));
  m=Pattern.compile("^Process exit reason=([0-9]{1,2}) importance=([0-9]{1,4}) at=([0-9]{1,16})$").matcher(s);
  if(m.matches())return o.put("kind","process-exit").put("reason",Integer.parseInt(m.group(1))).put("importance",Integer.parseInt(m.group(2))).put("exitAt",Long.parseLong(m.group(3)));
  if(s.matches("Playback service state=(requested|foreground|stopped|grace-expired)"))return o.put("kind","playback-service").put("state",s.substring(s.indexOf('=')+1));
  m=Pattern.compile("^Audio observation muted=(true|false) playing=(true|false) foreground=(true|false) mode=([0-9]{1,2}) volume=([0-9]{1,3})$").matcher(s);
  if(m.matches())return o.put("kind","audio-state").put("muted",Boolean.parseBoolean(m.group(1))).put("playing",Boolean.parseBoolean(m.group(2))).put("foreground",Boolean.parseBoolean(m.group(3))).put("mode",Integer.parseInt(m.group(4))).put("volume",Integer.parseInt(m.group(5)));
  if(s.startsWith("Process started; version=")){String v=s.substring(25);return o.put("kind","app-start").put("version",v.matches("[0-9][a-zA-Z0-9._-]{0,63}")?v:"unknown");}
  if(s.startsWith("Car UI observation=")){Matcher ui=Pattern.compile("^Car UI observation=(launch-tap|launch-pending|already-visible|start|resume|pause|stop|focus-gained|focus-lost|window-visible|window-hidden|fullscreen-on|fullscreen-off|fill-on|fill-off|user-marker); flags=([0-9]{1,2})$").matcher(s);if(!ui.matches())return null;int flags=Integer.parseInt(ui.group(2));if(flags>31)return null;return o.put("kind","car-ui").put("state",ui.group(1)).put("code",flags);}
  if(s.matches("Media card observation=(session-active|session-inactive|none|playing|paused|stopped|buffering|error)"))return o.put("kind","media-card").put("state",s.substring("Media card observation=".length()));
  if(s.matches("Car UI launch result=(opened|timeout|denied|unavailable|cancelled)"))return o.put("kind","car-launch").put("state",s.substring(s.indexOf('=')+1));
  if(s.equals("Car UI launch requested: existing host")||s.equals("Car UI launch requested: SDK"))return o.put("kind","car-launch").put("state","requested").put("method",s.endsWith("SDK")?"sdk":"host");
  if(s.equalsIgnoreCase("Car view created")||s.equals("Car playback session created"))return o.put("kind","car-open");
  if(s.equals("Controller disconnected; pending requests cancelled"))return o.put("kind","car-disconnected");
  if(s.equals("Media card browser accepted"))return o.put("kind","audio-browser");
  if(s.startsWith("Install source [")){return o.put("kind","install-check").put("state",s.contains("metadata=MISMATCH")?"mismatch":s.contains("metadata=MATCH")?"match":"unknown");}
  m=Pattern.compile("^Stream HTTP status=([1-5][0-9]{2})$").matcher(s);if(m.matches())return o.put("kind","http-error").put("code",Integer.parseInt(m.group(1)));
  m=Pattern.compile("^Stream connection error=(UnknownHostException|SocketException|SocketTimeoutException|SSLHandshakeException|IOException)$").matcher(s);if(m.matches())return o.put("kind","network-error").put("state",m.group(1));
  if(s.startsWith("Controller observation=")){String v=s.substring(23);if(v.matches("accepted|current-loading|media-mismatch|request-mismatch|connection-mismatch|sample-unavailable|helper-unavailable|stale|document-mismatch|disconnected"))return o.put("kind","controller").put("state",v);}
  if(s.startsWith("Background service unavailable:"))return o.put("kind","background-unavailable");
  if(s.matches("Car view covered; (connected )?session retained; background audio=(true|false)"))return o.put("kind","playback-context").put("state",s.endsWith("true")?"background-enabled":"background-disabled");
  String[][] audio={{"Audio mode interruption started","interruption-start"},{"Audio mode interruption ended","interruption-end"},{"Call resume intent=true","resume-wanted"},{"Call resume intent=false","resume-not-wanted"},{"Call resume expired; manual playback remains available","resume-expired"},{"Resume deferred; audio is occupied","resume-deferred"},{"Resume request evaluated; playback result follows in observed state","resume-requested"}};
  for(String[] entry:audio)if(s.equals(entry[0]))return o.put("kind","playback-context").put("state",entry[1]);
  if(s.equals("Support crash observed"))return o.put("kind","crash");
  return null;
 }catch(Exception e){return null;}}
 private static String mediaState(String state){
  if("video-recovered".equals(state))return "video-recovery-complete";
  if("video-recovery-exhausted".equals(state))return "video-recovery-failed";
  return state;
 }
 static String localPlaybackDetail(JSONObject j){
  String state=j.optString("state"),reason=j.optString("reason");
  if(!state.matches("seek-failed|seek-retry|seek-complete|playback-failed")||!reason.matches("ok|seek-assignment|seek-timeout|buffer-timeout|startup-timeout|not-supported|play-rejected|hls-fatal|ts-fatal|media-error"))return null;
  String container=j.optString("container").toLowerCase(java.util.Locale.ROOT),content=j.optString("content"),engine=j.optString("engine"),origin=j.optString("origin");
  return "Playback detail state="+state+" reason="+reason+
   " content="+(content.matches("live|vod|episode")?content:"unknown")+
   " container="+(container.matches("mp4|m4v|mkv|avi|webm|ts|m3u8|mov|mpg|mpeg|wmv|flv")?container:"unknown")+
   " engine="+(engine.matches("native|hls|ts")?engine:"unknown")+
   " origin="+(origin.matches("manual|saved|native")?origin:"none")+
   " attempt="+Math.max(1,Math.min(2,j.optInt("attempt")))+
   " lease="+Math.max(0,Math.min(1000000000000L,j.optLong("request")))+
   " ready="+Math.max(0,Math.min(4,j.optInt("ready")))+
   " frames="+Math.max(0,Math.min(1000000000L,j.optLong("frames")))+
   " media-code="+Math.max(0,Math.min(4,j.optInt("mediaCode")));
 }
 static long bounded(String s){try{return Math.max(-10000,Math.min(1000000000000L,Long.parseLong(s)));}catch(Exception e){return 0;}}
 private SupportPolicy(){}
}
