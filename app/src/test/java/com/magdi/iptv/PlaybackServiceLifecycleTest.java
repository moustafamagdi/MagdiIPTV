package com.magdi.iptv;
import org.junit.*;import static org.junit.Assert.*;import org.junit.runner.RunWith;
import org.robolectric.*;import org.robolectric.annotation.Config;
@RunWith(RobolectricTestRunner.class) @Config(sdk=32,application=android.app.Application.class)
public class PlaybackServiceLifecycleTest {
 private android.app.Activity activity;private PlayerView view;
 @Before public void setup(){activity=Robolectric.buildActivity(android.app.Activity.class).setup().get();view=new PlayerView(new android.view.ContextThemeWrapper(activity,android.R.style.Theme_Material_NoActionBar));view.resume();CarController.pageReady(view);}
 @After public void cleanup(){view.close();activity.finish();}
 private boolean retained()throws Exception{java.lang.reflect.Field f=PlaybackService.class.getDeclaredField("players");f.setAccessible(true);return ((java.util.Map<?,?>)f.get(null)).containsKey(view);}
 @Test public void requestedStartSurvivesInitialIdleButExplicitStopReleases()throws Exception{PlaybackService.prepare(view);assertTrue(retained());PlaybackService.idle(view);assertTrue(retained());PlaybackService.release(view);assertFalse(retained());}
 @Test public void confirmedPlaybackThenUserPauseReleases()throws Exception{PlaybackService.prepare(view);PlaybackService.keep(view);PlaybackService.idle(view);assertFalse(retained());}
 @Test public void bufferingRetainsAnExistingSessionWithoutCreatingIdleSession()throws Exception{PlaybackService.waiting(view);assertFalse(retained());PlaybackService.keep(view);PlaybackService.waiting(view);PlaybackService.idle(view);assertTrue(retained());PlaybackService.release(view);assertFalse(retained());}
 @Test public void closeCancelsPreparedLease()throws Exception{PlaybackService.prepare(view);view.close();assertFalse(retained());}
}
