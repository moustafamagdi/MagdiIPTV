package com.magdi.iptv;
import android.content.Context;
import java.util.*;
import java.util.concurrent.Executors;
/** Coalesces completion broadcasts onto one worker instead of one thread/scan per segment. */
final class OfflineRefresh {
 private static final java.util.concurrent.ExecutorService worker=Executors.newSingleThreadExecutor();
 private static final List<Runnable> waiting=new ArrayList<>();
 private static boolean scheduled;
 static synchronized void request(Context context,Runnable finish){
  waiting.add(finish);if(scheduled)return;scheduled=true;Context app=context.getApplicationContext();
  worker.execute(()->{
   while(true){List<Runnable> batch;synchronized(OfflineRefresh.class){batch=new ArrayList<>(waiting);waiting.clear();}
    try{new OfflineLibrary(app).list();}catch(Exception ignored){}
    finally{for(Runnable done:batch)done.run();}
    synchronized(OfflineRefresh.class){if(waiting.isEmpty()){scheduled=false;return;}}
   }
  });
 }
}
