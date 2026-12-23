package com.magdi.iptv;

import android.content.*;
import android.database.ContentObserver;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.widget.*;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;

/** Attached only to the projected car host. Navigation text never enters the web document. */
final class CarPanel extends FrameLayout {
 private static final Uri URI=Uri.parse("content://com.magdi.auto.carfeed/current");
 private static final ExecutorService IO=Executors.newSingleThreadExecutor();
 private final Handler main=new Handler(Looper.getMainLooper());
 private final TextView banner;
 private final PlayerView player;
 private final GestureDetector gestures;
 private boolean listening,enabled;
 private int generation,step=10;
 private final Runnable refresh=this::read;
 private final ContentObserver observer=new ContentObserver(main){
  @Override public void onChange(boolean self){read();}
 };
 CarPanel(PlayerView page){
  super(page.getContext());
  player=page;addView(page,new LayoutParams(-1,-1));
  banner=new TextView(getContext());
  banner.setTextSize(16);banner.setTextColor(0xffffffff);banner.setMaxLines(2);
  banner.setEllipsize(android.text.TextUtils.TruncateAt.END);
  banner.setGravity(Gravity.CENTER);banner.setPadding(dp(14),dp(7),dp(14),dp(7));
  banner.setMaxWidth(dp(420));banner.setVisibility(GONE);
  GradientDrawable bg=new GradientDrawable();bg.setColor(0xf0055046);bg.setCornerRadius(dp(12));
  banner.setBackground(bg);
  LayoutParams lp=new LayoutParams(-2,-2,Gravity.TOP|Gravity.CENTER_HORIZONTAL);
  lp.setMargins(dp(60),dp(8),dp(60),0);addView(banner,lp);
  gestures=new GestureDetector(getContext(),new GestureDetector.SimpleOnGestureListener(){
   @Override public boolean onDown(MotionEvent e){return true;}
   @Override public boolean onDoubleTap(MotionEvent e){
    if(enabled&&e.getY()>dp(65)&&e.getY()<getHeight()-dp(65))
     player.doubleSeek(e.getX()<getWidth()/2f?-step:step);
    return false;
   }
  });
 }
 private int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
 @Override public boolean dispatchTouchEvent(MotionEvent e){
  if(enabled)gestures.onTouchEvent(e);
  return super.dispatchTouchEvent(e);
 }
 @Override protected void onAttachedToWindow(){
  super.onAttachedToWindow();
  try{getContext().getContentResolver().registerContentObserver(URI,false,observer);listening=true;}
  catch(RuntimeException ignored){}
  read();
 }
 private void read(){
  if(!isAttachedToWindow())return;
  int ticket=++generation;
  Context app=getContext().getApplicationContext();
  main.removeCallbacks(refresh);
  IO.execute(()->{
   Bundle result=null;
   try{
    if(SharedSupportIdentity.trusted(app.getPackageManager(),"com.magdi.auto"))
     result=app.getContentResolver().call(URI,"current",null,null);
   }catch(RuntimeException ignored){}
   Bundle data=result==null?Bundle.EMPTY:result;
   main.post(()->{
    if(ticket!=generation||!isAttachedToWindow())return;
    int n=data.getInt("step",10);
    step=n==5||n==15||n==30?n:10;
    enabled=data.getBoolean("gesture",false);
    String s=data.getString("instruction","");
    banner.setText(s);banner.setVisibility(s.isEmpty()?GONE:VISIBLE);
    if(!s.isEmpty())main.postDelayed(refresh,15000);
   });
  });
 }
 @Override protected void onDetachedFromWindow(){
  generation++;main.removeCallbacks(refresh);
  if(listening)getContext().getContentResolver().unregisterContentObserver(observer);
  listening=false;enabled=false;banner.setText("");banner.setVisibility(GONE);
  super.onDetachedFromWindow();
 }
}
