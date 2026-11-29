package com.magdi.iptv;
import android.app.DownloadManager;
import android.database.Cursor;
import org.json.*;
import java.util.*;
/** Called under OfflineLibrary.LOCK. Counts this app's existing requests without cancelling them. */
final class OfflineBudget {
 static final int LIMIT=4;
 private int remaining;
 OfflineBudget(DownloadManager manager,JSONObject data)throws JSONException{
  Set<Long> ids=new HashSet<>();
  for(Iterator<String> it=data.keys();it.hasNext();){JSONObject row=data.getJSONObject(it.next());
   if(row.has("download")&&!row.has("segments")&&!"ready".equals(row.optString("state")))ids.add(row.getLong("download"));
   JSONArray segments=row.optJSONArray("segments");if(segments!=null)for(int i=0;i<segments.length();i++){JSONObject p=segments.getJSONObject(i);if(p.has("download")&&!p.optBoolean("ready"))ids.add(p.getLong("download"));}
  }
  List<Long> list=new ArrayList<>(ids);int active=0;
  try{for(int from=0;from<list.size();from+=100){
   long[] batch=new long[Math.min(100,list.size()-from)];for(int i=0;i<batch.length;i++)batch[i]=list.get(from+i);
   try(Cursor c=manager.query(new DownloadManager.Query().setFilterById(batch))){if(c==null){remaining=0;return;}while(c.moveToNext()){int status=c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));if(status!=DownloadManager.STATUS_SUCCESSFUL&&status!=DownloadManager.STATUS_FAILED)active++;}}
  }}catch(RuntimeException unavailable){remaining=0;return;}
  remaining=Math.max(0,LIMIT-active);
 }
 boolean take(){if(remaining==0)return false;remaining--;return true;}
}
