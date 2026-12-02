package com.magdi.iptv;
import org.junit.Test;import static org.junit.Assert.*;
public class PlaybackLeaseTest {
 @Test public void startExpiresWithoutPlayback(){PlaybackLease l=new PlaybackLease();l.prepare(100);assertTrue(l.holding(100));assertTrue(l.expired(60100));}
 @Test public void bufferingCannotExtendDeadlineForever(){PlaybackLease l=new PlaybackLease();l.playing();l.waiting(100);l.waiting(59000);assertTrue(l.expired(60100));}
 @Test public void playbackCancelsExpiryAndNextInterruptionGetsFreshGrace(){PlaybackLease l=new PlaybackLease();l.prepare(100);l.playing();assertFalse(l.expired(90000));l.waiting(90000);assertTrue(l.holding(90001));assertTrue(l.expired(150000));}
 @Test public void explicitNewStartGetsNewDeadline(){PlaybackLease l=new PlaybackLease();l.prepare(100);l.prepare(70000);assertTrue(l.holding(70001));}
}
