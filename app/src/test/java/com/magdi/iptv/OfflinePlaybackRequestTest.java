package com.magdi.iptv;
import android.app.Activity;import android.view.ContextThemeWrapper;import android.webkit.WebView;
import org.json.*;import org.junit.*;import org.junit.runner.RunWith;import org.robolectric.*;import org.robolectric.annotation.Config;
import java.util.concurrent.*;import static org.junit.Assert.*;import static org.robolectric.Shadows.shadowOf;
@RunWith(RobolectricTestRunner.class) @Config(sdk=32)
public class OfflinePlaybackRequestTest {
 @Test public void delayedOfflineResultCannotSurviveStop()throws Exception{
  Activity activity=Robolectric.buildActivity(Activity.class).setup().get();
  PlayerView car=new PlayerView(new ContextThemeWrapper(activity,android.R.style.Theme_Material_NoActionBar));CountDownLatch release=new CountDownLatch(1);
  try{
   String token=java.util.UUID.randomUUID().toString();java.io.File dir=new java.io.File(activity.getExternalFilesDir(null),"offline");dir.mkdirs();java.nio.file.Files.write(new java.io.File(dir,token+".mp4").toPath(),new byte[100]);
   activity.getSharedPreferences("offline_library",0).edit().putString("index",new JSONObject().put(token,new JSONObject().put("token",token).put("ext","mp4").put("state","ready").put("bytes",100)).toString()).commit();
   car.resume();CarController.pageReady(car);CarController.command(new JSONObject().put("action","select").put("epoch",CarController.epoch()).put("item",new JSONObject().put("id","1").put("type","vod")));
   java.lang.reflect.Field f=PlayerView.class.getDeclaredField("offlinePlayback");f.setAccessible(true);ExecutorService worker=(ExecutorService)f.get(car);worker.submit(()->{try{release.await();}catch(InterruptedException e){Thread.currentThread().interrupt();}});
   f=PlayerView.class.getDeclaredField("web");f.setAccessible(true);WebView web=(WebView)f.get(car);
   Object bridge=shadowOf(web).getJavascriptInterface("Android");java.lang.reflect.Method request=bridge.getClass().getDeclaredMethod("request",String.class,String.class,String.class);request.setAccessible(true);
   request.invoke(bridge,"900","offlineplay",new JSONObject().put("id",token).put("epoch",CarController.epoch()).put("request",CarController.request()).toString());
   shadowOf(android.os.Looper.getMainLooper()).idle();
   CarController.command(new JSONObject().put("action","stop").put("epoch",CarController.epoch()));
   release.countDown();worker.submit(()->{}).get(2,TimeUnit.SECONDS);shadowOf(android.os.Looper.getMainLooper()).idle();
   assertTrue(shadowOf(web).getLastEvaluatedJavascript().contains("nativeReply(900"));
   assertTrue(shadowOf(web).getLastEvaluatedJavascript().contains("\"ok\":false"));
   assertNull(MediaCardService.target());
  }finally{release.countDown();car.close();activity.finish();}
 }
}
