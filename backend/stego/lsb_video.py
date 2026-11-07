import cv2
import numpy as np
import tempfile
from pathlib import Path

MAGIC = b"SVENC1:"  # Same magic bytes as image/audio

class LSBVideoEngine:
    """LSB Steganography for Video files using OpenCV.
       Note: Output must be uncompressed (AVI) to prevent data loss."""

    def capacity_bytes(self, video_path: Path) -> int:
        cap = cv2.VideoCapture(str(video_path))
        frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        cap.release()
        
        # Total pixels * 3 channels (BGR) / 8 bits
        total_pixels = frame_count * width * height * 3
        return total_pixels // 8

    def embed(self, video_path: Path, payload: bytes, output_path: Path) -> None:
        cap = cv2.VideoCapture(str(video_path))
        fps = cap.get(cv2.CAP_PROP_FPS)
        width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        
        # Use MJPG codec for lossless AVI output
        fourcc = cv2.VideoWriter_fourcc(*'MJPG')
        out = cv2.VideoWriter(str(output_path), fourcc, fps, (width, height))

        # Prepare payload bits
        bits = np.unpackbits(np.frombuffer(payload, dtype=np.uint8))
        bit_idx = 0
        total_bits = len(bits)

        while True:
            ret, frame = cap.read()
            if not ret:
                break
            
            if bit_idx < total_bits:
                flat = frame.flatten()
                remaining = total_bits - bit_idx
                embed_count = min(remaining, len(flat))
                
                # Embed bits into LSB
                flat[:embed_count] = (flat[:embed_count] & ~1) | bits[bit_idx:bit_idx+embed_count]
                bit_idx += embed_count
                
                frame = flat.reshape(frame.shape)

            out.write(frame)

        cap.release()
        out.release()

        if bit_idx < total_bits:
            raise ValueError("Video capacity too small for payload")

    def extract(self, video_path: Path, payload_length: int) -> bytes:
        cap = cv2.VideoCapture(str(video_path))
        
        total_bits_needed = payload_length * 8
        extracted_bits = []
        bit_idx = 0

        while bit_idx < total_bits_needed:
            ret, frame = cap.read()
            if not ret:
                break
            
            flat = frame.flatten()
            remaining = total_bits_needed - bit_idx
            extract_count = min(remaining, len(flat))
            
            extracted_bits.append(flat[:extract_count] & 1)
            bit_idx += extract_count

        cap.release()

        if bit_idx < total_bits_needed:
            raise ValueError("Video does not contain enough data")

        all_bits = np.concatenate(extracted_bits)
        return np.packbits(all_bits).tobytes()
