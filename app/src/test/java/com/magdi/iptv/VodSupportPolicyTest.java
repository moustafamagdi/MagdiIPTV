package com.magdi.iptv;
import org.junit.*;import static org.junit.Assert.*;import org.junit.runner.RunWith;
import org.robolectric.*;import org.robolectric.annotation.Config;
import org.json.*;import android.content.*;import java.util.concurrent.*;import java.util.concurrent.atomic.*;
@RunWith(RobolectricTestRunner.class) @Config(sdk=35,application=android.app.Application.class)
public class VodSupportPolicyTest {
 static final String[] LINES={
  "Range request id=7 started lease=17 mode=nonzero",
  "Range response id=7 status=206 headers-ms=190",
  "Range body id=7 first-byte-ms=3",
  "Range body id=7 outcome=read-error bytes=4096 elapsed-ms=25000 first-byte-ms=3",
  "Playback detail state=seek-failed reason=media-error content=vod container=mkv engine=native origin=manual attempt=2 lease=17 ready=1 frames=5 media-code=3",
  "Initial response id=8 status=403 headers-ms=20",
  "Range check id=8 result=invalid",
  "Range request id=9 connection-failed",
  "Range body id=9 outcome=closed bytes=0 elapsed-ms=20 first-byte-ms=-1"
 };
 @Before public void before()throws Exception{SupportTestState.reset();}
 @After public void after()throws Exception{SupportTestState.reset();}
 void drain()throws Exception{SupportReporter.io.submit(()->{}).get(10,TimeUnit.SECONDS);}
 @Test public void boundedClosedVocabularyAndSharedProcessSession()throws Exception{
  String session=null;for(String line:LINES){JSONObject e=SupportPolicy.event(line,100);assertNotNull(line,e);if(session==null)session=e.getString("session");assertEquals(session,e.getString("session"));assertNull(SupportPolicy.event(line+" url=https://secret/password",100));}
  assertNull(SupportPolicy.event("Range body id=7 outcome=closed bytes=1000000000001 elapsed-ms=1 first-byte-ms=0",100));
  assertNull(SupportPolicy.event("Range body id=7 outcome=private bytes=0 elapsed-ms=1 first-byte-ms=0",100));
 }
 @Test public void automaticDeliveryContainsMeasurementsOnlyWhenConsentEnabled()throws Exception{
  Context app=RuntimeEnvironment.getApplication();SharedPreferences prefs=app.getSharedPreferences("mm_support_v1",0);
  prefs.edit().clear().commit();SupportReporter.init(app);drain();SupportReporter.changeConsent(false,null);drain();
  AtomicReference<JSONObject> sent=new AtomicReference<>();SupportReporter.delivery=b->{sent.set(new JSONObject(b.toString()));return 200;};
  long at=System.currentTimeMillis();for(String line:LINES)SupportReporter.record(line,at++);drain();SupportReporter.automatic(()->{});drain();assertNull(sent.get());
  SupportReporter.changeConsent(true,null);drain();prefs.edit().putLong("lastAttempt",0).putLong("ack",0).commit();SupportReporter.automatic(()->{});drain();assertNotNull(sent.get());
  JSONArray all=sent.get().getJSONArray("events"),events=new JSONArray();for(int i=0;i<all.length();i++)if(all.getJSONObject(i).has("session"))events.put(all.getJSONObject(i));assertEquals(LINES.length,events.length());assertTrue(all.length()<=128);assertTrue(all.toString().getBytes(java.nio.charset.StandardCharsets.UTF_8).length<=24000);assertFalse(sent.get().getBoolean("manual"));
  assertFalse(events.toString().contains("password"));assertTrue(events.toString().contains("playback-detail"));
  java.nio.file.Path out=java.nio.file.Paths.get("build/vod-upload-events.json");java.nio.file.Files.createDirectories(out.getParent());java.nio.file.Files.write(out,events.toString().getBytes(java.nio.charset.StandardCharsets.UTF_8));
 }
}
