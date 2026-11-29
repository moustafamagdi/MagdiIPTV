package com.magdi.iptv;
public final class MainActivity extends android.app.Activity {
 private UpdateNotice updateNotice;
 private PlayerView page;
 public void onBackPressed(){if(page==null||!page.handleBack())super.onBackPressed();}
 public void onCreate(android.os.Bundle b) { super.onCreate(b); page=new PlayerView(this); android.widget.LinearLayout root=new android.widget.LinearLayout(this);root.setOrientation(android.widget.LinearLayout.VERTICAL);updateNotice=new UpdateNotice(this,root);root.addView(page,new android.widget.LinearLayout.LayoutParams(-1,0,1));setContentView(root);
 root.setOnApplyWindowInsetsListener((v,insets)->{android.graphics.Insets bars=insets.getInsets(android.view.WindowInsets.Type.systemBars());v.setPadding(bars.left,bars.top,bars.right,bars.bottom);return insets;});
 if(android.os.Build.VERSION.SDK_INT>=33&&checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)!=android.content.pm.PackageManager.PERMISSION_GRANTED)requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},108); }
 protected void onPause(){if(updateNotice!=null)updateNotice.pause(); if(page!=null)page.pause(); super.onPause(); }
 protected void onResume(){super.onResume();if(page!=null)page.resume();if(updateNotice!=null)updateNotice.resume();}
 protected void onDestroy(){if(updateNotice!=null)updateNotice.close();if(page!=null)page.close();super.onDestroy();}
 @Override public void onWindowFocusChanged(boolean focused){super.onWindowFocusChanged(focused);if(focused)SupportNotice.show(this,null);}
}
