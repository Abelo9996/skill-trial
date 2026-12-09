# Replay one clip through two probe interfaces

The [12 archived model replies](../../docs/studies/ffmpeg-fenced/answers.json) came from the second FFmpeg pilot. This replay passes each reply through both checked-in parsers on the same regenerated clip. The task-only grader checks the returned number. The fence-aware path must also reproduce the archived tool output exactly.

Use Node 22, Python 3.10 or later, FFmpeg and ffprobe. From this repository, point `MEDIA_PROBE` at `scripts/probe.py` in a checkout of the [pinned FFmpeg Skill](https://github.com/kajisho5/ffmpeg-skill/tree/f282621d55f25e8ded02afb369e7b996918b6854). Run these commands in a shell:

```sh
repo="$PWD"
work=$(mktemp -d)
cd "$work"
ffmpeg -loglevel error -f lavfi -i color=c=blue:s=192x120:r=10 -f lavfi -i anullsrc=r=44100:cl=mono -t 1 -c:v ffv1 -c:a pcm_s16le clip.mkv
node "$repo/studies/2026-12-ffmpeg-fenced/calibrate.js"
node "$repo/studies/ffmpeg-parser-replay/replay.cjs" > replay.json
diff "$repo/docs/studies/ffmpeg-fenced/parser-replay.json" replay.json
```

The calibration reads both streams with ffprobe and checks correct and incorrect fields. The [paired outputs](../../docs/studies/ffmpeg-fenced/parser-replay.json) include each raw reply, tool outcome and blind grade. A follow-up can change the tool prompt and generate fresh replies under the same three conditions.
