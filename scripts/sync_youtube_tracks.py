#!/usr/bin/env python3
"""
Automated daily YouTube long-form track sync for The Drunken Masterpiece.
Checks the public YouTube RSS feed for channel UCQV7ZHz3UUacwpQcfHNJwDg,
filters out Shorts, banned IDs, and duplicates, cleans titles, assigns
the best-fit jukebox category, prepends new releases to TRACKS in index.html,
updates UI counts, and validates JSON + exclusions before writing.
"""

from __future__ import annotations

import json
import re
import shutil
import sys
import tempfile
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from collections import Counter
from pathlib import Path

CHANNEL_ID = "UCQV7ZHz3UUacwpQcfHNJwDg"
RSS_URL = f"https://www.youtube.com/feeds/videos.xml?channel_id={CHANNEL_ID}"

# Hard-excluded video IDs (never add under any circumstances)
EXCLUDED_IDS = {
    "fm6DpV-9QjI",  # Banned: Don't Pour It Fast
    "62zaCAg9CZY",  # Channel intro
}

USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/125.0.0.0 Safari/537.36"
)

CATEGORY_META = {
    "Pub": (
        "Pub Anthem",
        "linear-gradient(135deg, #78350f 0%, #b45309 50%, #f59e0b 100%)",
    ),
    "Comedy": (
        "British Comedy",
        "linear-gradient(135deg, #312e81 0%, #7c3aed 50%, #ec4899 100%)",
    ),
    "Rock": (
        "Rock & Roasts",
        "linear-gradient(135deg, #7f1d1d 0%, #dc2626 50%, #111827 100%)",
    ),
    "Country": (
        "Country & Builder",
        "linear-gradient(135deg, #365314 0%, #a16207 50%, #78350f 100%)",
    ),
    "Xmas": (
        "Rude Xmas",
        "linear-gradient(135deg, #991b1b 0%, #166534 50%, #eab308 100%)",
    ),
    "Quiet": (
        "The Quiet Room",
        "linear-gradient(135deg, #0f172a 0%, #1e3a8a 50%, #312e81 100%)",
    ),
}


def http_get(url: str, timeout: int = 15) -> str:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept-Language": "en-GB,en;q=0.9",
            "Cookie": "SOCS=CAI; CONSENT=YES+cb",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="replace")


def check_watch_metadata(yt_id: str) -> tuple[bool, int | None, bool]:
    """
    Fetch YouTube watch page to inspect exact duration and Short/Live/Upcoming status.
    Returns (is_valid_public_longform, duration_seconds, is_short).
    """
    try:
        # Quick check: if /shorts/<id> returns 200 without redirecting to /watch, it's a Short
        shorts_req = urllib.request.Request(
            f"https://www.youtube.com/shorts/{yt_id}",
            headers={"User-Agent": USER_AGENT},
            method="HEAD",
        )
        try:
            with urllib.request.urlopen(shorts_req, timeout=10) as sresp:
                final_url = sresp.geturl()
                if "/shorts/" in final_url and sresp.status == 200:
                    return (False, None, True)
        except urllib.error.HTTPError:
            pass
        except Exception:
            pass

        page = http_get(f"https://www.youtube.com/watch?v={yt_id}", timeout=15)

        # Skip upcoming premieres or active live streams
        if '"isUpcoming":true' in page or '"isLiveNow":true' in page:
            return (False, None, False)

        # Skip unavailable/private videos
        if '"playabilityStatus":{"status":"ERROR"' in page or '"status":"LOGIN_REQUIRED"' in page:
            return (False, None, False)

        dur = None
        dur_match = re.search(r'"lengthSeconds":"(\d+)"', page)
        if dur_match:
            dur = int(dur_match.group(1))
        else:
            iso_match = re.search(r'itemprop="duration" content="PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?"', page)
            if iso_match:
                h = int(iso_match.group(1) or 0)
                m = int(iso_match.group(2) or 0)
                s = int(iso_match.group(3) or 0)
                dur = h * 3600 + m * 60 + s

        if dur is None:
            return (False, None, False)
        # Strictly skip YouTube Shorts (<= 61s) or 0s placeholders
        if dur <= 61:
            return (False, dur, True)

        return (True, dur, False)
    except Exception as exc:
        print(f"  [warn] Watch check failed for {yt_id}: {exc}")
        return (False, None, False)


def format_duration(sec: int | None) -> str:
    if not sec or sec <= 0:
        return ""
    mins, rem = divmod(sec, 60)
    return f"{mins}:{rem:02d}"


def clean_title(raw: str) -> str:
    t = raw.strip()

    # Strip trailing hashtags (e.g. "#Pub #Comedy #Shorts")
    t = re.sub(r"(?:\s+#[A-Za-z0-9_]+)+\s*$", "", t)
    t = re.sub(r"\s+#[A-Za-z0-9_]+", "", t)

    # Strip pipe-separated SEO suffixes (e.g. "| The Drunken Masterpiece", "| British Comedy Song", "| Part 5")
    t = re.sub(
        r"\s*\|\s*(?:The\s+Drunken\s+Masterpiece|Drunken\s+Masterpiece|Hangover\s+Records|"
        r"(?:Funny|Rude|British|Official|Original|Adult|Pub|Christmas|Xmas|Comedy|Drinking|Builder|Country|Rock)\b.*|"
        r"Part\s*\d+.*)$",
        "",
        t,
        flags=re.IGNORECASE,
    )

    # Strip parenthetical/bracketed official video/audio tags at the end
    t = re.sub(
        r"\s*[\(\[]\s*(?:Official(?:\s+Music)?\s+Video|Official\s+Audio|Music\s+Video|"
        r"Lyric(?:s)?\s+Video|Funny\s+(?:British\s+)?(?:Pub|Comedy|Drinking|Christmas|Xmas|Builder)?\s*Song|"
        r"British\s+Comedy\s+Song|Comedy\s+Song|Pub\s+Song|Full\s+Song|AI\s+Music\s+Video|4K|HD)\s*[\)\]]\s*$",
        "",
        t,
        flags=re.IGNORECASE,
    )

    # Strip raw YouTube SEO prefixes (e.g. "Funny Pub Song: ", "Rude British Song - ")
    t = re.sub(
        r"^(?:(?:Funny|Rude|Cheeky|Hilarious|British|Adult|Original|New|Official)\s+)+"
        r"(?:(?:British|Pub|Drinking|Comedy|Builder|Country|Rock|Christmas|Xmas|Festive|Singalong|Dance|Club)\s+)*"
        r"(?:Song|Anthem|Track|Roast|Parody|Ballad)\s*[:\-–—]\s*",
        "",
        t,
        flags=re.IGNORECASE,
    )

    # Strip trailing leftover separators
    t = re.sub(r"[\s\|\-–—:]+$", "", t).strip()
    t = re.sub(r"\s{2,}", " ", t)
    return t or raw.strip()


def classify_category(title: str, desc: str) -> str:
    blob = f"{title} {desc[:500]}".lower()

    # 1. Xmas
    if re.search(
        r"\b(christmas|xmas|santa|rudolph|elf|elves|sleigh|turkey|mince\s+pie|boxing\s+day|"
        r"advent|chimney|festive|reindeer|jingle|mistletoe|cracker|tinsel|stocking|snowm[ae]n)\b",
        blob,
    ):
        return "Xmas"

    # 2. Quiet Room (keep serious/acoustic tracks strictly separated from pub games!)
    if re.search(
        r"\b(quiet\s+room|acoustic\s+folk|tribute|memorial|in\s+loving\s+memory|grief|"
        r"mental\s+health|heartbreak|emotional\s+ballad|sad\s+song|bereavement|remembering)\b",
        blob,
    ):
        return "Quiet"

    # 3. Rock & Roasts
    if re.search(
        r"\b(roast|rock|punk|metal|hard\s+rock|heavy\s+guitar|tv\s+licence|tv\s+license|"
        r"avengers|marvel|hollywood|movie\s+roast|film\s+roast|diss\s+track|thrash\s+metal)\b",
        blob,
    ):
        return "Rock"

    # 4. Country & Builder
    if re.search(
        r"\b(builder|sparky|plumber|scaffolder|brickie|tradie|tradesman|country\s+song|"
        r"helen|caravan|white\s+van|building\s+site|diy|shed|tool\s+box|toolbox|screw|scaffold)\b",
        blob,
    ):
        return "Country"

    # 5. Pub Anthems / Club / Drinking
    if re.search(
        r"\b(pint|pints|pub|beer|lager|cider|drink|drinking|drunk|hangover|last\s+orders|"
        r"wetherspoons|spoons|night\s+out|club|rave|dance\s+floor|thrash|shots|booze|"
        r"guinness|stella|ale|whisky|whiskey|vodka|wine|barman|landlord|bristol|stuart|dave|had\s+two)\b",
        blob,
    ):
        return "Pub"

    # 6. Default: British Comedy (covers everyday domestic chaos, bins, parcels, etc.)
    return "Comedy"


def update_ui_counts(html: str, tracks: list[dict]) -> str:
    counts = Counter(t["cat"] for t in tracks)
    total = len(tracks)
    non_quiet = sum(1 for t in tracks if t["cat"] != "Quiet")

    patterns = [
        (r"🔥 All Full Songs \(\d+\)", f"🔥 All Full Songs ({total})"),
        (r"🍺 Pub Anthems \(\d+\)", f"🍺 Pub Anthems ({counts['Pub']})"),
        (r"😂 British Comedy \(\d+\)", f"😂 British Comedy ({counts['Comedy']})"),
        (r"🎸 Rock &amp; Roasts \(\d+\)", f"🎸 Rock &amp; Roasts ({counts['Rock']})"),
        (r"🤠 Country &amp; Builder \(\d+\)", f"🤠 Country &amp; Builder ({counts['Country']})"),
        (r"🎄 Christmas \(\d+\)", f"🎄 Christmas ({counts['Xmas']})"),
        (r"🌙 Quiet Room \(\d+\)", f"🌙 Quiet Room ({counts['Quiet']})"),
        (r'aria-label="Search all \d+ songs"', f'aria-label="Search all {total} songs"'),
        (
            r'placeholder="🔍 Search all \d+ songs by title or genre\.\.\."',
            f'placeholder="🔍 Search all {total} songs by title or genre..."',
        ),
        (r"🎶 Pick Your Mood • \d+ Full-Length Tracks", f"🎶 Pick Your Mood • {total} Full-Length Tracks"),
        (r'id="genreShelfCount"([^>]*)>\d+ songs</span>', rf'id="genreShelfCount"\1>{total} songs</span>'),
        (r"All \d+ Pub Comedy Songs Loaded", f"All {non_quiet} Pub Comedy Songs Loaded"),
        (r"3-Reel Bandit • \d+ Pub Songs", f"3-Reel Bandit • {non_quiet} Pub Songs"),
        (r"10 Rounds • \d+ Comedy Tracks", f"10 Rounds • {non_quiet} Comedy Tracks"),
        (r"🎄 Seasonal Advent • \d+ Rude Xmas Tracks", f"🎄 Seasonal Advent • {counts['Xmas']} Rude Xmas Tracks"),
    ]

    for pat, repl in patterns:
        html = re.sub(pat, repl, html)

    return html


def clean_lyric_line(text: str) -> str:
    if not text:
        return ""
    t = text.replace("\n", " ").replace("\r", " ")
    t = re.sub(
        r"\[(?:music|applause|laughter|singing|cheering|instrumental|__|\s*)\]",
        " ",
        t,
        flags=re.IGNORECASE,
    )
    t = re.sub(r"[♪♫]+", " ", t)
    t = re.sub(r"^>>+\s*", "", t)
    t = re.sub(r"\s{2,}", " ", t).strip()
    if t in ("", "-", "--", "...") or len(t) < 2:
        return ""
    return t


def parse_json3_captions(data: dict) -> list[list]:
    lines: list[list] = []
    for ev in data.get("events") or []:
        segs = ev.get("segs")
        if not segs:
            continue
        txt = clean_lyric_line("".join(s.get("utf8", "") for s in segs))
        if not txt:
            continue
        t_sec = round(ev.get("tStartMs", 0) / 1000.0, 2)
        if lines and lines[-1][1].lower() == txt.lower() and abs(t_sec - lines[-1][0]) < 1.0:
            continue
        lines.append([t_sec, txt])
    return lines


def fetch_yt_captions(yt_id: str) -> list[list] | None:
    if yt_id in EXCLUDED_IDS:
        return None
    try:
        import yt_dlp  # type: ignore
    except ImportError:
        print("  [warn] yt-dlp not installed; skipping karaoke caption fetch.")
        return None

    tmp = tempfile.mkdtemp(prefix=f"dm_sub_{yt_id}_")
    try:
        opts = {
            "skip_download": True,
            "writeautomaticsub": True,
            "writesubtitles": True,
            "subtitleslangs": ["en-orig", "en", "en-GB", "en-US"],
            "subtitlesformat": "json3",
            "outtmpl": str(Path(tmp) / "%(id)s.%(ext)s"),
            "quiet": True,
            "no_warnings": True,
            "socket_timeout": 15,
            "retries": 2,
        }
        with yt_dlp.YoutubeDL(opts) as ydl:
            ydl.download([f"https://www.youtube.com/watch?v={yt_id}"])
        files = sorted(p.name for p in Path(tmp).iterdir() if p.is_file())
        preferred = None
        for suffix in (".en.json3", ".en-GB.json3", ".en-orig.json3", ".en-US.json3"):
            for fn in files:
                if fn.endswith(suffix):
                    preferred = fn
                    break
            if preferred:
                break
        if not preferred and files:
            preferred = files[0]
        if not preferred:
            return None
        raw = json.loads((Path(tmp) / preferred).read_text(encoding="utf-8", errors="replace"))
        lines = parse_json3_captions(raw)
        return lines if len(lines) >= 3 else None
    except Exception as exc:
        print(f"  [warn] Caption fetch skipped for {yt_id}: {exc}")
        return None
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def sync_lyrics_json(tracks: list[dict], new_ids: set[str], dry_run: bool = False) -> int:
    lyrics_path = Path("assets/lyrics.json")
    if lyrics_path.exists():
        lyrics_map: dict[str, list] = json.loads(lyrics_path.read_text(encoding="utf-8"))
    else:
        lyrics_map = {}

    # Always attempt all brand-new songs, plus up to 3 older tracks still missing captions
    targets = [t for t in tracks if t["ytId"] in new_ids and t["ytId"] not in lyrics_map]
    backfill = [
        t for t in tracks if t["ytId"] not in new_ids and t["ytId"] not in lyrics_map and t["ytId"] not in EXCLUDED_IDS
    ][:3]
    queue = targets + backfill

    added = 0
    for tr in queue:
        yt_id = tr["ytId"]
        if yt_id in EXCLUDED_IDS:
            continue
        if dry_run:
            print(f"  [DRY RUN] Would check captions for {yt_id} — {tr.get('title', '')}")
            continue
        lines = fetch_yt_captions(yt_id)
        if lines:
            lyrics_map[yt_id] = lines
            added += 1
            print(f"  [LYRICS+] {yt_id} | {len(lines)} timed lines | {tr.get('title', '')}")
        else:
            print(f"  [lyrics-skip] {yt_id} — no anonymous captions yet")

    if added > 0 and not dry_run:
        # Enforce hard exclusions before writing
        for bad in EXCLUDED_IDS:
            lyrics_map.pop(bad, None)
        lyrics_path.parent.mkdir(parents=True, exist_ok=True)
        lyrics_path.write_text(
            json.dumps(lyrics_map, ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8",
        )
        print(f"SUCCESS: Added timed karaoke lyrics for {added} song(s). Total in lyrics.json: {len(lyrics_map)}.")
    return added


def main() -> int:
    dry_run = "--dry-run" in sys.argv
    index_path = Path("index.html")
    if not index_path.exists():
        print("ERROR: index.html not found in repo root.", file=sys.stderr)
        return 1

    html = index_path.read_text(encoding="utf-8")
    m = re.search(r"(const TRACKS = )(\[.*?\])(;)", html)
    if not m:
        print("ERROR: const TRACKS array not found in index.html.", file=sys.stderr)
        return 1

    tracks: list[dict] = json.loads(m.group(2))
    existing_ids = {t["ytId"] for t in tracks}
    max_id = max((int(t["id"]) for t in tracks), default=0)

    print(f"Loaded {len(tracks)} existing tracks (max id={max_id}). Fetching RSS feed...")
    xml_text = http_get(RSS_URL, timeout=20)
    root = ET.fromstring(xml_text)

    ns = {
        "atom": "http://www.w3.org/2005/Atom",
        "yt": "http://www.youtube.com/xml/schemas/2015",
        "media": "http://search.yahoo.com/mrss/",
    }

    entries = root.findall("atom:entry", ns)
    print(f"Found {len(entries)} entries in RSS feed.")

    new_tracks: list[dict] = []

    for entry in entries:
        vid_el = entry.find("yt:videoId", ns)
        title_el = entry.find("atom:title", ns)
        pub_el = entry.find("atom:published", ns)
        link_el = entry.find("atom:link[@rel='alternate']", ns)
        desc_el = entry.find("media:group/media:description", ns)

        if vid_el is None or not vid_el.text:
            continue

        yt_id = vid_el.text.strip()
        raw_title = (title_el.text or "").strip() if title_el is not None else ""
        published = (pub_el.text or "")[:10] if pub_el is not None else ""
        href = link_el.attrib.get("href", "") if link_el is not None else ""
        desc = (desc_el.text or "").strip() if desc_el is not None else ""

        if yt_id in EXCLUDED_IDS:
            print(f"  [skip-excluded] {yt_id} — {raw_title}")
            continue
        if yt_id in existing_ids:
            continue

        # Fast Short filters before HTTP watch check
        if "/shorts/" in href.lower() or re.search(r"#shorts?\b", f"{raw_title} {desc}", re.IGNORECASE):
            print(f"  [skip-short-tag] {yt_id} — {raw_title}")
            continue

        # Verify duration > 61s and public non-Short status via YouTube watch page
        is_longform, dur_sec, is_short = check_watch_metadata(yt_id)
        if not is_longform:
            reason = f"short ({dur_sec}s)" if is_short else "not public/longform"
            print(f"  [skip-{reason}] {yt_id} — {raw_title}")
            continue

        cleaned = clean_title(raw_title)
        cat = classify_category(cleaned, desc)
        tag, cover_bg = CATEGORY_META[cat]
        dur_str = format_duration(dur_sec)
        vibe_parts = [p for p in [dur_str, "The Drunken Masterpiece", published] if p]

        max_id += 1
        track_obj = {
            "id": max_id,
            "ytId": yt_id,
            "title": cleaned,
            "cat": cat,
            "tag": tag,
            "vibe": " • ".join(vibe_parts),
            "thumb": f"https://i.ytimg.com/vi/{yt_id}/mqdefault.jpg",
            "coverBg": cover_bg,
            "url": f"https://www.youtube.com/watch?v={yt_id}",
            "lyrics": "",
        }
        new_tracks.append(track_obj)
        existing_ids.add(yt_id)
        print(f"  [NEW] {yt_id} | {cat} | {dur_str} | {cleaned}")

    if not new_tracks:
        print("No new public long-form songs found. Checking missing karaoke captions...")
        sync_lyrics_json(tracks, set(), dry_run=dry_run)
        return 0

    # Prepend newest songs to index 0 so they appear immediately in New Releases
    # (existing track IDs are preserved untouched so BAR_DRINKS trackId references stay valid!)
    updated_tracks = new_tracks + tracks

    # Strict validation before writing
    yt_ids_final = [t["ytId"] for t in updated_tracks]
    assert len(yt_ids_final) == len(set(yt_ids_final)), "Duplicate ytId detected!"
    assert not (EXCLUDED_IDS & set(yt_ids_final)), "Excluded ytId leaked!"

    tracks_json = json.dumps(updated_tracks, ensure_ascii=False)
    # Re-parse to guarantee valid JSON
    assert len(json.loads(tracks_json)) == len(updated_tracks)

    new_html = html[: m.start()] + m.group(1) + tracks_json + m.group(3) + html[m.end() :]
    new_html = update_ui_counts(new_html, updated_tracks)

    if dry_run:
        print(f"[DRY RUN] Would add {len(new_tracks)} new track(s) (total {len(updated_tracks)}).")
        sync_lyrics_json(updated_tracks, {t["ytId"] for t in new_tracks}, dry_run=True)
        return 0

    index_path.write_text(new_html, encoding="utf-8")
    print(f"SUCCESS: Added {len(new_tracks)} new track(s). Total tracks: {len(updated_tracks)}.")
    sync_lyrics_json(updated_tracks, {t["ytId"] for t in new_tracks}, dry_run=False)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
