# AVI playback preview

MM IPTV 0.1.66-preview / versionCode 74 adds an AVI-only LibVLC 3.7.8 player.
Other containers retain their existing playback engines. No account/download
migration is performed. AVI downloads/offline playback are not enabled by this change.

The car still owns playback. The phone sends the existing controller commands.
The bridge accepts only an opaque registered AVI token for the active connection
and request. Provider URLs remain native; callbacks are checked by selection token
and connection/request before reaching the existing history/controller state machine.

The native AVI clock is coarser than HTML video. Seek confirmation allows a five-second
window only for that adapter, while still requiring advancing time and rendered frames
when visible. Ordinary HTML playback keeps its existing two-second window.

LibVLC is an unmodified LGPL-2.1-or-later dependency. License/attribution are included
in the app's existing third-party licenses page. Source and build instructions:
https://code.videolan.org/videolan/libvlcjni
Published Java sources and artifacts:
https://repo.maven.apache.org/maven2/org/videolan/android/libvlc-all/3.7.8/
Rebuild with Gradle and a replacement library dependency to replace the LGPL component.
The default APK retains all dependency ABIs. `-PaviTestAbi=arm64-v8a` is optional for
local physical-phone testing only; do not use it for the universal release artifact.

Validation is recorded separately. This preview does not guarantee all AVI codecs,
provider implementations, or Android devices. No stable release is changed.
