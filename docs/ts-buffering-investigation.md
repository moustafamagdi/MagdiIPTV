# TS playback continuity (0.1.55-preview)

The November 30 support sample from IPTV 0.1.54 contains repeated TS `waiting`
observations, readyState dropping to 1/2 and recovering to 4. The available TS
window is only about 57 seconds; it does not establish an exact four-minute
failure threshold or exclude provider/network/device causes. A later short HLS
session progresses normally, but is not a controlled comparison of the same stream.

The TS player previously disabled its adaptive IO stash and enabled live latency
chasing. The bundled player's live defaults chase when latency exceeds 1.5 seconds,
leaving only 0.5 seconds. That trades resilience to burst delivery for low latency.
The upstream [API documentation](https://github.com/xqq/mpegts.js/blob/master/docs/api.md)
explicitly warns that disabling the stash may stall under network jitter.

Enable the adaptive stash and disable live-edge chasing. Preserve the existing
source-buffer cleanup, engine, fallback order, playback intent and manual controls.
The tradeoff is more startup/live delay; this is not a guarantee against insufficient
throughput, bad streams, decoder problems or Android-specific failures.

## Repeatable regression

Generate synthetic media (no account or provider access):

```sh
ffmpeg -f lavfi -i testsrc2=size=320x180:rate=25 -f lavfi -i sine=frequency=440:sample_rate=48000 -t 330 -c:v libx264 -preset ultrafast -b:v 180k -maxrate 180k -bufsize 360k -g 25 -c:a aac -b:a 48k -muxrate 400k -f mpegts -y work/ts-buffer-fixture.ts
```

Set `MM_PLAYWRIGHT_MODULE` to an installed playwright-core module, then run
`node tests/ts-buffering.cjs`. Uses headless Edge and localhost only. It extracts
the actual TS configuration from `attach`, compares old/new policies for five
minutes with identical four-second bursts, checks progress beyond four minutes,
and verifies manual pause/resume. Waiting totals include startup; they measure
HTML media events, not audible output or physical Android Auto compatibility.

Also run Java unit/lint/backend checks and the existing video-health, catalog and
offline-catalog JavaScript tests. This change does not migrate stored data or
change background audio preferences. Stable 0.1.54 remains unchanged.

## Local validation, November 30

Five-minute headless comparison: previous policy accumulated 259.9 seconds of
waiting and 1,210 frames; fixed policy accumulated 5.0 seconds (including startup)
and 7,379 frames. Neither emitted an engine error. The fixed player advanced to
295 seconds and manual pause/resume passed. This intentionally bursty fixture
demonstrates the policy problem; it does not predict the user's exact improvement.
`tests/ts-vod.cjs` also passed direct/file TS playback, pause, buffered seek and
resume. 183 Android/backend tests and 35 JavaScript checks passed; release lint
and signed APK build passed. APK has no test account provisioning or known private
provider values. Package and signing certificate are unchanged; code 59,
version 0.1.55-preview. No stable release was published by this investigation.

The owner subsequently requested stable publication: 0.1.55 uses versionCode 60
so devices with preview code 59 can upgrade. Playback code is unchanged from the
tested preview; the final APK is rebuilt, signature/package checked and scanned
for test account provisioning and known private provider values.
