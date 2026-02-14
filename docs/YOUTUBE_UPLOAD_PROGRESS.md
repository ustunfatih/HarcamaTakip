# YouTube Upload Progress + Reliable Resume (No False Skips)

If uploads for long videos (like 7h+) are being skipped incorrectly, the usual root cause is stale local resume state.

This repo includes `scripts/upload_youtube_manifest.py`, which fixes that by:

- showing a per-video progress bar during upload,
- storing resume state by a stable row key,
- verifying stored YouTube `video_id` still exists before skipping (`--resume-latest`).

## Why your previous command failed

You ran the command from a video folder (`/Volumes/Mini/chronoflow videos/...`), so relative path `scripts/upload_youtube_manifest.py` did not exist there.

## Recommended fix (run from anywhere)

Use the wrapper script below; it resolves absolute repo paths automatically:

```bash
bash /Volumes/Mini/XCode/ChronoFlow/scripts/run_ocean_retry_upload.sh
```

## Direct command (if you are in repo root)

```bash
cd /Volumes/Mini/XCode/ChronoFlow
python3 scripts/upload_youtube_manifest.py \
  --manifest automation/output/ocean_manifest_valid.csv \
  --client-secret automation/.secrets/client_secret.json \
  --token-path automation/.secrets/token_work_channel.json \
  --state-path automation/.secrets/ocean_upload_state.json \
  --resume-latest \
  --start-row 32
```

Use `--start-row 32` when retrying the last 4 videos (7h, 7h30, 8h, 10h).

## Script behavior

- Prints a live progress bar for each file via resumable chunks.
- Uploads title/description/tags/privacy from manifest.
- Uploads thumbnail if `thumbnail_path` exists.
- Saves success state only after upload returns a valid YouTube `video_id`.
- On resume, only skips rows whose saved `video_id` still exists on YouTube.

## Notes

- Keep `privacy_status` in manifest set to `unlisted`.
- If quota is exceeded, rerun the same command after quota reset; resume is safe.
- If your shell does not have `python`, use `python3` (or your venv interpreter path like `./.venv/bin/python`).
