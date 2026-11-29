package com.magdi.iptv;
import org.junit.Test;import static org.junit.Assert.*;
public class ShellMetadataTest {
 @Test public void shellSourceIsDiagnosticOnly(){assertTrue(new InstallSetup.Snapshot("com.android.vending","com.android.shell",1,null).matches());assertFalse(new InstallSetup.Snapshot("com.google.android.packageinstaller","com.android.shell",1,null).matches());}
}
