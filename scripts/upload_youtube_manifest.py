#!/usr/bin/env python3
"""Upload YouTube videos from a CSV manifest with strict resume verification.

This script is designed to prevent false "already uploaded" skips by storing a
stable per-row key and verifying saved video IDs against YouTube before skipping.
"""

from __future__ import annotations

import argparse
import csv
import hashlib
import json
import sys
from pathlib import Path
from typing import Any

from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import InstalledAppFlow
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload

SCOPES = ["https://www.googleapis.com/auth/youtube.upload"]
REQUIRED_COLUMNS = {"video_path", "title", "description", "tags", "thumbnail_path", "privacy_status"}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Upload YouTube videos from manifest CSV")
    parser.add_argument("--manifest", required=True, help="Manifest CSV path")
    parser.add_argument("--client-secret", required=True, help="OAuth client_secret.json")
    parser.add_argument("--token-path", required=True, help="OAuth token path")
    parser.add_argument("--state-path", required=True, help="Upload state JSON path")
    parser.add_argument("--start-row", type=int, default=1, help="1-indexed data row to start from")
    parser.add_argument("--resume-latest", action="store_true", help="Skip completed rows based on state")
    parser.add_argument("--strict-skip-verify", action="store_true", default=True, help="Verify video IDs before skip")
    return parser.parse_args()


def render_progress_bar(fraction: float, width: int = 30) -> str:
    safe = max(0.0, min(1.0, fraction))
    filled = int(round(safe * width))
    return "█" * filled + "-" * (width - filled)


def row_key(row: dict[str, str]) -> str:
    payload = "|".join(
        [
            str(Path(row["video_path"]).resolve()),
            row["title"].strip(),
            row.get("privacy_status", "unlisted").strip().lower(),
        ]
    )
    return hashlib.sha1(payload.encode("utf-8")).hexdigest()


def load_state(path: Path) -> dict[str, Any]:
    if not path.exists():
        return {"uploaded": {}}
    return json.loads(path.read_text(encoding="utf-8"))


def save_state(path: Path, state: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(state, indent=2, ensure_ascii=False), encoding="utf-8")


def get_credentials(client_secret_path: Path, token_path: Path) -> Credentials:
    creds = None
    if token_path.exists():
        creds = Credentials.from_authorized_user_file(str(token_path), SCOPES)
    if creds and creds.valid:
        return creds
    if creds and creds.expired and creds.refresh_token:
        creds.refresh(Request())
    else:
        flow = InstalledAppFlow.from_client_secrets_file(str(client_secret_path), SCOPES)
        creds = flow.run_local_server(port=0)
    token_path.parent.mkdir(parents=True, exist_ok=True)
    token_path.write_text(creds.to_json(), encoding="utf-8")
    return creds


def load_manifest(path: Path) -> list[dict[str, str]]:
    with path.open("r", encoding="utf-8", newline="") as handle:
        reader = csv.DictReader(handle)
        fieldnames = set(reader.fieldnames or [])
        missing = REQUIRED_COLUMNS - fieldnames
        if missing:
            raise ValueError(f"Manifest missing columns: {sorted(missing)}")
        rows = [{k: (v or "").strip() for k, v in row.items()} for row in reader]
    return rows


def parse_tags(raw: str) -> list[str]:
    if not raw:
        return []
    return [t.strip() for t in raw.split(",") if t.strip()]


def remote_video_exists(youtube: Any, video_id: str) -> bool:
    resp = youtube.videos().list(part="id,status", id=video_id).execute()
    items = resp.get("items", [])
    return len(items) > 0


def upload_with_progress(youtube: Any, row: dict[str, str]) -> str:
    video_path = Path(row["video_path"])
    if not video_path.exists():
        raise FileNotFoundError(f"Missing video: {video_path}")

    media = MediaFileUpload(str(video_path), chunksize=8 * 1024 * 1024, resumable=True)
    total_bytes = video_path.stat().st_size

    request = youtube.videos().insert(
        part="snippet,status",
        body={
            "snippet": {
                "title": row["title"],
                "description": row["description"],
                "tags": parse_tags(row.get("tags", "")),
                "categoryId": "22",
            },
            "status": {"privacyStatus": (row.get("privacy_status") or "unlisted").lower()},
        },
        media_body=media,
    )

    response = None
    while response is None:
        status, response = request.next_chunk()
        if status is None:
            continue
        uploaded = int(status.resumable_progress)
        fraction = uploaded / total_bytes if total_bytes else 0.0
        bar = render_progress_bar(fraction)
        print(
            f"\rUploading {video_path.name}: [{bar}] {fraction * 100:6.2f}% "
            f"({uploaded / (1024 * 1024):.1f}/{total_bytes / (1024 * 1024):.1f} MB)",
            end="",
            flush=True,
        )
    print("")

    video_id = (response or {}).get("id")
    if not video_id:
        raise RuntimeError(f"Upload succeeded but missing video id for: {video_path.name}")

    thumb_path = Path(row["thumbnail_path"])
    if thumb_path.exists():
        youtube.thumbnails().set(videoId=video_id, media_body=MediaFileUpload(str(thumb_path))).execute()

    return video_id


def main() -> int:
    args = parse_args()
    manifest_path = Path(args.manifest)
    client_secret_path = Path(args.client_secret)
    token_path = Path(args.token_path)
    state_path = Path(args.state_path)

    rows = load_manifest(manifest_path)
    creds = get_credentials(client_secret_path, token_path)
    youtube = build("youtube", "v3", credentials=creds)

    state = load_state(state_path)
    uploaded_state: dict[str, Any] = state.setdefault("uploaded", {})

    for index, row in enumerate(rows, start=1):
        if index < args.start_row:
            continue

        key = row_key(row)
        prior = uploaded_state.get(key)

        if args.resume_latest and prior:
            prior_video_id = str(prior.get("video_id", "")).strip()
            if prior_video_id and (not args.strict_skip_verify or remote_video_exists(youtube, prior_video_id)):
                print(f"[{index}] Skipping already uploaded: {row['title']}")
                continue
            print(f"[{index}] Found stale upload state; retrying: {row['title']}")

        print(f"[{index}] Uploading: {row['title']}")
        video_id = upload_with_progress(youtube, row)
        uploaded_state[key] = {
            "video_id": video_id,
            "title": row["title"],
            "video_path": row["video_path"],
        }
        save_state(state_path, state)

    print("Upload run complete.")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except KeyboardInterrupt:
        print("Interrupted by user", file=sys.stderr)
        raise SystemExit(130)
