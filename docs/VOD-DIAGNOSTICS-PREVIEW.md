# VOD diagnostics preview (0.1.65-preview)

The additional bounded diagnostics now join the automatic support report under the existing reporting preference. Updating the app is required; previous reports cannot gain missing measurements retroactively. Manual detailed export remains available but is not required for these measurements.

- Playback failure/seek snapshots: reason, content category and container hint, engine, attempt, readiness, frame count and media error.
- Initial and range requests: HTTP status/header wait, first-byte delay, terminal observed bytes, elapsed time, read/close outcome and range validation.
- A random per-process session scopes request IDs and playback leases. A request ID joins headers/body; a lease joins its playback selection. No URLs, provider addresses, titles, stream IDs or credentials are added.
- First-byte timing starts after response preparation, separately from header wait. Bytes read or HTTP 206 do not prove decoding, audible sound or that playback continues. Normal stop/seek can close requests. Missing rows can reflect existing 256-event retention, 128-event/24 KB upload caps, or incomplete delivery. Never infer successful recovery from missing data.
- Ingestion accepts the closed vocabulary before this APK is published. The dashboard report details display correlated requests and playback snapshots in Arabic and English. Existing schema-1 reports remain supported; no database migration is needed.
- Existing account/download storage, playback ordering, background audio settings and opt-out choices remain unchanged.
- Build with the existing release certificate, no personal account seed. Release asset MM-IPTV.apk, version code 73, GitHub prerelease. Stable stays 0.1.63.
