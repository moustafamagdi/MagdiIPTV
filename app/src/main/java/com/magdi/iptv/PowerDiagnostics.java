package com.magdi.iptv;
import android.app.*;
import android.content.*;
import android.os.*;
/** Numeric/boolean state only; no exit descriptions, traces or other apps. */
final class PowerDiagnostics {
 private static String last="";
 static void init(Context context){
  Context app=context.getApplicationContext();
  IntentFilter filter=new IntentFilter(PowerManager.ACTION_POWER_SAVE_MODE_CHANGED);
  filter.addAction(Intent.ACTION_BATTERY_LOW);filter.addAction(Intent.ACTION_BATTERY_OKAY);
  BroadcastReceiver receiver=new BroadcastReceiver(){public void onReceive(Context c,Intent i){snapshot(c);}};
  if(Build.VERSION.SDK_INT>=33)app.registerReceiver(receiver,filter,Context.RECEIVER_NOT_EXPORTED);else app.registerReceiver(receiver,filter);
  snapshot(app);
 }
 static void snapshot(Context c){try{
  PowerManager power=c.getSystemService(PowerManager.class);ActivityManager activity=c.getSystemService(ActivityManager.class);
  Intent battery=c.registerReceiver(null,new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
  int level=battery==null?-1:battery.getIntExtra(BatteryManager.EXTRA_LEVEL,-1),scale=battery==null?0:battery.getIntExtra(BatteryManager.EXTRA_SCALE,0);
  int percent=level<0||scale<=0?-1:Math.min(100,(int)(100L*level/scale));
  String value="Power state saver="+power.isPowerSaveMode()+" restricted="+activity.isBackgroundRestricted()+" exempt="+power.isIgnoringBatteryOptimizations(c.getPackageName())+" battery="+percent;
  if(!value.equals(last)){last=value;Diagnostics.event(value);}
 }catch(RuntimeException ignored){Diagnostics.event("Power state unavailable");}}
 static void previousExit(Context c){try{
  android.content.SharedPreferences prefs=c.getSharedPreferences("power-diagnostics",0);
  long seen=prefs.getLong("exit-at",0),newest=seen;
  for(ApplicationExitInfo info:c.getSystemService(ActivityManager.class).getHistoricalProcessExitReasons(c.getPackageName(),0,3)){
   if(info.getTimestamp()<=seen||!c.getPackageName().equals(info.getProcessName()))continue;
   Diagnostics.event("Process exit reason="+info.getReason()+" importance="+info.getImportance()+" at="+info.getTimestamp());newest=Math.max(newest,info.getTimestamp());
  }
  if(newest>seen)prefs.edit().putLong("exit-at",newest).apply();
 }catch(RuntimeException ignored){Diagnostics.event("Process exit unavailable");}}
 private PowerDiagnostics(){}
}
