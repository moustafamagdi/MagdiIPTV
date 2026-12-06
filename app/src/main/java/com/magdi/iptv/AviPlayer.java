package com.magdi.iptv;

import android.content.Context;
import android.media.AudioManager;
import android.os.Handler;
import android.os.Looper;
import android.view.*;
import android.widget.*;
import org.json.JSONObject;
import org.videolan.libvlc.*;
import org.videolan.libvlc.interfaces.IMedia;
import java.util.*;

/** Native AVI/MKV surface. The document still owns selection, history and controls. */
final class AviPlayer {
 interface Sink {void state(long token,JSONObject state,String event);void action(String script);}
 private final FrameLayout host,layer;private final TextureView texture;private final LinearLayout controls,side;
 private final SeekBar seek;private final TextView time;private final Button toggle,exit,fit,restart;
 private final Handler handler=new Handler(Looper.getMainLooper());private final Sink sink;private final AudioManager audio;
 private LibVLC lib;private MediaPlayer player;private Media media;private long token;private boolean ready,buffering,ended,failed,seeking,dragging,wanted,focusResume,muted,fill,full,ar;
 private int width=1,height=1;private long seekAt;
 private final Runnable hide=()->hideControls();
 private final Runnable tick=new Runnable(){public void run(){if(player==null)return;report("timeupdate");handler.postDelayed(this,500);}};
 private final AudioManager.OnAudioFocusChangeListener focus=change->{
  if(player==null)return;
  if(change==AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK){player.setVolume(muted?0:25);return;}
  if(change==AudioManager.AUDIOFOCUS_GAIN){player.setVolume(muted?0:100);if(focusResume&&wanted){focusResume=false;player.play();}return;}
  if(change==AudioManager.AUDIOFOCUS_LOSS_TRANSIENT){focusResume=wanted&&player.isPlaying();player.pause();}
  else if(change==AudioManager.AUDIOFOCUS_LOSS){focusResume=false;wanted=false;player.pause();}
 };
 AviPlayer(FrameLayout host,Sink sink){
  this.host=host;this.sink=sink;Context c=host.getContext();audio=c.getSystemService(AudioManager.class);
  layer=new FrameLayout(c);layer.setBackgroundColor(0xff000000);layer.setVisibility(View.GONE);host.addView(layer);
  texture=new TextureView(c);layer.addView(texture,new FrameLayout.LayoutParams(-1,-1));texture.setOnClickListener(v->showControls());
  controls=new LinearLayout(c);controls.setOrientation(LinearLayout.VERTICAL);controls.setPadding(dp(10),dp(6),dp(10),dp(6));controls.setBackgroundColor(0xa0091622);
  FrameLayout.LayoutParams bottom=new FrameLayout.LayoutParams(-1,-2,Gravity.BOTTOM);layer.addView(controls,bottom);
  seek=new SeekBar(c);seek.setMax(10000);controls.addView(seek,new LinearLayout.LayoutParams(-1,dp(42)));
  LinearLayout row=new LinearLayout(c);row.setGravity(Gravity.CENTER_VERTICAL);controls.addView(row);
  button(row,"−10",()->sink.action("seekBy(-10)"));toggle=button(row,"▶",()->sink.action("v.paused?resume():pause()"));button(row,"+10",()->sink.action("seekBy(10)"));
  time=new TextView(c);time.setTextColor(-1);time.setTextSize(13);row.addView(time,new LinearLayout.LayoutParams(0,-2,1));
  side=new LinearLayout(c);side.setOrientation(LinearLayout.VERTICAL);FrameLayout.LayoutParams left=new FrameLayout.LayoutParams(-2,-2,Gravity.LEFT|Gravity.CENTER_VERTICAL);layer.addView(side,left);
  exit=button(side,"×",()->sink.action("toggleFullscreen()"));fit=button(side,"Fit / Fill",()->sink.action("toggleVideoFill()"));
  restart=new Button(c);restart.setText("Start from beginning");restart.setTextColor(-1);restart.setBackgroundColor(0xff1b5048);restart.setVisibility(View.GONE);
  FrameLayout.LayoutParams restartPosition=new FrameLayout.LayoutParams(-2,dp(52),Gravity.CENTER);layer.addView(restart,restartPosition);
  restart.setOnClickListener(v->{restart.setEnabled(false);sink.action("restartFromBeginning()");});
  seek.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener(){public void onProgressChanged(SeekBar s,int p,boolean user){}public void onStartTrackingTouch(SeekBar s){dragging=true;handler.removeCallbacks(hide);}public void onStopTrackingTouch(SeekBar s){dragging=false;if(player!=null&&player.isSeekable())sink.action("seekTo("+(s.getProgress()/10000.0*player.getLength()/1000.0)+")");showControls();}});
  layer.addOnLayoutChangeListener((v,l,t,r,b,ol,ot,or,ob)->resize());
 }
 private int dp(int n){return Math.round(n*host.getResources().getDisplayMetrics().density);}
 private Button button(LinearLayout row,String label,Runnable action){Button b=new Button(host.getContext());b.setText(label);b.setTextSize(14);b.setTextColor(-1);b.setBackgroundColor(0x991b3041);LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(dp(72),dp(48));p.setMargins(dp(2),dp(2),dp(2),dp(2));row.addView(b,p);b.setOnClickListener(v->{action.run();showControls();});return b;}
 void start(long token,String url,boolean muted){
  stop();this.token=token;this.muted=muted;ready=false;buffering=false;ended=false;failed=false;seeking=false;wanted=false;width=height=1;
  lib=new LibVLC(host.getContext().getApplicationContext(),new ArrayList<>(Arrays.asList("--quiet","--network-caching=1500","--http-user-agent=VLC/3.0.18 LibVLC/3.0.18")));
  player=new MediaPlayer(lib);final MediaPlayer owner=player;
  player.setEventListener(e->{if(player!=owner)return;
   switch(e.type){
    case MediaPlayer.Event.Playing:ready=true;buffering=false;report("playing");break;
    case MediaPlayer.Event.Paused:report("pause");showControls();break;
    case MediaPlayer.Event.EndReached:ended=true;wanted=false;report("ended");showControls();break;
    case MediaPlayer.Event.EncounteredError:failed=true;wanted=false;report("error");showControls();break;
    case MediaPlayer.Event.Buffering:buffering=e.getBuffering()<100;if(buffering){if(wanted)report("waiting");}else report(wanted?"playing":"pause");break;
    case MediaPlayer.Event.LengthChanged:report("loadedmetadata");break;
   }
  });
  player.getVLCVout().setVideoView(texture);player.getVLCVout().attachViews((out,w,h,vw,vh,sn,sd)->{if(player!=owner)return;width=Math.max(1,vw);height=Math.max(1,vh);resize();});
  media=new Media(lib,android.net.Uri.parse(url));media.setHWDecoderEnabled(true,false);player.setMedia(media);player.setVolume(muted?0:100);
  layer.setVisibility(View.VISIBLE);showControls();handler.post(tick);Diagnostics.event("AVI native state=prepared");
 }
 void command(String action,JSONObject args){if(player==null)return;
  switch(action){
   case "play":wanted=true;ended=false;if(audio.requestAudioFocus(focus,AudioManager.STREAM_MUSIC,AudioManager.AUDIOFOCUS_GAIN)==AudioManager.AUDIOFOCUS_REQUEST_GRANTED)player.play();else{wanted=false;report("pause");}break;
   case "pause":wanted=false;focusResume=false;player.pause();break;
   case "seek":double seconds=args.optDouble("value",Double.NaN);if(!Double.isFinite(seconds)||seconds<0||!player.isSeekable())break;seeking=true;seekAt=Math.round(Math.min(seconds,player.getLength()/1000.0)*1000);player.setTime(seekAt,false);report("seeking");break;
   case "mute":muted=args.optBoolean("value");player.setVolume(muted?0:100);break;
   case "layout":layout(args);break;
  }
 }
 private void layout(JSONObject a){
  double viewport=a.optDouble("viewport",0);if(viewport<=0||host.getWidth()==0)return;double scale=host.getWidth()/viewport;
  int w=(int)Math.min(host.getWidth(),Math.max(0,a.optDouble("width")*scale)),h=(int)Math.min(host.getHeight(),Math.max(0,a.optDouble("height")*scale));
  int x=(int)(a.optDouble("x")*scale),y=(int)(a.optDouble("y")*scale);
  FrameLayout.LayoutParams p=new FrameLayout.LayoutParams(Math.max(1,w),Math.max(1,h));p.leftMargin=x;p.topMargin=y;
  FrameLayout.LayoutParams old=(FrameLayout.LayoutParams)layer.getLayoutParams();if(old==null||old.width!=p.width||old.height!=p.height||old.leftMargin!=x||old.topMargin!=y)layer.setLayoutParams(p);
  layer.setVisibility(w>0&&h>0&&y+h>0&&y<host.getHeight()&&!a.optBoolean("hidden")?View.VISIBLE:View.GONE);
  restart.setText(a.optBoolean("ar")?"ابدأ من البداية":"Start from beginning");restart.setVisibility(a.optBoolean("restart")?View.VISIBLE:View.GONE);restart.setEnabled(true);
  texture.setAlpha(a.optBoolean("covered")?0f:1f);boolean changed=fill!=a.optBoolean("fill");fill=a.optBoolean("fill");full=a.optBoolean("full");ar=a.optBoolean("ar");exit.setText(full?"×":"⛶");exit.setContentDescription(ar?"ملء الشاشة / خروج":"Fullscreen / Exit");fit.setText(ar?(fill?"كاملة":"ملء"):(fill?"Fit":"Fill"));fit.setVisibility(full?View.VISIBLE:View.GONE);if(changed)resize();
 }
 private void resize(){if(player==null||layer.getWidth()<=0||layer.getHeight()<=0)return;int w=layer.getWidth(),h=layer.getHeight();double ratio=(double)width/height;int tw=w,th=(int)(w/ratio);if((!fill&&th>h)||(fill&&th<h)){th=h;tw=(int)(h*ratio);}FrameLayout.LayoutParams p=new FrameLayout.LayoutParams(Math.max(1,tw),Math.max(1,th),Gravity.CENTER);texture.setLayoutParams(p);player.getVLCVout().setWindowSize(Math.max(1,tw),Math.max(1,th));}
 private void hideControls(){if(player!=null&&player.isPlaying()&&!dragging){controls.setVisibility(View.INVISIBLE);side.setVisibility(View.INVISIBLE);}}
 private void showControls(){controls.setVisibility(View.VISIBLE);side.setVisibility(View.VISIBLE);handler.removeCallbacks(hide);handler.postDelayed(hide,4000);}
 private static String clock(long ms){long s=Math.max(0,ms/1000);return String.format(Locale.ROOT,"%d:%02d",s/60,s%60);}
 private void report(String event){if(player==null)return;try{
  IMedia.VideoTrack track=player.getCurrentVideoTrack();if(track!=null&&track.width>0&&track.height>0&&(width!=track.width||height!=track.height)){width=track.width;height=track.height;resize();}
  long pos=Math.max(0,player.getTime()),duration=Math.max(0,player.getLength());
  if(seeking&&Math.abs(pos-seekAt)<2000){seeking=false;event="seeked";}
  IMedia.Stats stats=media==null?null:media.getStats();long frames=stats==null?0:Math.max(0,stats.displayedPictures);
  if(!dragging)seek.setProgress(duration>0?(int)(pos*10000/duration):0);seek.setEnabled(player.isSeekable()&&duration>0);toggle.setText(player.isPlaying()?"Ⅱ":"▶");time.setText(clock(pos)+" / "+clock(duration));
  sink.state(token,new JSONObject().put("time",pos/1000.0).put("duration",duration/1000.0).put("paused",!wanted||focusResume||ended||failed).put("wanted",wanted).put("ready",ready?(buffering?2:4):duration>0?1:0).put("ended",ended).put("error",failed).put("seeking",seeking).put("seekable",player.isSeekable()).put("muted",muted).put("frames",frames).put("dropped",stats==null?0:Math.max(0,stats.lostPictures)).put("width",width).put("height",height),event);
 }catch(Exception ignored){} }
 void stop(){handler.removeCallbacks(tick);handler.removeCallbacks(hide);wanted=false;focusResume=false;layer.setVisibility(View.GONE);if(player!=null){MediaPlayer p=player;player=null;p.setEventListener(null);p.stop();p.getVLCVout().detachViews();p.release();}if(media!=null){media.release();media=null;}if(lib!=null){lib.release();lib=null;}audio.abandonAudioFocus(focus);}
 void close(){stop();host.removeView(layer);}
}
