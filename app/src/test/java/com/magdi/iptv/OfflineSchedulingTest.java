package com.magdi.iptv;
import android.app.*;import android.content.*;import android.net.Uri;import org.json.*;import org.junit.*;import org.junit.runner.RunWith;import org.robolectric.*;import org.robolectric.annotation.Config;import java.io.*;import java.util.*;import java.util.concurrent.*;import static org.junit.Assert.*;
@RunWith(RobolectricTestRunner.class) @Config(sdk=35,application=Application.class)
public class OfflineSchedulingTest {
 Context c;DownloadManager dm;OfflineLibrary lib;
 @Before public void setup(){c=RuntimeEnvironment.getApplication();dm=(DownloadManager)c.getSystemService(Context.DOWNLOAD_SERVICE);c.getSharedPreferences("offline_library",0).edit().clear().commit();lib=new OfflineLibrary(c);}
 JSONObject read()throws Exception{return new JSONObject(c.getSharedPreferences("offline_library",0).getString("index","{}"));}
 void save(JSONObject data){c.getSharedPreferences("offline_library",0).edit().putString("index",data.toString()).commit();}
 void add(int id)throws Exception{lib.enqueue("account","https://example.invalid/"+id+".mp4",new JSONObject().put("id",""+id).put("type","episode").put("name","Episode").put("ext","mp4"),true);}
 int started(JSONObject data)throws Exception{int n=0;for(Iterator<String> it=data.keys();it.hasNext();)if(data.getJSONObject(it.next()).has("download"))n++;return n;}
 @Test public void seasonQueuesBeyondFourAndCompletionReleasesOneSlot()throws Exception{
  for(int i=0;i<8;i++)add(i);JSONObject data=read();assertEquals(8,data.length());assertEquals(4,started(data));
  for(Iterator<String> it=data.keys();it.hasNext();){JSONObject row=data.getJSONObject(it.next());if(row.has("download")){Shadows.shadowOf(Shadows.shadowOf(dm).getRequest(row.getLong("download"))).setStatus(DownloadManager.STATUS_FAILED);break;}}
  new OfflineLibrary(c).list();assertEquals(5,started(read())); // One failed plus four outstanding.
  assertEquals(8,read().length());assertFalse(new OfflineBudget(dm,read()).take());
 }
 @Test public void legacyRequestsAboveLimitArePreservedWithoutStartingMore()throws Exception{
  JSONObject data=new JSONObject();for(int i=0;i<6;i++){String id=UUID.randomUUID().toString();long download=dm.enqueue(new DownloadManager.Request(Uri.parse("https://example.invalid/"+i)));
   data.put(id,new JSONObject().put("token",id).put("download",download).put("ext","mp4").put("state","queued"));
  }save(data);add(99);assertEquals(6,started(read()));assertEquals(7,read().length());lib.list();assertEquals(6,started(read()));
 }
 @Test public void hlsAndDirectFilesShareTheSameFourSlots()throws Exception{
  for(int i=0;i<3;i++)add(i);JSONObject data=read();String token=UUID.randomUUID().toString();
  JSONArray segments=new JSONArray();for(int i=0;i<5;i++)segments.put(new JSONObject().put("url","https://example.invalid/"+i+".ts"));
  data.put(token,new JSONObject().put("token",token).put("ext","m3u8").put("name","HLS").put("state","queued").put("segments",segments).put("playlist","#EXTM3U").put("metered",true));save(data);
  lib.list();segments=read().getJSONObject(token).getJSONArray("segments");int started=0;for(int i=0;i<segments.length();i++)if(segments.getJSONObject(i).has("download"))started++;
  assertEquals(1,started);assertFalse(new OfflineBudget(dm,read()).take());
 }
 @Test public void playbackAndRangeReadsDoNotWaitForLibraryLockOrRewriteIndex()throws Exception{
  String token=UUID.randomUUID().toString();File dir=new File(c.getExternalFilesDir(null),"offline");dir.mkdirs();File f=new File(dir,token+".mp4");java.nio.file.Files.write(f.toPath(),new byte[100]);
  save(new JSONObject().put(token,new JSONObject().put("token",token).put("ext","mp4").put("state","ready").put("bytes",100)));String before=read().toString();
  ExecutorService worker=Executors.newSingleThreadExecutor();
  try{synchronized(OfflineLibrary.LOCK){Future<String> result=worker.submit(()->{String url=new OfflineLibrary(c).play(token);android.webkit.WebResourceResponse response=lib.open(token,Collections.singletonMap("Range","bytes=10-19"));assertEquals(206,response.getStatusCode());response.getData().close();return url;});assertEquals(StreamProxy.ORIGIN+"/offline/"+token,result.get(2,TimeUnit.SECONDS));}
   assertEquals(before,read().toString());
  }finally{worker.shutdownNow();f.delete();}
 }
}
