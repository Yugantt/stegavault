"""Regression tests for video steganography.

Run from the repository root with:

    python -m unittest discover -s tests -v
"""

import os
import sys
import tempfile
import unittest
from pathlib import Path

import cv2
import numpy as np

# Settings are imported by the crypto layer used for password-protected hides.
os.environ.setdefault("DATABASE_URL", "sqlite+aiosqlite:///:memory:")
os.environ.setdefault("JWT_SECRET", "test-secret")

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from backend.stego import payload as p
from backend.stego.exceptions import CapacityExceededError
from backend.stego.lsb_video import LSBVideoEngine
from backend.stego.video_service import VideoStegoService


def _make_video(path: Path, width: int, height: int, frames: int, fps: float = 10.0) -> None:
    writer = cv2.VideoWriter(
        str(path), cv2.VideoWriter_fourcc(*"mp4v"), fps, (width, height)
    )
    if not writer.isOpened():
        raise RuntimeError("OpenCV could not create the test video")
    rng = np.random.default_rng(1234)
    try:
        for _ in range(frames):
            writer.write(
                rng.integers(0, 256, (height, width, 3), dtype=np.uint8)
            )
    finally:
        writer.release()


class VideoStegoTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls._tmp = tempfile.TemporaryDirectory()
        cls.tmp = Path(cls._tmp.name)
        cls.cover = cls.tmp / "cover.mp4"
        cls.odd_cover = cls.tmp / "odd.mp4"
        _make_video(cls.cover, 160, 120, frames=15)
        _make_video(cls.odd_cover, 161, 121, frames=10)

        cls.engine = LSBVideoEngine()
        cls.service = VideoStegoService()

    @classmethod
    def tearDownClass(cls) -> None:
        cls._tmp.cleanup()

    # ------------------------------------------------------------------ engine
    def test_capacity_is_positive_and_reserves_wire_overhead(self) -> None:
        raw_bytes = self.engine.capacity_bits(self.cover) // 8
        reported = self.engine.capacity_bytes(self.cover)
        self.assertGreater(reported, 0)
        self.assertLess(reported, raw_bytes)

    def test_multiframe_roundtrip(self) -> None:
        # One frame holds 160 * 120 * 3 / 8 = 7200 bytes, so this spans frames.
        payload = os.urandom(10_000)
        out = self.tmp / "multiframe.avi"
        self.engine.embed(self.cover, payload, out)
        self.assertEqual(self.engine.extract(out, len(payload)), payload)

    def test_odd_dimensions_roundtrip(self) -> None:
        # OpenCV/FFmpeg would silently crop 161x121 to 160x120 without padding.
        payload = os.urandom(2_000)
        out = self.tmp / "odd.avi"
        self.engine.embed(self.odd_cover, payload, out)
        self.assertEqual(self.engine.extract(out, len(payload)), payload)

    def test_exact_capacity_roundtrip(self) -> None:
        payload = os.urandom(self.engine.capacity_bytes(self.cover))
        out = self.tmp / "exact.avi"
        self.engine.embed(self.cover, payload, out)
        self.assertEqual(self.engine.extract(out, len(payload)), payload)

    def test_over_capacity_is_rejected_before_writing(self) -> None:
        raw_bytes = self.engine.capacity_bits(self.cover) // 8
        out = self.tmp / "over.avi"
        with self.assertRaises(CapacityExceededError):
            self.engine.embed(self.cover, b"x" * (raw_bytes + 1), out)
        self.assertFalse(out.exists())

    # ------------------------------------------------------------------ service
    def test_service_text_roundtrip(self) -> None:
        secret = b"the eagle lands at midnight"
        out = self.tmp / "text.avi"
        self.service.hide(self.cover, secret, None, out)
        result = self.service.extract(out, None)
        self.assertEqual(result["secret"], secret)
        self.assertFalse(result["encrypted"])

    def test_service_encrypted_roundtrip(self) -> None:
        secret = b"encrypted video payload"
        password = "correct horse battery staple"
        out = self.tmp / "encrypted.avi"
        self.service.hide(self.cover, secret, password, out)

        result = self.service.extract(out, password)
        self.assertEqual(result["secret"], secret)
        self.assertTrue(result["encrypted"])

        with self.assertRaises(ValueError):
            self.service.extract(out, "wrong password")

    def test_image_payload_sets_flag(self) -> None:
        image_bytes = b"\x89PNG\r\n\x1a\n" + os.urandom(1_000)
        out = self.tmp / "image.avi"
        self.service.hide(self.cover, image_bytes, None, out, is_image=True)

        result = self.service.extract(out, None)
        self.assertEqual(result["secret"], image_bytes)
        self.assertTrue(result["flags"] & p.FLAG_IMAGE)

    def test_plain_video_is_rejected(self) -> None:
        with self.assertRaises(ValueError):
            self.service.extract(self.cover, None)


if __name__ == "__main__":
    unittest.main()
