"""LSB steganography for video files.

Frames are re-encoded into a *lossless* AVI container.  Lossy codecs (H.264,
MJPEG) and the FFmpeg ``rawvideo`` default - which silently converts BGR to
YUV 4:2:0 - destroy the least-significant bits, so they are never used here.
FFV1 is preferred; HuffYUV is the fallback.  Every output is verified by
reading back the embedded bits before it is returned.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from pathlib import Path

import cv2
import numpy as np

from backend.stego.exceptions import CapacityExceededError
from backend.stego.payload import HEADER_SIZE

MAGIC = b"SVENC1:"

# AES-GCM wire overhead: salt (16) + nonce (12) + auth tag (16).
CRYPTO_OVERHEAD = 44
# Bytes not available to the user's secret: wire header + worst-case crypto overhead.
RESERVED_BYTES = HEADER_SIZE + CRYPTO_OVERHEAD

# Both are lossless, intra-only codecs bundled with FFmpeg.  FFV1 compresses
# much better, so it is tried first.
LOSSLESS_CODECS = ("FFV1", "HFYU")

_LSB_CLEAR = 0xFE
_LSB_MASK = 0x01


class _WriterUnavailable(RuntimeError):
    """Raised when OpenCV cannot create a writer for a codec."""


@dataclass(frozen=True)
class _VideoInfo:
    width: int
    height: int
    padded_width: int
    padded_height: int
    frame_count: int
    fps: float


def _even(value: int) -> int:
    """Round a dimension up to an even number.

    FFmpeg's AVI/YUV writers silently crop odd dimensions (641x481 becomes
    640x480), which shifts every pixel and corrupts the LSB stream.
    """
    return value + (value & 1)


def _safe_fps(cap: cv2.VideoCapture) -> float:
    try:
        fps = float(cap.get(cv2.CAP_PROP_FPS) or 0.0)
    except (TypeError, ValueError, cv2.error):
        fps = 0.0
    if not math.isfinite(fps) or fps <= 0 or fps > 240:
        return 30.0
    return fps


def _safe_int(value: object, default: int = 0) -> int:
    """Convert malformed OpenCV property values (nan/inf/None) safely."""
    try:
        return int(value)  # type: ignore[arg-type]
    except (TypeError, ValueError, OverflowError):
        return default


def _open_capture(video_path: Path) -> cv2.VideoCapture:
    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        raise ValueError(
            "Could not open the video file. It may be corrupt or use an "
            "unsupported codec."
        )
    return cap


def _prepare_frame(frame: np.ndarray, width: int, height: int) -> np.ndarray:
    """Return a contiguous BGR frame with exactly (height, width) dimensions."""
    if frame is None:
        raise ValueError("The video contains an undecodable frame.")

    if frame.ndim == 2:
        frame = cv2.cvtColor(frame, cv2.COLOR_GRAY2BGR)
    elif frame.ndim == 3 and frame.shape[2] == 4:
        frame = cv2.cvtColor(frame, cv2.COLOR_BGRA2BGR)
    elif frame.ndim == 3 and frame.shape[2] == 1:
        frame = cv2.cvtColor(frame, cv2.COLOR_GRAY2BGR)
    elif frame.ndim == 3 and frame.shape[2] > 3:
        frame = frame[:, :, :3]

    if frame.ndim != 3 or frame.shape[2] != 3:
        raise ValueError("Unsupported video frame format (expected 3-channel BGR).")

    frame_h, frame_w = frame.shape[:2]
    if frame_h != height or frame_w != width:
        pad_bottom = max(0, height - frame_h)
        pad_right = max(0, width - frame_w)
        if pad_bottom or pad_right:
            frame = cv2.copyMakeBorder(
                frame,
                0,
                pad_bottom,
                0,
                pad_right,
                cv2.BORDER_CONSTANT,
                value=(0, 0, 0),
            )
        if frame.shape[0] > height or frame.shape[1] > width:
            frame = frame[:height, :width]

    return np.ascontiguousarray(frame)


def _unlink(path: Path) -> None:
    try:
        Path(path).unlink(missing_ok=True)
    except OSError:
        # On Windows a codec may hold the file briefly; the temporary
        # directory cleanup will remove it if this attempt fails.
        pass


class LSBVideoEngine:
    """Embed/extract raw bytes in the LSBs of decoded video frames."""

    # ------------------------------------------------------------------ media info
    def _probe(self, video_path: Path, *, count_frames: bool = False) -> _VideoInfo:
        cap = _open_capture(video_path)
        try:
            ok, first = cap.read()
            if not ok or first is None:
                raise ValueError("Could not decode any frames from the video.")

            frame_h, frame_w = first.shape[:2]
            if frame_w <= 0 or frame_h <= 0:
                raise ValueError("The video has invalid dimensions.")

            frame_count = _safe_int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
            if frame_count <= 0 and count_frames:
                # Some containers do not store a frame count.  Counting is
                # only done for capacity queries, not on the embedding path.
                frame_count = 1
                while cap.read()[0]:
                    frame_count += 1

            return _VideoInfo(
                width=frame_w,
                height=frame_h,
                padded_width=_even(frame_w),
                padded_height=_even(frame_h),
                frame_count=frame_count,
                fps=_safe_fps(cap),
            )
        finally:
            cap.release()

    # ------------------------------------------------------------------ capacity
    def capacity_bits(self, video_path: Path) -> int:
        """Total number of usable LSB bits (including the wire header)."""
        info = self._probe(video_path, count_frames=True)
        if info.frame_count <= 0:
            return 0
        return info.frame_count * info.padded_width * info.padded_height * 3

    def capacity_bytes(self, video_path: Path) -> int:
        """Maximum *secret* payload size in bytes.

        Reserves room for the 12-byte wire header and the 44-byte worst-case
        AES-GCM envelope so a payload accepted by the capacity endpoint also
        fits when password protection is enabled.
        """
        return max(0, self.capacity_bits(video_path) // 8 - RESERVED_BYTES)

    # ------------------------------------------------------------------ writer
    def _open_writer(
        self,
        output_path: Path,
        fps: float,
        size: tuple[int, int],
        codec: str,
    ) -> cv2.VideoWriter | None:
        fourcc = cv2.VideoWriter_fourcc(*codec)

        try:
            writer = cv2.VideoWriter(str(output_path), fourcc, fps, size)
        except cv2.error:
            writer = None
        if writer is not None and writer.isOpened():
            return writer
        if writer is not None:
            writer.release()

        # On Windows CAP_ANY can select a backend that does not support the
        # codec.  Retry with FFmpeg explicitly when it is available.
        ffmpeg = getattr(cv2, "CAP_FFMPEG", None)
        if ffmpeg is not None:
            try:
                writer = cv2.VideoWriter(
                    str(output_path), ffmpeg, fourcc, fps, size
                )
            except cv2.error:
                writer = None
            if writer is not None and writer.isOpened():
                return writer
            if writer is not None:
                writer.release()

        return None

    # ------------------------------------------------------------------ embed
    def embed(self, video_path: Path, payload: bytes, output_path: Path) -> None:
        if not payload:
            raise ValueError("The payload is empty.")

        payload = bytes(payload)
        total_bits = len(payload) * 8
        bits = np.unpackbits(np.frombuffer(payload, dtype=np.uint8))

        info = self._probe(video_path)
        if info.frame_count > 0:
            max_bits = (
                info.frame_count * info.padded_width * info.padded_height * 3
            )
            if total_bits > max_bits:
                raise CapacityExceededError(
                    f"Payload needs {total_bits} bits but this video can hold "
                    f"at most {max_bits} bits."
                )

        errors: list[str] = []
        for codec in LOSSLESS_CODECS:
            _unlink(output_path)
            try:
                frames_written = self._encode(
                    video_path, bits, total_bits, info, output_path, codec
                )
            except CapacityExceededError:
                _unlink(output_path)
                raise
            except _WriterUnavailable as exc:
                errors.append(str(exc))
                _unlink(output_path)
                continue
            except cv2.error as exc:
                # Some OpenCV builds open a writer but fail during encoding.
                errors.append(f"{codec} encoder failed: {exc}")
                _unlink(output_path)
                continue
            except Exception:
                _unlink(output_path)
                raise

            if self._verify(
                output_path,
                bits,
                frames_written,
                (info.padded_height, info.padded_width),
            ):
                return

            errors.append(f"{codec} output did not preserve the embedded bits")
            _unlink(output_path)

        raise ValueError(
            "Could not create a lossless stego video. Tried "
            + ", ".join(LOSSLESS_CODECS)
            + ". "
            + ("; ".join(errors) if errors else "No supported encoder found.")
        )

    def _encode(
        self,
        video_path: Path,
        bits: np.ndarray,
        total_bits: int,
        info: _VideoInfo,
        output_path: Path,
        codec: str,
    ) -> int:
        cap = _open_capture(video_path)
        writer: cv2.VideoWriter | None = None
        try:
            ok, first = cap.read()
            if not ok or first is None:
                raise ValueError("Could not decode any frames from the video.")

            size = (info.padded_width, info.padded_height)
            writer = self._open_writer(output_path, info.fps, size, codec)
            if writer is None:
                raise _WriterUnavailable(
                    f"{codec} is not available in this OpenCV/FFmpeg build"
                )

            bit_idx = 0

            def embed_frame(frame: np.ndarray) -> np.ndarray:
                nonlocal bit_idx
                if bit_idx >= total_bits:
                    return frame

                flat = frame.reshape(-1)
                count = min(total_bits - bit_idx, flat.size)
                if count > 0:
                    # 0xFE, not `~1`: NumPy 2 rejects the Python integer -2
                    # for uint8 arrays with an OverflowError.
                    flat[:count] = (flat[:count] & _LSB_CLEAR) | bits[
                        bit_idx : bit_idx + count
                    ]
                    bit_idx += count
                    frame = flat.reshape(frame.shape)
                return frame

            first = _prepare_frame(first, info.padded_width, info.padded_height)
            writer.write(embed_frame(first))
            frames_written = 1

            while True:
                ok, raw_frame = cap.read()
                if not ok:
                    break
                frame = _prepare_frame(
                    raw_frame, info.padded_width, info.padded_height
                )
                writer.write(embed_frame(frame))
                frames_written += 1

            if bit_idx < total_bits:
                raise CapacityExceededError(
                    f"Video ended after embedding {bit_idx} of {total_bits} bits. "
                    "Its real frame count is smaller than its metadata reports."
                )

            return frames_written
        finally:
            if writer is not None:
                writer.release()
            cap.release()

    def _verify(
        self,
        output_path: Path,
        bits: np.ndarray,
        expected_frames: int,
        expected_size: tuple[int, int],
    ) -> bool:
        """Read the output back and confirm the first frame's LSBs survived."""
        cap: cv2.VideoCapture | None = None
        try:
            cap = cv2.VideoCapture(str(output_path))
            if not cap.isOpened():
                return False

            frame_count = _safe_int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
            if frame_count > 0 and frame_count < expected_frames:
                return False

            ok, frame = cap.read()
            if not ok or frame is None:
                return False
            if frame.shape[:2] != expected_size:
                return False

            count = min(len(bits), frame.size)
            if count <= 0:
                return True
            return bool(
                np.array_equal(
                    (frame.reshape(-1)[:count] & _LSB_MASK), bits[:count]
                )
            )
        except Exception:
            return False
        finally:
            if cap is not None:
                cap.release()

    # ------------------------------------------------------------------ extract
    def extract(self, video_path: Path, payload_length: int) -> bytes:
        if payload_length < 0:
            raise ValueError("Invalid payload length.")
        if payload_length == 0:
            return b""

        total_bits_needed = payload_length * 8
        cap = _open_capture(video_path)
        chunks: list[np.ndarray] = []
        bit_idx = 0
        try:
            while bit_idx < total_bits_needed:
                ok, frame = cap.read()
                if not ok or frame is None:
                    break

                flat = frame.reshape(-1)
                count = min(total_bits_needed - bit_idx, flat.size)
                if count > 0:
                    chunks.append(flat[:count] & _LSB_MASK)
                    bit_idx += count
        finally:
            cap.release()

        if bit_idx < total_bits_needed:
            raise ValueError(
                f"Video does not contain enough data (found {bit_idx} of "
                f"{total_bits_needed} bits)."
            )

        packed = np.packbits(np.concatenate(chunks)).tobytes()
        return packed[:payload_length]
