import tempfile
from pathlib import Path
from backend.stego.lsb_video import LSBVideoEngine, MAGIC

class VideoStegoService:
    def __init__(self):
        self.engine = LSBVideoEngine()

    def hide(self, cover_path: Path, secret_bytes: bytes, password: str | None, output_path: Path) -> dict:
        payload = secret_bytes
        flags = 0
        
        if password:
            from backend.crypto.aes_gcm import crypto
            payload = crypto.encrypt_blob(payload, password)
            flags |= 0x01

        header = MAGIC + bytes([flags]) + len(payload).to_bytes(4, "big")
        wire = header + payload

        self.engine.embed(cover_path, wire, output_path)
        return {"encrypted": bool(password), "payload_bytes": len(payload)}

    def extract(self, stego_path: Path, password: str | None) -> dict:
        # Read first 12 bytes (header)
        header_bytes = self.engine.extract(stego_path, 12)
        
        if len(header_bytes) < 12 or header_bytes[:7] != MAGIC:
            raise ValueError("No hidden data found or corrupted video")

        flags = header_bytes[7]
        length = int.from_bytes(header_bytes[8:12], "big")

        if length <= 0 or length > 100_000_000: # 100MB sanity check
            raise ValueError("Invalid payload length")

        # Read full payload
        all_bytes = self.engine.extract(stego_path, 12 + length)
        body = all_bytes[12:]

        encrypted = bool(flags & 0x01)

        if encrypted:
            if not password:
                raise ValueError("Password required")
            from backend.crypto.aes_gcm import crypto
            try:
                body = crypto.decrypt_blob(body, password)
            except Exception:
                raise ValueError("Incorrect password or corrupted data")

        return {"secret": body, "encrypted": encrypted, "compressed": False}
