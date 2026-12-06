# MM IPTV 0.1.69-preview

<!-- mm-version-code: 78 -->

Experimental update. Stable v0.1.68 is unchanged.

- Improved online MKV playback and seeking using the integrated player.
- Start from beginning is available while waiting, on phone and car, in Arabic and English.
- Prevent repeated saved-position seeks when video metadata changes; failed seeks stop after one retry.
- Existing accounts, downloads and background-audio settings are preserved.

نسخة تجريبية لتحسين تشغيل واستكمال ملفات MKV. زر «ابدأ من البداية» متاح أثناء الانتظار على الهاتف والعربية، مع منع تكرار طلب الاستكمال. النسخة المستقرة لم تتغير.

Update **MM Auto to 0.2.38 or newer first**, enable experimental releases, then check for IPTV updates. MM Auto selects the smaller APK matching your phone. The universal APK is a larger manual fallback.

The two reported MKV files passed desktop decoding and LibVLC seek checks. Android unit and JavaScript regression tests passed. Car/device confirmation is still required.
