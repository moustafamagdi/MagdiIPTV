# MM IPTV 0.1.70

<!-- mm-version-code: 80 -->

Official update / تحديث رسمي

- Improved AVI/MKV movie and episode playback, saved-position resume and seeking.
- Fixed silent subsequent movies/episodes caused by temporary resume mute surviving a player change.
- Start from beginning remains available while waiting for playback or a seek.
- Preserves accounts, downloads, saved positions, explicit mute and background-audio preferences.

تحسين تشغيل واستكمال الأفلام والحلقات، وإصلاح اختفاء الصوت عند الانتقال للمحتوى التالي. زر «ابدأ من البداية» متاح أثناء الانتظار، مع الحفاظ على الحسابات والتنزيلات ومكان المشاهدة.

Update **MM Auto to 0.2.38 or newer first**, then check for IPTV updates. MM Auto selects the smaller APK matching your phone. The universal APK is a larger manual fallback.

The playback fixes passed automated regression checks and Android unit tests in the preview. This release removes the preview label and increases versionCode for upgrades from both stable and preview installations.
