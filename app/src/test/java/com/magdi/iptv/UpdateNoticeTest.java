package com.magdi.iptv;
import org.junit.*;import org.junit.runner.RunWith;import org.robolectric.RobolectricTestRunner;import org.robolectric.annotation.Config;import org.json.*;import static org.junit.Assert.*;
@RunWith(RobolectricTestRunner.class) @Config(sdk=32)
public class UpdateNoticeTest {
 private JSONObject release(long code,boolean preview)throws Exception{return new JSONObject().put("body","<!-- mm-version-code: "+code+" -->").put("prerelease",preview).put("assets",new JSONArray().put(new JSONObject().put("name",UpdateNotice.ASSET).put("size",100)));}
 @Test public void respectsStableAndPreviewAndVersionCode()throws Exception{
  JSONArray list=new JSONArray().put(release(72,true)).put(release(70,false)).put(release(71,false));
  assertEquals(71,UpdateNotice.select(list,false));assertEquals(72,UpdateNotice.select(list,true));
 }
 @Test public void draftsMissingApkAndMissingMarkerDoNotAdvertiseUpdates()throws Exception{
  assertEquals(0,UpdateNotice.select(new JSONArray().put(release(99,false).put("draft",true)).put(release(98,false).put("assets",new JSONArray())).put(release(97,false).put("body","No marker")),true));
 }
 @Test public void handoffIsExplicitAndOnlySelectsThisApp(){
  android.content.Intent i=UpdateNotice.autoIntent();assertEquals("com.magdi.auto",i.getComponent().getPackageName());assertEquals("iptv",i.getStringExtra("update_target"));assertNull(i.getData());
 }

 @Test public void olderAutoAndMissingAutoRequireUpgradeFirst(){
 assertTrue(UpdateNotice.needsAuto(0));assertTrue(UpdateNotice.needsAuto(42));
 assertFalse(UpdateNotice.needsAuto(43));assertFalse(UpdateNotice.needsAuto(44));
 assertEquals("auto",UpdateNotice.autoIntent(true).getStringExtra("update_target"));
 }
}
