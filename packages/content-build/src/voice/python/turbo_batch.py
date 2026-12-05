#!/usr/bin/env python3
"""Render toàn bộ voice-manifest.json bằng VieNeu v3 Turbo với MỘT giọng preset.

Chạy song song bằng nhiều tiến trình (shard). Có thể dừng và chạy lại: file đã
tồn tại được bỏ qua. Ghi vào <public>/audio/voice/<voice-dir>/<cùng tên file>.

Ví dụ:
  turbo_batch.py --voice "Kim Thanh" --voice-dir south-kimthanh --shard 0/4
"""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import time
from pathlib import Path

os.environ.setdefault("OMP_NUM_THREADS", "1")
os.environ.setdefault("MKL_NUM_THREADS", "1")
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")

import numpy as np  # noqa: E402
import soundfile as sf  # noqa: E402

REPO = Path(__file__).resolve().parents[5]
MANIFEST = REPO / "packages/content-build/src/voice/voice-manifest.json"
VOICE_ROOT = REPO / "apps/web/public/audio/voice"
FFMPEG = "/usr/local/bin/ffmpeg"

FILTER = ",".join(
    [
        "atempo={speed}",
        "loudnorm=I=-16:TP=-1.0:LRA=11",
        "afade=t=in:st=0:d=0.02",
        "aresample=44100",
    ]
)


def encode(wav: Path, mp3: Path, speed: float) -> None:
    tmp = mp3.with_suffix(".tmp.mp3")
    subprocess.run(
        [
            FFMPEG, "-y", "-loglevel", "error", "-i", str(wav), "-vn",
            "-af", FILTER.format(speed=f"{speed:.4f}"),
            "-ar", "44100", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "64k",
            "-write_xing", "1", "-f", "mp3", str(tmp),
        ],
        check=True,
    )
    tmp.replace(mp3)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--voice", required=True, help='Tên preset, vd "Kim Thanh"')
    ap.add_argument("--voice-dir", required=True, help="Thư mục con trong audio/voice")
    ap.add_argument("--shard", default="0/1", help="i/N")
    ap.add_argument("--speed", type=float, default=0.95)
    ap.add_argument("--limit", type=int, default=0)
    args = ap.parse_args()

    idx, total = (int(x) for x in args.shard.split("/"))
    entries = sorted(
        json.loads(MANIFEST.read_text("utf-8"))["entries"].values(),
        key=lambda e: e["relative_audio_path"],
    )
    mine = [e for i, e in enumerate(entries) if i % total == idx]
    if args.limit:
        mine = mine[: args.limit]

    out_root = VOICE_ROOT / args.voice_dir
    out_root.mkdir(parents=True, exist_ok=True)
    work = Path(os.environ.get("TMPDIR", "/tmp")) / f"turbo-{args.voice_dir}-{idx}"
    work.mkdir(parents=True, exist_ok=True)

    from vieneu import Vieneu

    tts = Vieneu(mode="v3turbo")
    voice = tts.get_preset_voice(args.voice)
    sr = tts.sample_rate
    done = skipped = failed = 0
    started = time.time()
    for n, e in enumerate(mine, 1):
        rel = e["relative_audio_path"].lstrip("/")
        mp3 = out_root / Path(rel).name
        if mp3.exists():
            skipped += 1
            continue
        try:
            wav = np.asarray(tts.infer(e["spoken_script_vi"], voice=voice), dtype=np.float32)
            wav_path = work / "t.wav"
            sf.write(wav_path, wav, sr)
            encode(wav_path, mp3, args.speed)
            done += 1
        except Exception as exc:  # noqa: BLE001 - ghi nhận và đi tiếp
            failed += 1
            print(f"FAIL {rel}: {exc}", file=sys.stderr, flush=True)
        if n % 25 == 0:
            rate = done / max(time.time() - started, 1)
            print(
                f"[{args.voice_dir} {idx}/{total}] {n}/{len(mine)} done={done} "
                f"skip={skipped} fail={failed} {rate:.2f}/s",
                flush=True,
            )
    print(f"[{args.voice_dir} {idx}/{total}] XONG done={done} skip={skipped} fail={failed}", flush=True)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
