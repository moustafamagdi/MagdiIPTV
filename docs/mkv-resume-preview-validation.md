# MM IPTV 0.1.69-preview — MKV resume validation

Stable release v0.1.68 remains unchanged. This preview uses versionCode 78.

Online MKV now uses the existing LibVLC surface already used for AVI. MP4, HLS,
TS and offline playback retain their engines. URL resolution still requires an
opaque local token and the current native playback lease; only AVI/MKV paths
are accepted. No account, download, background-audio preference or signing-key
changes are included.

Start from beginning is visible during loading, buffering, seeking and recovery,
as well as failure. The phone action is outside More controls. The native surface
has the same action in Arabic and English, including while resume is covered.
It remains hidden for live channels and normal playback.

Each attachment assigns a pending seek once. Repeated metadata events no longer
reissue it or reapply a completed resume. Attachment reset events cannot replace
the pending target before it is assigned. The existing 45-second attempt allows
one retry, then reports failure; metadata updates do not extend that deadline.

Validation on 2026-12-06:

- The two specifically reported titles were located on the authorized provider;
  both are MKV. Initial and 100 MiB byte ranges returned HTTP 206 and actual data.
- FFmpeg independently sought to 983 seconds and decoded three seconds of video
  from each title without errors.
- Hidden desktop LibVLC playback started both titles and advanced after seeking
  to 983 seconds: 985.022 and 985.236 seconds were observed. This tests the actual
  provider files with LibVLC, not the Android surface or audible output.
- 203 Android unit tests passed, including MKV token/lease validation. Release
  compilation and lint passed.
- 16 JavaScript seek, restart-availability and background-video tests passed.
  AVI adapter and saved-account-picker regression checks also passed.
- Five signed ABI/universal artifacts are checked for package, increasing version,
  existing certificate, minimum SDK 30, native libraries and absence of account seed.

No phone was connected over ADB during this run. Android Auto visual/touch and
real-device MKV background/audio behavior still require preview-user validation.
Provider credentials and media URLs are excluded from source and release artifacts.
