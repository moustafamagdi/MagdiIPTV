# Native audio handoff validation — 0.1.70-preview

## Finding
The latest volunteer report inspected on 2026-12-06 arrived at 11:21:43 UTC
(14:21:43 Riyadh), from 0.1.69-preview. It repeatedly reports native playback
with muted=true while playing. Reports do not prove audible output or record
all transitions; this supports, but alone does not prove, the cause below.

## Reproduction and fix
The HTML video is temporarily muted before a saved-position resume. When the
native AVI/MKV adapter is active, its muted setter previously changed only the
native state and sent a native command. Completing resume unmuted LibVLC but
left the underlying HTML video muted. After teardown the getter exposed that
stale HTML value, which the next native selection inherited.

The regression failed before the fix with `true !== false` at the assertion
that stopping native playback must not resurrect temporary resume mute.
The fix forwards mute writes to the original HTML property as well as native
playback. This preserves explicit user mute instead of unconditionally forcing
sound on every new selection. It does not alter audio focus, resume timing,
account storage, downloads, or background playback policy.

## Checks
- AVI adapter executable regression: three repeated native handoffs, HTML
  restoration, explicit mute, cancelled resume, stale events and seek controls.
- 32 JavaScript checks for MKV resume, bounded seek recovery and background
  video health passed.
- No ADB device connected; audible phone/car validation remains pending.
- Android: 203 unit tests passed; backend check, release lint and signed ABI build passed. All five APKs passed package, version, signature, ABI and private-seed checks.
