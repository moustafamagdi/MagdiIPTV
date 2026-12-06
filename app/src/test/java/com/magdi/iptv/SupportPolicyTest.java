package com.magdi.iptv;
import org.junit.*;import static org.junit.Assert.*;import org.junit.runner.RunWith;import org.robolectric.*;import org.robolectric.annotation.Config;import org.json.*;
@RunWith(RobolectricTestRunner.class) @Config(sdk=35,application=android.app.Application.class)
public class SupportPolicyTest {
 @Test public void seekHttpHasOnlyRequestStatusAndTiming(){JSONObject e=SupportPolicy.event("Range response id=7 status=406 headers-ms=19000",100);assertNotNull(e);assertEquals("seek-http",e.optString("kind"));assertEquals(406,e.optInt("code"));assertEquals(7,e.optInt("requestId"));assertNull(SupportPolicy.event("Range response id=7 status=406 headers-ms=19000 https://secret",100));}
 @Test public void iptvMediaKeepsNumbersOnly(){JSONObject e=SupportPolicy.event("car media=seek-failed time=1823 ready=1 frames=40 engine=native code=0",100);assertNotNull(e);assertEquals(1823,e.optLong("time"));assertEquals("seek-failed",e.optString("state"));}
 @Test public void unknownAndSensitiveTextDropped(){for(String s:new String[]{"password=secret","Blocked navigation target=https://private.example","title=Secret title","car media=playing time=0 ready=4 frames=4 engine=native code=0 token=SECRET","provider account https://host/live/user/password"})assertNull(SupportPolicy.event(s,100));}
 @Test public void tubeSampleRebuildsKnownFields(){JSONObject e=SupportPolicy.event("Playback source=car instance=3 visible=true {\"playing\":true,\"time\":21,\"ready\":4,\"title\":\"SECRET\",\"url\":\"https://private\",\"performance\":{\"totalFrames\":125,\"droppedFrames\":3}}",100);assertNotNull(e);assertEquals(125,e.optLong("frames"));assertFalse(e.toString().contains("SECRET"));assertFalse(e.toString().contains("https"));}
 @Test public void installMetadataDoesNotLeakPackages(){JSONObject e=SupportPolicy.event("Install source [start]: installer=secret.package; metadata=MISMATCH",100);assertEquals("mismatch",e.optString("state"));assertFalse(e.toString().contains("secret"));}
 @Test public void controllerReasonsClosedVocabulary(){assertNotNull(SupportPolicy.event("Controller observation=accepted",100));assertNull(SupportPolicy.event("Controller observation=private-token",100));}
 @Test public void networkErrorHasNoExceptionMessage(){assertNotNull(SupportPolicy.event("Stream connection error=UnknownHostException",100));assertNull(SupportPolicy.event("Stream connection error=UnknownHostException: secret.example",100));}
 @Test public void malformedSampleIgnored(){assertNull(SupportPolicy.event("Playback source=car {bad}",100));}
 @Test public void backgroundAndInterruptionAreContentFree(){
  assertEquals("background-disabled",SupportPolicy.event("Car view covered; session retained; background audio=false",100).optString("state"));
  assertEquals("background-enabled",SupportPolicy.event("Car view covered; connected session retained; background audio=true",100).optString("state"));
  assertEquals("interruption-start",SupportPolicy.event("Audio mode interruption started",100).optString("state"));
  assertEquals("resume-expired",SupportPolicy.event("Call resume expired; manual playback remains available",100).optString("state"));
  assertNull(SupportPolicy.event("Call resume intent=true secret",100));
  assertEquals("0.1.66",SupportPolicy.event("Process started; version=0.1.66",100).optString("version"));
 }
 @Test public void mediaIncludesOnlyObservedSafeFields(){
  JSONObject e=SupportPolicy.event("Playback source=car instance=3 visible=false {\"playing\":true,\"muted\":false,\"resumeWanted\":true,\"fullscreen\":true,\"performance\":{\"loads\":2,\"waiting\":1,\"stalled\":0},\"url\":\"secret\"}",100);
  assertTrue(e.optBoolean("resumeWanted"));assertFalse(e.optBoolean("visible"));assertEquals(2,e.optInt("loads"));assertFalse(e.toString().contains("secret"));
  e=SupportPolicy.event("car media=playing time=4 ready=4 frames=2 engine=ts code=0",100);assertEquals("car",e.optString("source"));assertEquals("ts",e.optString("engine"));
 }
 @Test public void powerAndExitDiagnosticsAreStrictlyStructured(){
  org.json.JSONObject e=SupportPolicy.event("Power state saver=true restricted=false exempt=false battery=15",100);
  assertTrue(e.optBoolean("powerSave"));assertEquals(15,e.optInt("batteryPercent"));
  e=SupportPolicy.event("Process exit reason=9 importance=100 at=1796223156203",100);assertEquals(1796223156203L,e.optLong("exitAt"));
  assertNotNull(SupportPolicy.event("Audio observation muted=false playing=true foreground=false mode=0 volume=7",100));
  assertNotNull(SupportPolicy.event("Playback service state=foreground",100));
  assertNull(SupportPolicy.event("Power state saver=true restricted=false exempt=false battery=101",100));
  assertNull(SupportPolicy.event("Process exit reason=9 importance=100 at=1 description=private",100));
  assertNull(SupportPolicy.event("Audio observation muted=false playing=true foreground=false mode=0 volume=7 url=secret",100));
 }
 @Test public void recoveryCanonicalizationPreservesExistingUploadSchema(){
  assertEquals("video-recovery-complete",SupportPolicy.event("car media=video-recovered time=0 ready=4 frames=8 engine=native code=1",100).optString("state"));
  assertEquals("video-recovery-failed",SupportPolicy.event("car media=video-recovery-exhausted time=0 ready=1 frames=8 engine=native code=2",100).optString("state"));
  assertNull(SupportPolicy.event("car media=video-recovery-cancelled time=0 ready=1 frames=8 engine=native code=2",100));
 }
 @Test public void detailsAreBoundedAndRoutedToUpload()throws Exception{
  JSONObject input=new JSONObject().put("state","seek-retry").put("reason","media-error").put("container","MKV")
   .put("content","vod").put("engine","native").put("origin","manual").put("request",17).put("ready",10)
   .put("frames",5).put("mediaCode",4).put("url","https://private.test/secret").put("title","Private movie");
  String detail=SupportPolicy.localPlaybackDetail(input);
  assertEquals("Playback detail state=seek-retry reason=media-error content=vod container=mkv engine=native origin=manual attempt=1 lease=17 ready=4 frames=5 media-code=4",detail);
  assertEquals("playback-detail",SupportPolicy.event(detail,100).optString("kind"));
  assertTrue(SupportPolicy.localPlaybackDetail(input.put("container","http://private")).contains("container=unknown"));
  assertNull(SupportPolicy.localPlaybackDetail(input.put("reason","URL https://private")));
 }
}
