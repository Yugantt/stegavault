from pathlib import Path
from pydantic import BaseModel
import puremagic

ALLOWED_VIDEO_MIMES = {
    "video/mp4", "video/x-m4v", "video/quicktime", "video/x-msvideo"
}

class ValidatedVideo(BaseModel):
    data: bytes
    mime: str
    ext: str
    size: int

def validate_video(content: bytes, filename: str) -> ValidatedVideo:
    if not content:
        raise ValueError("Empty file")

    if content[:4] == b"RIFF" and content[8:12] == b"AVI ":
        mime = "video/x-msvideo"
    elif content[4:8] == b"ftyp":
        mime = "video/mp4"
    else:
        try:
            mime = puremagic.from_string(content, mime=True)
        except puremagic.PureError:
            raise ValueError(f"Could not detect file type for '{filename}'")

    if mime not in ALLOWED_VIDEO_MIMES:
        raise ValueError(f"Unsupported video format: {mime}. Only MP4/AVI allowed.")

    ext = Path(filename).suffix.lower() or ".mp4"
    return ValidatedVideo(data=content, mime=mime, ext=ext, size=len(content))
