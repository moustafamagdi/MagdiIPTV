# Architecture package validation — 2026-12-06

MM IPTV 0.1.67 / code 76 uses unchanged playback code and LibVLC 3.7.8.
Four ABI-specific standalone APKs and a universal fallback were built and signed.
The staging script verified package/version/minSdk 30/signature and exact ABI contents.
Every native library, DEX and web asset in each variant matched the universal APK byte-for-byte.

Sizes: ARM64 60,761,819 bytes; ARM32 45,933,081; x86 56,320,449;
x86_64 68,982,578; universal 215,652,785. ARM64 download reduction ~72%.

A headless Android 36 x86_64 emulator upgraded from universal 0.1.66 to the
standalone 0.1.67 x86_64 release APK successfully (same package/signature).
The same ABI debug runtime was tested with a synthetic AVI through the real native
bridge: ready=4, increasing decoded frames; seek to ~10s, pause and resume passed.
Switching to MP4 and repeating the controls passed. No external player was needed.

The owner's physical phone was not connected during this packaging test. ARM32,
ARM64 and x86 artifacts were verified structurally; no runtime test on those three
architectures was performed in this run. Prior ARM64 AVI playback evidence remains
in avi-preview-validation.md. No account/download storage changes are included.

MM Auto 0.2.38 chooses by SUPPORTED_ABIS, retains the selected asset in its cache,
and verifies the native ABI before installation. Publish Auto first. Older MM Auto
clients must update because their 100 MiB limit rejects the universal AVI artifact.
