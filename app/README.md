StegaVault — Backend Architecture & Actual Code Documentation
📖 Project Overview
This is the backend for StegaVault, built with FastAPI (Python 3.13+). It handles JWT authentication (Argon2id), async database operations (SQLAlchemy), and heavy media steganography (LSB embedding for Images, Audio, and Video) using AES-256-GCM encryption.

💻 Languages & Paradigms
Python: Async Event-Driven (FastAPI/asyncio.to_thread), Object-Oriented (Engines, ORM), Declarative (Pydantic).

SQL: Async SQLAlchemy 2.0 ORM (PostgreSQL/SQLite).

🛠️ Tech Stack
Core: FastAPI, Uvicorn, Pydantic v2.

Database: Async SQLAlchemy 2.0, asyncpg, aiosqlite.

Security: argon2-cffi, python-jose, puremagic (magic bytes).

Media: numpy, opencv-python (video), pillow (image), pydub + soundfile (audio).

Compression: zlib.

📂 Architecture Structure
app/ (API & HTTP Layer)
main.py: FastAPI app, Lifespan (DB create_all), CORS, GZip, global exception handlers.

config.py: Pydantic Settings (validates JWT_ALGORITHM, enforces file size limits).

database.py: Async engine (NullPool), expire_on_commit=False.

modules/auth/: JWT creation (jwt.py), RBAC dependency (deps.py), Argon2id service (service.py), Login audit logs (LoginLog).

modules/history/: CRUD for user operation logs. get_stats uses efficient SQL func.count().

modules/stego/: The main router. Receives UploadFile, validates magic bytes, offloads CPU work via asyncio.to_thread, logs to DB, returns Response with custom headers (X-StegaVault-Encrypted).

backend/ (Core Logic Layer)
crypto/aes_gcm.py: AES-256-GCM.

stego/payload.py: Wire format (SVENC1: + flags + length).

stego/lsb.py: Image LSB via NumPy (fast).

stego/lsb_video.py: Brilliantly written. Pads odd dimensions to even, forces lossless FFV1/HFYU codecs, and reads back the file to verify the LSBs survived.

stego/lsb_audio.py: 16-bit PCM audio LSB.

🚨 CRITICAL BUGS FOUND IN ACTUAL CODE (Fix Immediately)
If you are an AI agent, these are actual bugs present in the codebase:

1. 🔴 Image Hide is Broken (Missing Image Payload Support)
File: app/modules/stego/router.py (Line ~45)

Bug: The /hide endpoint for images only accepts secret: str = Form(...). There is no secret_image: UploadFile parameter.

Impact: The frontend (ImageHide.tsx) allows users to hide an image inside an image (formData.append('secret_image', ...)). The backend will reject this with a 422 Unprocessable Entity because secret (text) is required and missing.

Fix: Add secret_image: UploadFile | None = File(None). If secret_image exists, await secret_image.read() and pass those bytes to service.hide(). Set a FLAG_IMAGE in the payload.

2. 🔴 Audio Image Payload Misidentified
File: app/modules/stego/router.py (Line ~150)

Bug: In /extract/audio, the code checks if flags & 0x02: to determine if the payload is an image.

Impact: 0x02 is FLAG_COMPRESSED. FLAG_IMAGE is 0x04. Furthermore, AudioStegoService.extract does not even return flags in its dictionary, so flags is always 0.

Fix: Update audio_service.py to return flags. Update the router to check flags & stego_payload.FLAG_IMAGE (0x04).

3. 🔴 Image File Extension Mismatch (JPG/PNG Bug)
File: app/modules/stego/router.py (Line ~40)

Bug: The router hardcodes cover_path = Path(tmp) / "cover.png". If a user uploads a .jpg or .bmp, the bytes are written to a file with a .png extension.

Impact: validate_image() (which likely uses puremagic) will read the actual JPG magic bytes but see the .png extension and will likely reject it. Even if it passes, PIL/OpenCV might behave unexpectedly.

Fix: Preserve the original extension: ext = Path(cover.filename).suffix; cover_path = Path(tmp) / f"cover{ext}".

4. 🔴 Missing Rate Limiting (DoS Vulnerability)
File: app/main.py / app/modules/stego/router.py

Bug: slowapi is installed in requirements.txt but is never used.

Impact: A malicious user could upload a 100MB video to /hide/video repeatedly. Because these are CPU-heavy asyncio.to_thread calls, the server will run out of RAM (OOM) and crash.

Fix: Add SlowAPIMiddleware in main.py and decorate /hide and /extract with @limiter.limit("5/minute").

5. 🟠 Account Deletion Security Flaw
File: app/modules/auth/router.py (Line ~130)

Bug: DELETE /account only requires a valid access token. It does not require the user to re-enter their password.

Impact: If a user's laptop is left unlocked, anyone can permanently delete their account with one click.

Fix: Change the endpoint to POST /account/delete and require password: str = Form(...) in the body, verifying it against the DB hash.

6. 🟠 Type Inconsistencies in FastAPI Form
File: app/modules/stego/router.py

Bug: Parameters like password: str = Form(None) and secret: str = Form(None).

Impact: FastAPI/Pydantic v2 expects str | None. While it might not crash at runtime, it causes strict type checkers (mypy/Pylance) to fail.

Fix: Change all to password: str | None = Form(None).

7. 🟠 Refresh Token Reuse (No Rotation)
File: app/modules/auth/router.py (/refresh)

Bug: When a refresh token is used, the server generates a new access token but does not invalidate the old refresh token.

Impact: If a refresh token is stolen, the attacker can use it indefinitely.

Fix: Implement a token blacklist (Redis or DB) or rotate the refresh token and store its jti (JWT ID) in the DB to detect reuse.

8. 🟡 TOTP Secret Stored in Plaintext
File: app/modules/auth/models.py (Line ~20)

Bug: totp_secret: Mapped[str | None].

Impact: If the database is leaked, attackers have the 2FA seeds.

Fix: Encrypt totp_secret at rest using the same AES-GCM engine used for stego payloads.

9. 🟡 File Size Limits Not Enforced
File: app/config.py & app/modules/stego/router.py

Bug: MAX_VIDEO_SIZE_MB: int = 100 is defined in config, but the router never checks len(content) > settings.MAX_VIDEO_SIZE_MB * 1024 * 1024.

Fix: Add a size check after content = await cover.read() before passing to validate_video.

10. 🟡 HTTP Header Injection Risk
File: app/modules/stego/router.py

Bug: The Content-Disposition header uses the client-provided filename directly: f'attachment; filename="{out_name}"'.

Impact: A malicious filename like foo"\r\nX-Injected: true could theoretically corrupt headers.

Fix: Sanitize the filename (remove ", \r, \n) or use urllib.parse.quote.

🏃‍♂️ How to Run
pip install -r backend/requirements.txt

Create .env:

env
DATABASE_URL=sqlite+aiosqlite:///./test.db
JWT_SECRET=super_secret
CORS_ORIGINS=http://localhost:5173
uvicorn app.main:app --reload --port 8618

🤖 Instructions for AI Agents
Do not touch lsb_video.py: This is the most complex and fragile file. The _even() dimension padding and FFV1 verification logic are critical to prevent corrupted video outputs.

Always use asyncio.to_thread: Any call to service.hide, service.extract, validate_image, or OpenCV/PIL operations must be wrapped in await asyncio.to_thread() to prevent freezing the FastAPI event loop.

Use StreamingResponse: When returning the stego file, use fastapi.responses.Response or StreamingResponse rather than writing to disk permanently.