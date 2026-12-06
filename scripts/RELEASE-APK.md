# Release APK

Build and sign using the existing release key, then run:

    ./scripts/Stage-Release.ps1 -SignedApk <signed-apk> -SdkPath <android-sdk>

The script checks the package and signer, stages `MM-IPTV.apk`, and reads the versionCode from the APK. Supply `-DraftTag vX.Y.Z` to upload the verified file to an existing empty draft using authenticated GitHub CLI. The asset is uploaded without a display label. The release body contains `<!-- mm-version-code: <code> -->`, read by MM Auto 0.2.17 and newer. Review the draft before publishing. GitHub adds the source archives.

Use a version tag such as `v1.2.3` or `v1.2.3-rc.1`. Older MM Auto builds only recognize versioned filenames. Distribute an MM Auto build with fixed-name support to users before switching their feeds, or provide its APK for a manual upgrade.

## Architecture-specific releases (MM Auto 0.2.38+)

Build with `:app:assembleRelease -PreleaseAbis`, using the existing signing key.
Run `scripts/Stage-AbiRelease.ps1 -SdkPath <sdk> -OutputDirectory <release-dir>`.
Upload all five verified APKs to the same draft release before publishing:
`MM-IPTV.apk` (universal) plus `MM-IPTV-arm64-v8a.apk`,
`MM-IPTV-armeabi-v7a.apk`, `MM-IPTV-x86.apk`, `MM-IPTV-x86_64.apk`.
All are standalone installable APKs, not Android split-install bundles; all share
one versionName/versionCode and signer. Keep exactly one mm-version-code marker.

MM Auto selects the first available ABI in Android's SUPPORTED_ABIS order, then
falls back to the universal artifact. Publish MM Auto first and tell users of older
MM Auto to update it before IPTV: those clients cannot select ABI assets and their
100 MiB download ceiling rejects the large universal AVI package. Android 11+
support remains unchanged, including 32-bit ARM. Never remove the universal fallback.
