package com.magdi.iptv;
import android.app.Activity;
import android.content.*;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.widget.*;
import org.json.*;
import java.net.*;
import java.io.*;
import java.util.concurrent.*;
import java.util.regex.*;

/** Phone-only, passive notice. Installation and channel settings remain owned by MM Auto. */
final class UpdateNotice {
 static final String LANDING="https://moustafamagdi.github.io/MM-Apps/";
 static final String TARGET="iptv",REPO="MagdiIPTV",ASSET="MM-IPTV.apk";
 private static final long SIX_HOURS=6*60*60*1000L;
 private final Activity activity;private final LinearLayout row;private final Button action;
 private final ExecutorService worker=Executors.newSingleThreadExecutor();
 private boolean resumed,busy,closed;private long offered;
 static final long MIN_AUTO_CODE=43;
 static boolean needsAuto(long code){return code<MIN_AUTO_CODE;}
 private boolean needsAuto(){try{return needsAuto(activity.getPackageManager().getPackageInfo("com.magdi.auto",0).getLongVersionCode());}catch(android.content.pm.PackageManager.NameNotFoundException e){return true;}}
 UpdateNotice(Activity a,LinearLayout parent){
  activity=a;row=new LinearLayout(a);row.setGravity(android.view.Gravity.CENTER_VERTICAL);row.setVisibility(View.GONE);
  int pad=(int)(8*a.getResources().getDisplayMetrics().density);row.setPadding(pad,pad,pad,pad);
  action=new Button(a);action.setAllCaps(false);
  row.addView(action,new LinearLayout.LayoutParams(0,-2,1));
  Button dismiss=new Button(a);dismiss.setText(ar()?"لاحقًا":"Later");dismiss.setAllCaps(false);
  row.addView(dismiss,new LinearLayout.LayoutParams(-2,-2));parent.addView(row,new LinearLayout.LayoutParams(-1,-2));
  action.setOnClickListener(v->open(a));
  dismiss.setOnClickListener(v->{prefs().edit().putLong("dismissed",offered).putLong("until",System.currentTimeMillis()+24*60*60*1000L).apply();row.setVisibility(View.GONE);});
 }
 private long installedCode(){try{return activity.getPackageManager().getPackageInfo(activity.getPackageName(),0).getLongVersionCode();}catch(android.content.pm.PackageManager.NameNotFoundException e){return Long.MAX_VALUE;}}
 private boolean ar(){return activity.getResources().getConfiguration().getLocales().get(0).getLanguage().equals("ar");}
 private SharedPreferences prefs(){return activity.getSharedPreferences("update_notice",0);}
 void resume(){resumed=true;if(busy||closed)return;busy=true;worker.execute(()->{
  long code=0;try{
   boolean preview=false;
   try{Bundle b=activity.getContentResolver().call(Uri.parse("content://com.magdi.auto.support.identity"),"update_channel",null,null);preview=b!=null&&b.getBoolean("preview",false);}catch(RuntimeException ignored){}
   String key=preview?"preview":"stable";long now=System.currentTimeMillis(),last=prefs().getLong(key+"_checked",0);
   code=prefs().getLong(key+"_code",0);
   long ttl=prefs().getBoolean(key+"_success",false)?SIX_HOURS:15*60*1000L;
   if(now<last||now-last>=ttl){
    try{code=fetch(preview);prefs().edit().putLong(key+"_code",code).putLong(key+"_checked",now).putBoolean(key+"_success",true).apply();}
    catch(Exception e){prefs().edit().putLong(key+"_checked",now).putBoolean(key+"_success",false).apply();}
   }
  }catch(Exception ignored){}
  final long result=code;
  activity.runOnUiThread(()->{busy=false;if(closed||!resumed||activity.isFinishing()||activity.isDestroyed())return;
   boolean autoFirst=needsAuto();offered=autoFirst?-MIN_AUTO_CODE:result;boolean show=(autoFirst||result>installedCode())&&!(prefs().getLong("dismissed",0)==offered&&System.currentTimeMillis()<prefs().getLong("until",0));
   action.setText(autoFirst?(ar()?"حدّث MM Auto إلى 0.2.38 أو أحدث أولًا لتنزيل IPTV المناسب لموبايلك":"Update MM Auto to 0.2.38 or newer first for the smaller IPTV download"):(ar()?"تحديث IPTV — عبر MM Auto 0.2.38 أو أحدث":"Update IPTV — via MM Auto 0.2.38 or newer"));row.setVisibility(show?View.VISIBLE:View.GONE);
  });
 });}
 void pause(){resumed=false;row.setVisibility(View.GONE);}
 void close(){closed=true;worker.shutdownNow();}
 static Intent autoIntent(){return autoIntent(false);} static Intent autoIntent(boolean autoFirst){return new Intent().setComponent(new ComponentName("com.magdi.auto","com.magdi.auto.MainActivity"))
  .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP).putExtra("update_target",autoFirst?"auto":TARGET);}
 static void open(Activity a){
  try{
   boolean autoFirst;try{autoFirst=needsAuto(a.getPackageManager().getPackageInfo("com.magdi.auto",0).getLongVersionCode());}catch(android.content.pm.PackageManager.NameNotFoundException e){autoFirst=true;}
   a.startActivity(autoIntent(autoFirst));
  }
  catch(ActivityNotFoundException|SecurityException missing){try{a.startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(LANDING)));}catch(ActivityNotFoundException ignored){Toast.makeText(a,LANDING,Toast.LENGTH_LONG).show();}}
 }
 static long select(JSONArray releases,boolean preview)throws JSONException{
  long best=0;
  for(int i=0;i<releases.length();i++){JSONObject r=releases.optJSONObject(i);if(r==null||r.optBoolean("draft")||(!preview&&r.optBoolean("prerelease")))continue;
   Matcher m=Pattern.compile("<!--\\s*mm-version-code:\\s*([1-9][0-9]{0,9})\\s*-->").matcher(r.optString("body"));
   if(!m.find())continue;long code=Long.parseLong(m.group(1));JSONArray assets=r.optJSONArray("assets");if(assets==null)continue;
   for(int j=0;j<assets.length();j++){JSONObject asset=assets.optJSONObject(j);if(asset!=null&&ASSET.equals(asset.optString("name"))&&asset.optLong("size")>0){best=Math.max(best,code);break;}}
  }return best;
 }
 private static long fetch(boolean preview)throws Exception{
  URL url=new URL("https://api.github.com/repos/moustafamagdi/"+REPO+"/releases"+(preview?"?per_page=30":"/latest"));
  HttpURLConnection c=(HttpURLConnection)url.openConnection();c.setConnectTimeout(5000);c.setReadTimeout(5000);c.setInstanceFollowRedirects(false);
  c.setRequestProperty("Accept","application/vnd.github+json");c.setRequestProperty("User-Agent","MM-update-notice");
  try{if(c.getResponseCode()!=200)throw new IOException("Release check unavailable");
   try(InputStream in=c.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){
    byte[] buffer=new byte[8192];int n;long deadline=android.os.SystemClock.elapsedRealtime()+10000;
    while((n=in.read(buffer))!=-1){if(Thread.currentThread().isInterrupted()||out.size()+n>1024*1024||android.os.SystemClock.elapsedRealtime()>deadline)throw new IOException("Check limit");out.write(buffer,0,n);}
    String json=out.toString("UTF-8");return select(preview?new JSONArray(json):new JSONArray().put(new JSONObject(json)),preview);
   }
  }finally{c.disconnect();}
 }
}
