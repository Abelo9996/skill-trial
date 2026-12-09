# Look up metadata in a two-stream clip

Can an agent use a media probe to supply a catalog with the frame height and audio sample rate? This pilot measures field selection on two requests. The upstream FFmpeg Skill documents a local Python probe and requires FFmpeg 6.1+ and Python 3.10+. Its complete pinned skill text is supplied to the model as data.

Each condition gets the same read-only interface, synthetic Matroska clip, field list, two seeds and 384-token output budget. A request selects one of five named fields. The harness runs the pinned Python helper with a fixed local filename and passes its stdout to a blind numeric grader. Runtime errors are unmeasured. Malformed requests are failed attempts. This experiment covers tool selection for metadata lookup. Media editing, diagnosis and visual judgment require separate trials.

The workflow generates a one-second clip with 160 × 96 video and stereo 48 kHz audio. Before inference it checks the streams independently with ffprobe, then uses the real helper to calibrate the grader with correct fields and plausible wrong fields. The common model and runtime digests, skill revision, repository-wide star total and dated Trending observations are in [protocol.json](protocol.json).

To reproduce on a fork, run the FFmpeg metadata pilot workflow and download its artifact. Each answer records the model request and tool output. A follow-up can use a new clip with a different audio sample rate and non-square video.
