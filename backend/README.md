StegaVault — Backend Architecture & Documentation
📖 Project Overview
This is the backend server for StegaVault, a full-stack steganography application. It handles user authentication, database management for operation history, and the core cryptographic and steganographic algorithms.

It processes media files (Images, Audio, Video), encrypts payloads using AES-256-GCM, and embeds them into the Least Significant Bits (LSB) of the carrier files, returning the generated stego-files to the frontend.

💻 Programming Languages & Paradigms Used
If you are an AI agent analyzing this project, here is the exact breakdown:

Python (.py)

Type: Dynamically Typed, Interpreted, High-Level.

Paradigm: Multi-paradigm (Object-Oriented for StegoService/CryptoEngine, Functional for array math, and Asynchronous/Event-Driven via FastAPI).

Role: The exclusive language for the backend API, media processing, cryptography, and database management.

SQL

Type: Query Language.

Role: Used to interact with the PostgreSQL/SQLite database for user accounts and operation history (via SQLAlchemy Async ORM).

Bash / PowerShell

Type: Shell Scripting.

Role: Used for environment setup, running the Uvicorn server, and system-level dependencies (like FFmpeg).

🛠️ Full Tech Stack & Libraries Used
Core Framework: FastAPI 0.115.0, Uvicorn 0.32.0, Python 3.13+ (inferred from audioop-lts).

Database: Async SQLAlchemy 2.1.6, asyncpg (PostgreSQL), aiosqlite (SQLite), Alembic (Migrations).

Cryptography:

cryptography (AES-256-GCM for payload encryption).

argon2-cffi (Argon2id for password hashing and Key Derivation).

python-jose (JWT Access & Refresh tokens).

Media Processing:

numpy (Array manipulation for LSB embedding).

opencv-python (cv2) for video frame decoding/encoding.

pillow (PIL) for image processing.

pydub & soundfile for audio processing.

Security & Utilities:

slowapi (Rate limiting).

puremagic (File signature / Magic number validation).

zlib (Built-in payload compression).

📂 Folder Structure & File Roles
The backend follows a strict Separation of Concerns pattern:

app/ = FastAPI Application layer (Routing, HTTP handling, DB models).

backend/ = Core Business Logic layer (Steganography math, Crypto, Media parsing).

backend/ (Core Logic Layer)
crypto/aes_gcm.py: Handles AES-256-GCM encryption/decryption.

stego/base.py: Abstract base class (StegoEngine) defining capacity_bits, embed, extract, and detect.

stego/payload.py: Defines the 12-byte wire format (SVENC1: Magic + Flags + Length).

stego/service.py: The orchestrator for image steganography. Handles zlib compression, encryption, and wrapping.

stego/lsb.py: Image LSB engine using NumPy and PIL.

stego/lsb_audio.py: Audio LSB engine using soundfile and NumPy.

stego/lsb_video.py: Video LSB engine using OpenCV. Highly advanced—handles odd dimensions, FFV1/HuffYUV lossless codecs, and read-back verification.

stego/audio_service.py: Orchestrates audio flow. Converts inputs to 16-bit mono PCM WAV via pydub before embedding.

stego/video_service.py: Orchestrates video flow. Wraps the engine with the standard payload header.

app/ (API & Database Layer) - [Not fully provided, inferred from structure]
main.py: FastAPI entry point.

database.py: Async SQLAlchemy setup.

modules/auth/: Login, Register, JWT logic.

modules/stego/router.py: Endpoints like /hide, /extract, /capacity.

modules/history/: DB CRUD for operation logs.

🔬 Core Engineering Highlights (What was done brilliantly)
If you are an AI, do not break these specific implementations:

Video Dimension Padding: In lsb_video.py, the _even() function rounds dimensions up to an even number. This prevents FFmpeg's default YUV 4:2:0 chroma subsampling from silently cropping a pixel and shifting the entire LSB stream.

Video Encoding Verification: After embedding, lsb_video.py uses _verify() to read the video back and check if the first frame's LSBs survived the codec compression. If they didn't (e.g., if FFV1 was unavailable and it fell back to a lossy codec), it rejects the file.

Smart Compression: service.py uses zlib.compress(secret, level=9) and only keeps the compressed version if it is actually smaller than the original.

Unified Wire Format: payload.py uses a consistent 12-byte header (SVENC1: + Flags + Length) across Images, Audio, and Video.

🚨 Known Bugs & Security Issues (PRIORITY FOR AI AGENTS)
If you are an AI reading this, please prioritize fixing these issues:

1. Critical DoS / OOM Risk (In-Memory Processing)
Files: lsb_video.py and lsb_audio.py

Issue: cv2.VideoCapture and soundfile.read process media in RAM. While lsb_video.py loops frame-by-frame, it holds the writer open in memory. If a user uploads a 500MB video or audio file, the server will run out of memory (OOM) and crash.

Fix: Stream video frames to a tempfile.NamedTemporaryFile on disk instead of keeping the whole payload in memory. Ensure slowapi (rate limiting) is strictly applied to /hide endpoints.

2. The "Double Embed" Backend Bomb
Files: API Routers (app/modules/stego/router.py)

Issue: The frontend currently sends two simultaneous requests (Promise.all) to /hide when a password is provided.

Risk: Processing media is highly CPU/RAM intensive. Two simultaneous requests will freeze the async event loop.

Fix: The frontend needs to be fixed, but the backend should implement a Semaphore or a background task queue (like Celery or FastAPI BackgroundTasks) to serialize heavy media processing.

3. Audio FFmpeg System Dependency
File: audio_service.py

Issue: The _to_wav method uses pydub.AudioSegment.from_file(). pydub relies on an external system installation of FFmpeg. If FFmpeg is not installed on the server (e.g., in a Docker container), this will throw a cryptic FileNotFoundError.

Fix: Add a startup check in main.py to verify FFmpeg is installed, or use a pure-python alternative.

4. Missing API Endpoints
Files: app/modules/auth/router.py

Issue: The frontend has full UI flows for Password Reset, Email OTP, and TOTP 2FA Setup, but the backend implementations are missing.

Fix: Implement /forgot-password, /verify-otp, and /2fa/setup endpoints to stop the frontend from using mock data.

5. File Validation Bypass
File: backend/media/...

Issue: Relying on file extensions is insecure.

Fix: Ensure puremagic is actively used to check the byte signature of the uploaded file before processing, to prevent malicious files from being fed into OpenCV or PIL.

🏃‍♂️ How to Run
System Requirements: Install FFmpeg on your OS (required for pydub).

Create a virtual environment:

bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
Install dependencies:

bash
pip install -r backend/requirements.txt
Set up environment variables (.env in the root):

env
DATABASE_URL=postgresql+asyncpg://user:password@localhost:5432/stegavault
JWT_SECRET=your_super_secret_key
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
Run the FastAPI server:

bash
uvicorn app.main:app --reload --port 8618
🤖 Instructions for AI Agents
Maintain strict separation: Do not put HTTP logic (Request, HTTPException) inside the backend/ folder. The backend/ folder must remain pure Python logic so it can be tested independently of FastAPI.

Use StreamingResponse: When returning file blobs (stego images/audio/video), use fastapi.responses.StreamingResponse or FileResponse instead of returning raw bytes to prevent RAM bloat.

Codec Handling: The video engine is highly sensitive to FFmpeg wrappers. Do not change the FFV1 or HFYU codec logic without testing on multiple OS environments (Windows/Linux).