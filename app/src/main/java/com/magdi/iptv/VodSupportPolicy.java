package com.magdi.iptv;
import org.json.*;
import java.util.UUID;
import java.util.regex.*;

/** Structured diagnostics only. Session is random per process, never a content identifier. */
final class VodSupportPolicy {
 private static final String SESSION=UUID.randomUUID().toString();
 static JSONObject event(String text,long at)throws JSONException {
  String[][] formats={
   {"playback-detail","Playback detail state=(seek-failed|seek-retry|seek-complete|playback-failed) reason=(ok|seek-assignment|seek-timeout|buffer-timeout|startup-timeout|not-supported|play-rejected|hls-fatal|ts-fatal|media-error) content=(live|vod|episode|unknown) container=(mp4|m4v|mkv|avi|webm|ts|m3u8|mov|mpg|mpeg|wmv|flv|unknown) engine=(native|hls|ts|unknown) origin=(manual|saved|native|none) attempt=([12]) lease=([0-9]{1,13}) ready=([0-4]) frames=([0-9]{1,10}) media-code=([0-4])","state reason content container engine origin #attempt #lease #ready #frames #mediaCode"},
   {"stream-request","Range request id=([0-9]{1,13}) started lease=([0-9]{1,13}) mode=(nonzero|initial)","#requestId #lease mode"},
   {"stream-response","Initial response id=([0-9]{1,13}) status=([1-5][0-9]{2}) headers-ms=([0-9]{1,13})","#requestId #code #elapsedMs"},
   {"stream-body","Range body id=([0-9]{1,13}) first-byte-ms=([0-9]{1,13})","#requestId #firstByteMs"},
   {"stream-body","Range body id=([0-9]{1,13}) outcome=(eof|read-error|closed) bytes=([0-9]{1,13}) elapsed-ms=([0-9]{1,13}) first-byte-ms=(-1|[0-9]{1,13})","#requestId state #bytes #elapsedMs #firstByteMs"},
   {"stream-check","Range check id=([0-9]{1,13}) result=(ignored|invalid|mismatch)","#requestId state"},
   {"stream-request","Range request id=([0-9]{1,13}) (connection-failed)","#requestId state"},
   {"seek-http","Range response id=([0-9]{1,13}) status=([1-5][0-9]{2}) headers-ms=([0-9]{1,13})","#requestId #code #elapsedMs"}
  };
  for(String[] f:formats){Matcher m=Pattern.compile("^"+f[1]+"$").matcher(text);if(!m.matches())continue;
   JSONObject o=new JSONObject().put("at",at).put("kind",f[0]).put("session",SESSION);String[] keys=f[2].split(" ");
   for(int i=0;i<keys.length;i++){String k=keys[i],v=m.group(i+1);if(k.startsWith("#")){long n=Long.parseLong(v);if(n>1000000000000L||("#requestId".equals(k)&&n<1)||("#frames".equals(k)&&n>1000000000L))return null;o.put(k.substring(1),n);}else o.put(k,v);}
   if("stream-request".equals(f[0])&&!o.has("state"))o.put("state","started");
   if("stream-body".equals(f[0])&&!o.has("state"))o.put("state","first-byte");
   return o;
  }return null;
 }
 private VodSupportPolicy(){}
}
