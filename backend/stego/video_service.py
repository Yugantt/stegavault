"""Application-level service for video steganography.

Wraps :class:`LSBVideoEngine` with the shared StegaVault wire format
(``SVENC1:`` header + flags + length) and AES-GCM password protection.
"""

from pathlib import Path

from backend.stego import payload as p
from backend.stego.lsb_video import LSBVideoEngine


class VideoStegoService:
    def __init__(self):
        self.engine = LSBVideoEngine()

    def capacity_bytes(self, cover_path: Path) -> int:
        """Maximum secret size that fits, including encryption overhead."""
        return self.engine.capacity_bytes(cover_path)

    def hide(
        self,
        cover_path: Path,
        secret_bytes: bytes,
        password: str | None,
        output_path: Path,
        *,
        is_image: bool = False,
    ) -> dict:
        flags = p.FLAG_IMAGE if is_image else 0
        body = secret_bytes

        if password:
            from backend.crypto.aes_gcm import crypto

            body = crypto.encrypt_blob(body, password)
            flags |= p.FLAG_ENCRYPTED

        wire = p.wrap(body, flags=flags)
        self.engine.embed(cover_path, wire, output_path)

        return {
            "encrypted": bool(flags & p.FLAG_ENCRYPTED),
            "payload_bytes": len(body),
            "flags": flags,
        }

    def extract(self, stego_path: Path, password: str | None) -> dict:
        header = self.engine.extract(stego_path, p.HEADER_SIZE)

        if len(header) < p.HEADER_SIZE or header[: p.MAGIC_SIZE] != p.MAGIC:
            raise ValueError("No hidden data found or corrupted video")

        flags, length = p.parse_header(header)

        if length <= 0 or length > 100_000_000:  # 100 MB sanity check
            raise ValueError("Invalid payload length")

        wire = self.engine.extract(stego_path, p.HEADER_SIZE + length)
        body = wire[p.HEADER_SIZE : p.HEADER_SIZE + length]

        if len(body) != length:
            raise ValueError("Hidden payload is truncated")

        encrypted = bool(flags & p.FLAG_ENCRYPTED)

        if encrypted:
            if not password:
                raise ValueError("Password required")
            from backend.crypto.aes_gcm import crypto

            try:
                body = crypto.decrypt_blob(body, password)
            except Exception:
                raise ValueError("Incorrect password or corrupted data") from None

        return {
            "secret": body,
            "encrypted": encrypted,
            "compressed": False,
            "flags": flags,
        }
