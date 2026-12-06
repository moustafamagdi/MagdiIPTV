# AVI preview validation — 2026-12-06

Physical Samsung SM-S948B, Android 17 / API 37, connected Desktop Head Unit kept minimized.
Network: Samsung per-app mobile-data preference; Wi-Fi retained for wireless debugging.
Existing account and download storage was preserved. Tests used the same authorized AVI
sample that failed in WebView with media error 4 (H.264/avc1 1912×1072, AAC 5.1, 5482s).
No subscription values, URLs, or content titles are included here.

- Native AVI displayed an actual decoded picture on the car virtual display.
- Frame count and playback clock advanced continuously across several minutes of checks.
- Jump to 1000s: seek completed at the native coarse clock tick near 1002.4s with new frames.
- Pause remained at 1014.423s for 10 seconds; paused seek to 1200s stayed paused;
  Play continued at 1204.626s with advancing decoded frames.
- Android Auto launcher covered the player: host visible=false, clock advanced
  1347.127 → 1356.127s and frames 4435 → 4651 without a media error.
- Reopening the saved AVI restored the stored position; resume cover and mute remained
  active during setup and cleared after seek confirmation. Native seek-complete was logged.
- Switching to MP4 restored HTML playback: ready=4, native AVI inactive, frames=140,
  time=1556.788s, no pending seek.
- All 201 Android unit tests passed. AVI adapter test passed. Eleven focused JavaScript
  seek/background regression checks passed. Release build and vital lint passed.

Limits: this AVI required approximately 25 seconds to initialize in the final observed
startup. Device media volume stayed at zero for the office test: decoded video/background
progress was verified, audible sound was not. This is not a test of every AVI codec,
provider, device, or a real interrupted phone call. Offline AVI remains unsupported.

Artifact: universal signed 0.1.66-preview, versionCode 74. Stable v0.1.63 untouched.
The local debug test package was replaced by the signed preview package after verification.
