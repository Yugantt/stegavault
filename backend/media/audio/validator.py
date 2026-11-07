from pydantic import BaseModel
import puremagic

ALLOWED_AUDIO_MIMES: frozenset[str] = frozenset({
    "audio/wav", "audio/x-wav", "audio/wave",
    "audio/mpeg", "audio/mp3",
})

# Canonical extension per MIME — NEVER trust filename for this
MIME_TO_EXT: dict[str, str] = {
    "audio/wav": ".wav",
    "audio/x-wav": ".wav",
    "audio/wave": ".wav",
    "audio/mpeg": ".mp3",
    "audio/mp3": ".mp3",
}

# Enforce at the boundary — adjust to your infra limits
MAX_AUDIO_BYTES = 50 * 1024 * 1024  # 50 MB


class ValidatedAudio(BaseModel):
    data: bytes
    mime: str
    ext: str
    size: int


def _detect_audio_mime(content: bytes, filename: str) -> str:
    # WAV: RIFF <4-byte size> "WAVE" — must check BOTH halves
    if len(content) >= 12 and content[:4] == b"RIFF" and content[8:12] == b"WAVE":
        return "audio/wav"

    # MP3 with ID3v2 tag
    if content[:3] == b"ID3":
        return "audio/mpeg"

    # MP3 raw frame sync: first 11 bits set (0xFFE0 mask)
    if len(content) >= 2 and content[0] == 0xFF and (content[1] & 0xE0) == 0xE0:
        return "audio/mpeg"

    # Fallback — puremagic may return '' (not raise) when nothing matches
    try:
        mime = puremagic.from_string(content, mime=True)
    except puremagic.PureError as exc:
        raise ValueError(f"Could not detect file type for '{filename}'") from exc

    if not mime:
        raise ValueError(f"Could not detect file type for '{filename}'")

    return mime


def validate_audio(content: bytes, filename: str) -> ValidatedAudio:
    if not content:
        raise ValueError("Empty file")

    if len(content) > MAX_AUDIO_BYTES:
        raise ValueError(
            f"File too large: {len(content)} bytes (max {MAX_AUDIO_BYTES})"
        )

    mime = _detect_audio_mime(content, filename)

    if mime not in ALLOWED_AUDIO_MIMES:
        raise ValueError(
            f"Unsupported audio format: {mime or 'unknown'}. "
            f"Only WAV/MP3 allowed. (file: '{filename}')"
        )

    ext = MIME_TO_EXT.get(mime)
    if ext is None:
       
        raise ValueError(f"No canonical extension for MIME '{mime}'")

    return ValidatedAudio(data=content, mime=mime, ext=ext, size=len(content))