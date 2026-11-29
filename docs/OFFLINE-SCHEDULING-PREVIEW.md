# Offline scheduling preview 0.1.51

This preview changes only offline scheduling and responsiveness. Account encryption, HTTP consent, online HLS token lifetime, playback preferences and the diagnostics database are unchanged.

- Four outstanding DownloadManager requests globally across owned direct files, manifests and HLS segments. Pending and network-paused transfers consume a slot.
- Existing requests above the cap are preserved and drain naturally; no existing download is cancelled to enforce the new limit.
- Queued titles persist in the existing index. Library reconciliation and completion broadcasts fill free slots, oldest titles first.
- Completion callbacks share one worker. Unchanged index snapshots are not committed again; completed HLS playlists are not rewritten on every list.
- Offline play resolves on a separate worker and rechecks car connection/request ownership before replying. Ready-file and range reads use committed snapshots without the reconciliation lock.
- Android still controls actual transfer scheduling; this is an application submission limit.

Validation includes mixed direct/HLS budgets, season queue restoration, legacy requests above the cap, paused/background regressions, and ready playback while the reconciliation lock is held. Phone/head-unit validation is pending; do not treat this as a measured performance claim.
