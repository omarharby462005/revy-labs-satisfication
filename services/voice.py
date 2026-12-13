"""Validate browser Opus uploads and store speech as mono Ogg Opus."""

import io
from itertools import chain

import av
from flask import abort

RATE = 16_000
BIT_RATE = 16_000
MAX_SECONDS = 60
MAX_OUTPUT = 150_000  # 120 KB payload plus encoder padding and Ogg pages.
FORMATS = {"audio/webm": ("webm", b"\x1aE\xdf\xa3"), "audio/ogg": ("ogg", b"OggS")}
# FFmpeg can skip damaged packets and return a partial decode without raising.
av.logging.set_level(av.logging.ERROR)
av.logging.set_skip_repeated(False)


def playback_type(audio):
    if audio.startswith(b"RIFF") and audio[8:12] == b"WAVE":
        return "audio/wav"
    if audio.startswith(b"OggS\x00") and audio[28:36] == b"OpusHead":
        return "audio/ogg"
    abort(404)


def _encode(source, target, output):
    track = target.add_stream("libopus", rate=RATE)
    track.layout = "mono"
    track.bit_rate = BIT_RATE
    track.codec_context.options = {"application": "voip", "vbr": "off"}
    converter = av.AudioResampler(format="s16", layout="mono", rate=RATE)
    samples = 0
    decoded = 0
    # A final None drains the resampler before the encoder is flushed.
    for frame in chain(source.decode(audio=0), (None,)):
        if frame is not None:
            decoded += frame.samples
            if frame.is_corrupt or decoded > frame.sample_rate * MAX_SECONDS:
                abort(422)
            # Use decoded sample counts, never the browser's packet timestamps.
            frame.pts = None
        for chunk in converter.resample(frame):
            chunk.pts = samples
            samples += chunk.samples
            if samples > RATE * MAX_SECONDS or output.tell() > MAX_OUTPUT:
                abort(422)
            target.mux(track.encode(chunk))
    if not samples:
        abort(422)
    target.mux(track.encode(None))


def normalize(raw, mime):
    if len(raw) > 2_000_000:
        abort(413)
    if mime not in FORMATS:
        abort(415)
    container, signature = FORMATS[mime]
    if not raw.startswith(signature):
        abort(422)
    if container == "ogg":
        # A truncated last page can otherwise be accepted as a shorter clip.
        offset = 0
        while offset < len(raw):
            if not raw.startswith(b"OggS\x00", offset) or offset + 27 > len(raw):
                abort(422)
            end = offset + 27 + raw[offset + 26]
            last = raw[offset + 5] & 4
            offset = end + sum(raw[offset + 27:end])
            if offset > len(raw) or bool(last) != (offset == len(raw)):
                abort(422)
    output = io.BytesIO()
    try:
        with av.logging.Capture(local=True) as errors, av.open(
            io.BytesIO(raw), format=container, options={"err_detect": "explode"}
        ) as source:
            if len(source.streams) != 1 or len(source.streams.audio) != 1:
                abort(422)
            stream = source.streams.audio[0]
            if stream.codec_context.name not in ("opus", "libopus") or stream.channels not in (1, 2):
                abort(422)
            with av.open(output, mode="w", format="ogg") as target:
                _encode(source, target, output)
    except (av.FFmpegError, ValueError, OverflowError, EOFError):
        abort(422)
    audio = output.getvalue()
    if errors or not audio or len(audio) > MAX_OUTPUT:
        abort(422)
    return audio
