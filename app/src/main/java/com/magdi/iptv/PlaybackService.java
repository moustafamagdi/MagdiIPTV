package com.magdi.iptv;

import android.app.*;
import android.content.*;

import android.os.IBinder;
import java.util.*;

/** Keeps an already-playing WebView alive while its host is temporarily covered. */
public final class PlaybackService extends Service {
 // WebView owns audio focus and its media session. This service only keeps the
 // process foreground; requesting another focus owner can pause WebView itself.
 private static final Map<PlayerView,PlaybackLease> players=new WeakHashMap<>();
 private static boolean requested;
 private static final android.os.Handler expiry=new android.os.Handler(android.os.Looper.getMainLooper());
 private static long retryAfter;
 static boolean active(){return foreground;}
 private static boolean foreground;
 static void prepare(PlayerView view){
  if(!view.isCarView())return;
  PlaybackLease lease=players.get(view);if(lease==null){lease=new PlaybackLease();players.put(view,lease);}
  lease.prepare(android.os.SystemClock.elapsedRealtime());scheduleExpiry(view,lease);ensure(view);
 }
 static void keep(PlayerView view){
  if(!view.isCarView())return;
  PlaybackLease lease=players.get(view);if(lease==null){lease=new PlaybackLease();players.put(view,lease);}
  lease.playing();ensure(view);
 }
 static void waiting(PlayerView view){PlaybackLease lease=players.get(view);if(lease==null)return;lease.waiting(android.os.SystemClock.elapsedRealtime());if(lease.expired(android.os.SystemClock.elapsedRealtime())){release(view);return;}scheduleExpiry(view,lease);ensure(view);}
 private static void scheduleExpiry(PlayerView view,PlaybackLease lease){
  expiry.removeCallbacksAndMessages(view);
  expiry.postAtTime(()->{if(players.get(view)==lease&&lease.expired(android.os.SystemClock.elapsedRealtime())){Diagnostics.event("Playback service state=grace-expired");release(view);}},view,android.os.SystemClock.uptimeMillis()+lease.remaining(android.os.SystemClock.elapsedRealtime()));
 }
 private static void ensure(PlayerView view){
  if(requested||android.os.SystemClock.elapsedRealtime()<retryAfter)return;
  requested=true;
  try{view.getContext().startForegroundService(new Intent(view.getContext(),PlaybackService.class));Diagnostics.event("Playback service state=requested");}
  catch(RuntimeException e){requested=false;retryAfter=android.os.SystemClock.elapsedRealtime()+10000;Diagnostics.event("Background service unavailable: "+e.getClass().getSimpleName());PowerDiagnostics.snapshot(view.getContext());}
 }
 static void idle(PlayerView view){PlaybackLease lease=players.get(view);if(lease!=null&&lease.holding(android.os.SystemClock.elapsedRealtime()))return;release(view);}
 static void release(PlayerView view){expiry.removeCallbacksAndMessages(view);if(players.remove(view)==null||!players.isEmpty())return;requested=false;view.getContext().stopService(new Intent(view.getContext(),PlaybackService.class));}
 public IBinder onBind(Intent intent){return null;}
 public int onStartCommand(Intent intent,int flags,int id){
  boolean ar=getResources().getConfiguration().getLocales().get(0).getLanguage().equals("ar");
  NotificationManager manager=getSystemService(NotificationManager.class);
  manager.createNotificationChannel(new NotificationChannel("playback","MM IPTV playback",NotificationManager.IMPORTANCE_LOW));
  PendingIntent open=PendingIntent.getActivity(this,0,new Intent(this,MainActivity.class),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
  PendingIntent stop=PendingIntent.getService(this,1,new Intent(this,PlaybackService.class).setAction("stop"),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
  Notification notification=new Notification.Builder(this,"playback").setSmallIcon(R.drawable.ic_iptv).setContentTitle("MM IPTV").setContentText(ar?"الصوت يعمل في الخلفية":"Background audio playing").setContentIntent(open).setOngoing(true).addAction(new Notification.Action.Builder(null,ar?"إيقاف":"Stop",stop).build()).build();
  try{startForeground(108,notification,android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);foreground=true;Diagnostics.event("Playback service state=foreground");}
  catch(RuntimeException denied){requested=false;foreground=false;retryAfter=android.os.SystemClock.elapsedRealtime()+10000;Diagnostics.event("Background service unavailable: "+denied.getClass().getSimpleName());PowerDiagnostics.snapshot(this);stopSelf();return START_NOT_STICKY;}
  if(intent!=null&&"stop".equals(intent.getAction())){stopPlayback();return START_NOT_STICKY;}
  if(players.isEmpty()){stopSelf();return START_NOT_STICKY;}
  Diagnostics.event("Background keep-alive active; audio focus remains with WebView");
  return START_NOT_STICKY;
 }
 private void stopPlayback(){for(PlayerView view:new ArrayList<>(players.keySet()))if(view!=null)view.pauseMedia();CarPlaybackSession.stopDetached();stopSelf();}
 public void onDestroy(){requested=false;foreground=false;Diagnostics.event("Playback service state=stopped");Diagnostics.event("Background audio service stopped");super.onDestroy();}
}
