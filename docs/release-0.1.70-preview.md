# MM IPTV 0.1.70-preview

<!-- mm-version-code: 79 -->

Experimental audio-handoff fix. Stable v0.1.68 is unchanged.

- Fix silent subsequent movies/episodes after saved-position resume in AVI/MKV playback.
- Synchronize temporary resume muting with the underlying HTML player so switching engines or content cannot restore stale mute state.
- Preserve explicit user mute, saved positions, accounts, downloads and background-audio preferences.

إصلاح تجريبي لاختفاء الصوت عند الانتقال بين الأفلام والحلقات بعد الاستكمال من آخر موضع. دعم AVI وMKV والتقديم والترجيع محفوظ. النسخة المستقرة لم تتغير.

Update **MM Auto to 0.2.38 or newer first**, enable experimental releases, then check for IPTV updates. MM Auto selects the smaller APK matching your phone; the universal APK is a larger manual fallback.

Validation: reproduced the stale-mute defect before the fix; regression checks cover repeated native selections, native-to-HTML transitions, explicit mute and cancelled resume. All 203 Android unit tests, 32 JavaScript checks, adapter regression, backend check and release lint/build passed. No phone was connected for an audible car test; please confirm successive movies and episodes on the car.
