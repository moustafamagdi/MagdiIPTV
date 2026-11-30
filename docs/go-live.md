# Go Live — 0.1.56

Live channels expose a compact Arabic/English Go Live action on the car player
and phone controller. Pause/resume retains its existing behavior; only the
explicit action requests the latest available live point. Movies, episodes and
offline items do not expose the action.

HLS uses the engine's live sync position when buffered; otherwise the existing
play path reconnects. Native live streams use the latest seekable range with a
three-second safety margin. TS reconnects in its current format because a paused
fetch/buffer is not proof of a fresh live edge. The existing TS buffering fix is
unchanged. A LIVE badge means playing near the available edge, not zero latency
relative to the broadcaster.

Phone commands require a fresh live selection, capability, connection epoch and
request. The car additionally checks its active media lease before executing.
Reconnect uses the existing playback lifecycle and cancellation guards. No data
migration or preference changes are involved.

Validation: node tests/live-edge.cjs covers policy, stale leases, phone dispatch,
safe seek and reconnect. Android CarControllerTest covers live-only commands and
obsolete requests. Run tests/offline-controls.cjs before tests/go-live-ui.cjs to
generate its self-contained fixture; the latter uses headless Edge with
MM_PLAYWRIGHT_MODULE pointing to playwright-core. UI checks cover car fullscreen,
phone command dispatch, live badge, VOD hiding and Arabic/English overflow.
These are local tests, not a physical vehicle or incoming-call certification.
