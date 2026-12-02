package com.magdi.iptv;
/** Bounded grace for a requested start or temporary buffering, never an autoplay command. */
final class PlaybackLease {
 static final long GRACE_MS=60000;
 private long deadline;
 void prepare(long now){deadline=now+GRACE_MS;}
 void playing(){deadline=0;}
 void waiting(long now){if(deadline==0)prepare(now);}
 long remaining(long now){return Math.max(0,deadline-now);}
 boolean holding(long now){return deadline>now;}
 boolean expired(long now){return deadline!=0&&deadline<=now;}
}
