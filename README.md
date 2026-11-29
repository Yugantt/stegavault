# 🛡️ StegaVault — Enterprise Multi-Media Steganography & Encrypted Vault

[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688.svg?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Python](https://img.shields.io/badge/Python-3.10%20%7C%203.11%20%7C%203.12%20%7C%203.14-3776AB.svg?logo=python&logoColor=white)](https://www.python.org/)
[![React](https://img.shields.io/badge/React-19.0-61DAFB.svg?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9+-3178C6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-R3F-black.svg?logo=three.js&logoColor=white)](https://threejs.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC.svg?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

> **StegaVault** is a covert communication and digital vault platform designed to conceal encrypted payloads (text and binary images) inside visual and acoustic media. By leveraging **Least Significant Bit (LSB)** substitution, **Argon2id** memory-hard key derivation, and **AES-256-GCM** authenticated encryption, StegaVault enables undetectable secret sharing across **Images**, **Audio**, and **Video** carriers without perceptual degradation.

---

## 📑 Detailed Table of Contents

1. [AI Agent Mental Model & Architectural Invariants](#-ai-agent-mental-model--architectural-invariants)
2. [Executive System Overview](#-executive-system-overview)
3. [Implemented Capabilities & Done Matrix](#-implemented-capabilities--done-matrix)
4. [Carrier Steganography Mechanics](#-carrier-steganography-mechanics)
   - [4.1 Image LSB Engine](#41-image-lsb-engine)
   - [4.2 Audio LSB Engine](#42-audio-lsb-engine)
   - [4.3 Video LSB Engine](#43-video-lsb-engine)
5. [StegaVault Wire Protocol & Cryptography](#-stegavault-wire-protocol--cryptography)
   - [5.1 12-Byte Wire Format Specification](#51-12-byte-wire-format-specification)
   - [5.2 AES-256-GCM Authenticated Container](#52-aes-256-gcm-authenticated-container)
   - [5.3 Argon2id Key Derivation Function](#53-argon2id-key-derivation-function)
6. [Complete REST API Specification](#-complete-rest-api-specification)
7. [Frontend Architecture & 3D Visualizer](#-frontend-architecture--3d-visualizer)
8. [Database Schema & Data Models](#-database-schema--data-models)
9. [Codebase Structure & Directory Tree](#-codebase-structure--directory-tree)
   - [9.1 Annotated Directory Tree](#91-annotated-directory-tree)
   - [9.2 Comprehensive File-by-File Map](#92-comprehensive-file-by-file-map)
10. [Local Development & Setup Guide](#-local-development--setup-guide)
11. [Testing & Verification](#-testing--verification)
12. [Troubleshooting & Failure Modes](#-troubleshooting--failure-modes)

---

## 🤖 AI Agent Mental Model & Architectural Invariants

*This section provides autonomous agents, LLMs, and code analysts with an exact operational understanding of the codebase:*

```
                                      ARCHITECTURE BOUNDARIES
  
  ┌────────────────────────────────────────────────────────────────────────────────────────┐
  │ FRONTEND LAYER (/frontend)                                                              │
  │ React 19 + TypeScript + Vite + Zustand + Axios Interceptor + Three.js / R3F            │
  └───────────────────────────────────────────┬────────────────────────────────────────────┘
                                              │ HTTP / JSON & Multipart (Port 8618)
                                              ▼
  ┌────────────────────────────────────────────────────────────────────────────────────────┐
  │ DELIVERY LAYER (/app)                                                                  │
  │ FastAPI Routers ── auth.py, stego.py, history.py                                       │
  │ Lifespan, Database Sessions (AsyncSession), Exception Handlers, Pydantic Schemas        │
  └───────────────────────────────────────────┬────────────────────────────────────────────┘
                                              │ In-process Python imports
                                              ▼
  ┌────────────────────────────────────────────────────────────────────────────────────────┐
  │ CORE DOMAIN ENGINE (/backend)                                                          │
  │ ├── backend/stego/   ── LSBEngine, AudioStegoService, VideoStegoService, payload.py     │
  │ ├── backend/crypto/  ── AESGCMCrypto (Argon2id + AES-256-GCM)                          │
  │ └── backend/media/   ── Image, Audio, and Video Validators                             │
  └────────────────────────────────────────────────────────────────────────────────────────┘
```

### Core Invariants & Design Principles

1. **Layer Decoupling:**
   - `/backend` contains pure computational domain logic (NumPy, Pillow, soundfile, OpenCV, cryptography). It has zero knowledge of FastAPI, HTTP requests, or databases.
   - `/app` imports `/backend` services to handle business logic, wrap database transactions, and serve HTTP endpoints.
   - `/backend` must **NEVER** import from `/app`.

2. **The Lossless Carrier Invariant:**
   - Steganography operates by modifying the least significant bits ($b_0$) of carrier data. Any lossy compression algorithm (e.g., JPEG transform coding, MP3 perceptual psychoacoustic masking, or H.264 discrete cosine transform / chroma subsampling $4:2:0$) will overwrite or zero-out LSB variations.
   - **Image Output:** Strictly lossless **PNG** or **BMP**.
   - **Audio Output:** Strictly uncompressed **16-bit PCM WAV**. Uploaded MP3s are decoded to WAV via FFmpeg before processing.
   - **Video Output:** Strictly lossless **AVI** utilizing **FFV1** or **HuffYUV (HFYU)** codecs.

3. **Wire Protocol Structure:**
   - Every hidden blob begins with a fixed 12-byte header:
     - 7 bytes magic: `SVENC1:` (`0x53 0x56 0x45 0x4e 0x43 0x31 0x3a`)
     - 1 byte flags: `0x01` (Encrypted), `0x02` (Compressed), `0x04` (Binary Image payload)
     - 4 bytes body length: Big-endian unsigned 32-bit integer (`>I`)
   - Any carrier processed for extraction that does not match `SVENC1:` is immediately rejected with `NoHiddenDataError`.

4. **Cryptographic Container Structure:**
   - Encrypted payloads are wrapped as: `[ SALT (16B) ][ NONCE (12B) ][ CIPHERTEXT + TAG (N + 16B) ]`.
   - The master key is never stored; it is derived dynamically via Argon2id from the user-supplied passphrase and the random 16-byte salt.

5. **NumPy 2 Compatibility & Bitwise Masking:**
   - When clearing LSBs in uint8 arrays, always use `& 0xFE` instead of `& ~1`. In NumPy 2, `~1` on a uint8 yields Python integer `-2`, triggering an `OverflowError`.

---

## 🌟 Executive System Overview

StegaVault is designed to provide secure, deniable communication channels by hiding confidential payloads inside everyday media files. Unlike standard encryption where ciphertext is visibly scrambled (raising suspicion), steganography conceals the very existence of the message. By combining authenticated cryptography with LSB steganography, StegaVault provides both **confidentiality** and **stealth**.

### Key Architectural Highlights
- **Universal Multi-Media Pipeline:** Seamless hiding and extraction workflows for Images, Audio, and Video.
- **Cross-Media Payload Embedding:** Hide arbitrary UTF-8 text or full binary image files (PNG/JPG) inside audio or video carriers.
- **Deniable Storage & Zero Data Retention:** The backend processes media files strictly in isolated temporary directories (`tempfile.TemporaryDirectory`) in memory/temp storage and wipes them immediately upon response delivery. Secrets are never saved to disk or logged.
- **Audit Logging & Activity Metrics:** Stores non-sensitive operational metadata (module, file size, payload byte length, success/failure status) to compute user statistics while maintaining absolute zero-knowledge of secret contents.

---

## 🚀 Implemented Capabilities & Done Matrix

All capabilities described below are fully implemented, verified, and operational in the codebase:

| Subsystem | Feature | Implemented Logic | Key Source Files |
| :--- | :--- | :--- | :--- |
| **Image Stego** | **Image Carrier Embedding** | Replaces bit 0 of RGB color subpixels with wire-wrapped payload bits. | `backend/stego/lsb.py`, `service.py` |
| | **Dynamic Capacity Calculation** | Calculates exact payload allowance: `(Width * Height * 3) / 8 - 12`. | `backend/stego/capacity.py` |
| | **Automatic Compression** | Compresses payloads with `zlib.compress(..., level=9)` when size reduces. | `backend/stego/service.py` |
| | **Image Extraction** | Extracts and unwraps `SVENC1:` header, handles decompression and decryption. | `backend/stego/lsb.py`, `service.py` |
| **Audio Stego** | **PCM Audio Embedding** | Modifies bit 0 of 16-bit signed PCM audio samples (`int16`). | `backend/stego/lsb_audio.py` |
| | **Automatic Transcoding** | Converts uploaded MP3s to 44.1kHz mono 16-bit WAV via FFmpeg. | `backend/stego/audio_service.py` |
| | **Metadata Stripping** | Removes ID3 tags via `-map_metadata -1` to eliminate header corruption. | `backend/stego/audio_service.py` |
| | **Cross-Media Support** | Hides either text or raw image files inside audio carriers. | `backend/stego/audio_service.py` |
| **Video Stego** | **Multi-Frame LSB Engine** | Distributes payload bits sequentially across video frames in BGR order. | `backend/stego/lsb_video.py` |
| | **Lossless Codec Fallback** | Uses **FFV1** or **HuffYUV (HFYU)** codecs in an AVI container. | `backend/stego/lsb_video.py` |
| | **Odd-Dimension Padding** | Automatically pads odd video dimensions using `cv2.copyMakeBorder`. | `backend/stego/lsb_video.py` |
| | **Read-Back Verification** | Reads back first frame LSBs after write to guarantee bit survival. | `backend/stego/lsb_video.py` |
| | **Video Capacity Engine** | Calculates total frames and dimensions, reserving 56 bytes wire overhead. | `backend/stego/lsb_video.py` |
| **Universal Extractor** | **Multi-Mode Extraction** | Unified extraction studio supporting Image, Audio, and Video files. | `frontend/src/pages/ImageExtract.tsx` |
| | **Type Auto-Negotiation** | Automatically detects whether extracted secret is UTF-8 text or an image. | `app/modules/stego/router.py` |
| **Cryptography** | **Argon2id KDF** | Derives 256-bit key using time=3, memory=64MB, parallelism=4. | `backend/crypto/aes_gcm.py` |
| | **AES-256-GCM AEAD** | Authenticated encryption with 16-byte salt, 12-byte nonce, 16-byte tag. | `backend/crypto/aes_gcm.py` |
| | **Tamper Detection** | Detects incorrect passwords and modified bytes via `InvalidTag`. | `backend/crypto/aes_gcm.py` |
| **Authentication** | **JWT Authentication** | 15-minute Access Tokens, 7-day Refresh Tokens with rotation. | `app/modules/auth/jwt.py` |
| | **Password Hashing** | Secure password storage using Argon2id (`argon2-cffi`). | `app/modules/auth/service.py` |
| | **Login Audit Logging** | Logs login attempts, IP address, user agent, and status in `login_logs`. | `app/modules/auth/service.py` |
| | **Account Management** | User profile update, change password, and delete account with CASCADE. | `app/modules/auth/router.py` |
| **Dashboard & Audit** | **Operations Tracking** | Logs module (`image`/`audio`/`video`), action, file size, payload size. | `app/modules/history/service.py` |
| | **Aggregated Analytics** | Calculates total operations, module breakdown, and success rates. | `app/modules/history/service.py` |
| | **History Management** | Paginated activity listing with single-entry deletion. | `app/modules/history/router.py` |
| **3D User Interface** | **Three.js Vault Scene** | Parallax interactive 3D vault cube with glowing borders & particle rings. | `frontend/src/components/three/` |
| | **Security Shield Scene** | 3D wireframe security shield visualizer in the Security section. | `frontend/src/components/three/` |
| | **Cinematic Intro** | 3D onboarding intro with terrain, aurora shaders, eye, and opening portal. | `frontend/src/components/CinematicIntro.tsx`|
| | **Interactive Scanner** | `RevealCanvas` component demonstrating pixel-level LSB scanning. | `frontend/src/components/landing/` |

---

## 🔬 Carrier Steganography Mechanics

### 4.1 Image LSB Engine

The image engine processes standard RGB raster arrays using NumPy:

```
Pixel Color Channels (e.g., Red, Green, Blue):
  Original Pixel:  [ R: 11010110,  G: 10101101,  B: 11110000 ]
  Payload Bits:         1               0               1
  Modified Pixel:  [ R: 11010111,  G: 10101100,  B: 11110001 ]
                        ▲               ▲               ▲
                      (LSB)           (LSB)           (LSB)
```

1. **Cover Loading:** Image is opened with PIL, stripped of metadata/orientation anomalies, and converted to an RGB NumPy array of shape $(H, W, 3)$.
2. **Payload Bit Unpacking:** The wire payload (12-byte header + body) is unpacked into a 1D binary array using `np.unpackbits()`.
3. **Capacity Check:**
   $$\text{Available Bits} = H \times W \times 3$$
   $$\text{Maximum Usable Payload (Bytes)} = \lfloor \frac{H \times W \times 3}{8} \rfloor - 12$$
   If $\text{Payload Bits} > \text{Available Bits}$, a `CapacityExceededError` is thrown before any pixel modification occurs.
4. **LSB Replacement:**
   ```python
   flat = img.flatten()
   flat[:len(bits)] = (flat[:len(bits)] & 0xFE) | bits
   output_img = flat.reshape(img.shape)
   ```
5. **Output Writing:** Saved to disk as a lossless **PNG** image.

---

### 4.2 Audio LSB Engine

Audio steganography modifies 16-bit linear PCM audio samples:

1. **Format Ingestion & Transcoding (`_to_wav`):**
   - If the input is MP3 or non-WAV, `pydub.AudioSegment` transcodes it to:
     - Sample Width: 2 bytes (16-bit PCM).
     - Channels: 1 (Mono, avoiding phase and channel sync issues).
     - Sample Rate: 44,100 Hz.
     - Codec: `pcm_s16le`.
     - Metadata: Stripped using `-map_metadata -1`.
2. **Sample Representation:** Audio is ingested via `soundfile` as an array of `int16` values spanning $[-32768, 32767]$.
3. **LSB Modulation:**
   ```python
   flat = data.flatten().astype(np.int16)
   # Clear the lowest bit and OR with the payload bit
   flat[:len(bits)] = (flat[:len(bits)] & ~1) | bits.astype(np.int16)
   ```
4. **Perceptual Audibility:** Changing the least significant bit in a 16-bit sample alters amplitude by $\frac{1}{65536}$ ($\approx -96\text{ dBFS}$), which is completely imperceptible to human hearing and below typical room acoustic noise floors.
5. **Extraction:**
   - Samples are read back, the least significant bits extracted via `flat[:n_bits] & 1`, packed via `np.packbits()`, and scanned for the `SVENC1:` signature.

---

### 4.3 Video LSB Engine

Video carriers require handling frame sequences, frame rates, odd aspect ratios, and codec compression:

1. **The Codec Dilemma:**
   - Standard video encoding (H.264/AVC, H.265/HEVC, VP9, AV1) uses lossy macroblock motion estimation, Discrete Cosine Transform (DCT), and quantization. This destroys LSB bit streams.
   - StegaVault enforces lossless video codecs: **FFV1** (Fast Forward Video 1) or **HuffYUV (HFYU)** inside an **AVI** container.
2. **Odd Dimension Padding (`_even`):**
   - Video codecs require even pixel boundaries (multiples of 2). If an input video has odd dimensions (e.g. $1920 \times 1081$), encoders silently truncate or pad frames, shifting the 1D index and destroying bit alignment.
   - StegaVault calculates padded dimensions:
     ```python
     padded_width = width + (width & 1)
     padded_height = height + (height & 1)
     ```
   - Frames with odd dimensions are padded with `cv2.copyMakeBorder(..., cv2.BORDER_CONSTANT, value=(0, 0, 0))`.
3. **Multi-Frame Embedding Loop:**
   - Bits are distributed continuously across frames in BGR channel sequence:
     $$\text{Bits Per Frame} = \text{Padded Width} \times \text{Padded Height} \times 3$$
   - Each frame's array is masked with `& 0xFE` and combined with the corresponding chunk of bits.
4. **Post-Write Bit Verification:**
   - After writing, the resulting AVI file is reopened via `cv2.VideoCapture` to read the first frame and verify that the extracted LSBs match the original bits exactly. If verification fails, the engine retries with the fallback codec (**HFYU**).
5. **Capacity Calculation:**
   $$\text{Capacity (Bytes)} = \lfloor \frac{\text{Frames} \times \text{Padded Width} \times \text{Padded Height} \times 3}{8} \rfloor - 56$$
   *(Reserves 12 bytes for wire header + 44 bytes for AES-GCM envelope).*

---

## 🔐 StegaVault Wire Protocol & Cryptography

### 5.1 12-Byte Wire Format Specification

Every payload embedded in an image, audio file, or video stream is structured as follows:

```
  0                   1                   2                   3
  0 1 2 3 4 5 6 7 8 9 0 1 2 3 4 5 6 7 8 9 0 1 2 3 4 5 6 7 8 9 0 1
 +-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+
 |                                                               |
 +                  MAGIC BYTES: "SVENC1:" (7 Bytes)             +
 |                               +-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+
 |                               |     FLAGS     |               |
 +-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+               +
 |                BODY LENGTH (4 Bytes, Big-Endian uint32)       |
 +-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+
 |                                                               |
 +               PAYLOAD BODY (Length Bytes, Arbitrary)          +
 |                                                               |
 +-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+
```

#### Field Specifications:
| Field | Byte Offset | Size | Type | Description |
| :--- | :---: | :---: | :--- | :--- |
| **`MAGIC`** | 0 to 6 | 7 Bytes | ASCII String | Literal `SVENC1:` (`0x53 0x56 0x45 0x4E 0x43 0x31 0x3A`). Serves as carrier payload signature. |
| **`FLAGS`** | 7 | 1 Byte | Bitfield | Configuration bitmask for compression, encryption, and payload type. |
| **`LENGTH`**| 8 to 11 | 4 Bytes | Big-Endian uint32 | Byte length of the body payload ($0$ to $4\text{ GiB}$). |
| **`BODY`**  | 12 onwards | N Bytes | Binary Stream | Raw payload or encrypted container. |

#### Flag Bitmask Definitions:
- `0x01` (`FLAG_ENCRYPTED`): Body is encrypted using AES-256-GCM. Decryption is required.
- `0x02` (`FLAG_COMPRESSED`): Body was compressed using `zlib` (level 9). Decompression is required.
- `0x04` (`FLAG_IMAGE`): Payload is a binary image file (used for cross-media payloads). The extractor outputs an image stream rather than text.

---

### 5.2 AES-256-GCM Authenticated Container

When the user provides a password, StegaVault encrypts the payload before wrapping it into the wire format:

```
 0                   16                  28                                   28 + N + 16
 +-------------------+-------------------+---------------------------------------------+
 |    SALT (16B)     |    NONCE (12B)    | CIPHERTEXT (N Bytes) + AUTH TAG (16 Bytes)  |
 +-------------------+-------------------+---------------------------------------------+
```

1. **Salt:** 16 cryptographically random bytes generated via `os.urandom(16)`.
2. **Nonce / IV:** 12 cryptographically random bytes generated via `os.urandom(12)`.
3. **Ciphertext & Tag:** AES-GCM (Galois/Counter Mode) encrypts the plaintext and appends a 16-byte authentication tag.
4. **Tamper Proofing:** If an attacker alters any byte in the ciphertext or salt/nonce, the Galois Message Authentication Code (GMAC) fails verification and raises `cryptography.exceptions.InvalidTag`.

---

### 5.3 Argon2id Key Derivation Function

Passwords are converted into 256-bit symmetric keys using the **Argon2id** algorithm:

$$\text{Key} = \text{Argon2id}(\text{Password}, \text{Salt}, t=3, m=65536\text{ KiB}, p=4, \text{hash\_len}=32)$$

- **Time Cost ($t$):** `3` iterations.
- **Memory Cost ($m$):** `65,536 KiB` (64 MB of RAM required per derivation).
- **Parallelism ($p$):** `4` parallel threads.
- **Resistance:** Designed to prevent brute-force attacks using GPUs, FPGAs, or custom ASICs.

---

## 📡 Complete REST API Specification

### 1. System Endpoints

#### `GET /health`
- **Description:** Basic liveness probe.
- **Response:** `200 OK`
  ```json
  { "status": "ok", "app": "StegaVault" }
  ```

#### `GET /health/ready`
- **Description:** Database connectivity readiness check.
- **Response:** `200 OK`
  ```json
  { "status": "ready" }
  ```

---

### 2. Authentication Endpoints (`/api/v1/auth`)

#### `POST /api/v1/auth/register`
- **Request Body (JSON):**
  ```json
  {
    "username": "agent007",
    "email": "agent@stegavault.io",
    "password": "SecurePassword#2026"
  }
  ```
- **Response:** `201 Created`
  ```json
  {
    "id": "c1f7a288-0f08-410a-b28f-7d13b4fa8d91",
    "username": "agent007",
    "email": "agent@stegavault.io",
    "role": "user",
    "is_active": true,
    "created_at": "2026-11-28T23:00:00Z"
  }
  ```

#### `POST /api/v1/auth/login`
- **Request Body (JSON):**
  ```json
  {
    "email": "agent@stegavault.io",
    "password": "SecurePassword#2026"
  }
  ```
- **Response:** `200 OK`
  ```json
  {
    "access_token": "eyJhbGciOiJIUzI1Ni...",
    "refresh_token": "eyJhbGciOiJIUzI1Ni...",
    "token_type": "bearer"
  }
  ```

#### `POST /api/v1/auth/refresh`
- **Request Body (JSON):**
  ```json
  { "refresh_token": "eyJhbGciOiJIUzI1Ni..." }
  ```
- **Response:** `200 OK` (returns new access and refresh token pair).

#### `GET /api/v1/auth/me`
- **Headers:** `Authorization: Bearer <access_token>`
- **Response:** `200 OK` (returns current user profile).

#### `PUT /api/v1/auth/profile`
- **Headers:** `Authorization: Bearer <access_token>`
- **Request Body (JSON):**
  ```json
  { "username": "agent008", "email": "newemail@stegavault.io" }
  ```
- **Response:** `200 OK`

#### `POST /api/v1/auth/change-password`
- **Headers:** `Authorization: Bearer <access_token>`
- **Request Body (JSON):**
  ```json
  {
    "current_password": "SecurePassword#2026",
    "new_password": "UltraSecurePassword#2027"
  }
  ```
- **Response:** `200 OK`

#### `DELETE /api/v1/auth/account`
- **Headers:** `Authorization: Bearer <access_token>`
- **Description:** Permanently deletes account and cascades deletion of all audit logs.
- **Response:** `204 No Content`

---

### 3. Steganography Endpoints (`/api/v1/stego`)

#### `POST /api/v1/stego/capacity` (Image)
- **Headers:** `Authorization: Bearer <token>`
- **Body (`multipart/form-data`):** `cover` (Image file)
- **Response:** `200 OK`
  ```json
  { "max_payload_bytes": 737268 }
  ```

#### `POST /api/v1/stego/hide` (Image)
- **Headers:** `Authorization: Bearer <token>`
- **Body (`multipart/form-data`):**
  - `cover`: Image file (PNG/JPG/BMP)
  - `secret`: String text to conceal
  - `password`: String (optional passphrase)
- **Response:** Binary Stream (`image/png`)
  - **Headers:**
    - `Content-Disposition: attachment; filename="<original>_veiled.png"`
    - `X-StegaVault-Encrypted: true|false`
    - `X-StegaVault-Payload-Bytes: <int>`

#### `POST /api/v1/stego/extract` (Image)
- **Headers:** `Authorization: Bearer <token>`
- **Body (`multipart/form-data`):**
  - `stego`: Steganographic PNG image
  - `password`: String (optional passphrase)
- **Response:** `200 OK`
  ```json
  {
    "secret": "Classified rendezvous at coordinates 45.109, -12.304",
    "encrypted": true,
    "compressed": true,
    "bytes": 52
  }
  ```

#### `POST /api/v1/stego/capacity/audio`
- **Headers:** `Authorization: Bearer <token>`
- **Body (`multipart/form-data`):** `cover` (WAV/MP3 file)
- **Response:** `200 OK`
  ```json
  { "max_payload_bytes": 529200 }
  ```

#### `POST /api/v1/stego/hide/audio`
- **Headers:** `Authorization: Bearer <token>`
- **Body (`multipart/form-data`):**
  - `cover`: Audio file (WAV/MP3)
  - `secret`: String text (optional if `secret_image` provided)
  - `secret_image`: Image file (optional if `secret` provided)
  - `password`: String (optional passphrase)
- **Response:** Binary Stream (`audio/wav` or `audio/mpeg`)
  - **Header:** `Content-Disposition: attachment; filename="stego_<name>.wav"`

#### `POST /api/v1/stego/extract/audio`
- **Headers:** `Authorization: Bearer <token>`
- **Body (`multipart/form-data`):**
  - `stego_file`: Stego audio file
  - `password`: String (optional)
- **Response:**
  - If text payload: `200 OK` JSON `{"secret": "...", "encrypted": true, "bytes": 104}`
  - If image payload: Binary Stream (`application/octet-stream`)

#### `POST /api/v1/stego/capacity/video`
- **Headers:** `Authorization: Bearer <token>`
- **Body (`multipart/form-data`):** `cover` (MP4/AVI file)
- **Response:** `200 OK`
  ```json
  { "max_payload_bytes": 14256000 }
  ```

#### `POST /api/v1/stego/hide/video`
- **Headers:** `Authorization: Bearer <token>`
- **Body (`multipart/form-data`):**
  - `cover`: Video file (MP4/AVI)
  - `secret`: String text (optional)
  - `secret_image`: Image file (optional)
  - `password`: String (optional)
- **Response:** Binary Stream (`video/x-msvideo`)
  - **Header:** `Content-Disposition: attachment; filename="stego_<name>.avi"`

#### `POST /api/v1/stego/extract/video`
- **Headers:** `Authorization: Bearer <token>`
- **Body (`multipart/form-data`):**
  - `stego_file`: Stego AVI video file
  - `password`: String (optional)
- **Response:**
  - If text payload: `200 OK` JSON `{"secret": "...", "encrypted": true, "bytes": 120}`
  - If image payload: Binary Stream (`application/octet-stream`)

---

### 4. Operations History Endpoints (`/api/v1/history`)

#### `GET /api/v1/history`
- **Headers:** `Authorization: Bearer <token>`
- **Query Params:** `limit` (default 50), `offset` (default 0), `module` (`image`|`audio`|`video`), `action` (`hide`|`extract`)
- **Response:** `200 OK`
  ```json
  {
    "total": 1,
    "items": [
      {
        "id": "a9e6d421-2e64-4e4b-9721-c4f4a34b4194",
        "module": "video",
        "action": "hide",
        "filename": "mission_briefing.mp4",
        "output_filename": "stego_mission_briefing.avi",
        "message_length": 256,
        "file_size": 45120300,
        "status": "success",
        "created_at": "2026-11-28T22:45:10Z"
      }
    ]
  }
  ```

#### `GET /api/v1/history/stats`
- **Headers:** `Authorization: Bearer <token>`
- **Response:** `200 OK`
  ```json
  {
    "total_operations": 42,
    "total_hidden": 28,
    "total_extracted": 14,
    "success_rate": 97.6,
    "image_count": 22,
    "audio_count": 12,
    "video_count": 8
  }
  ```

#### `DELETE /api/v1/history/{entry_id}`
- **Headers:** `Authorization: Bearer <token>`
- **Response:** `204 No Content`

---

## 💻 Frontend Architecture & 3D Visualizer

### Component & Routing Tree (`frontend/src`)

```
App.tsx
├── CinematicIntro (3D onboarding, canvas with Portal, Eye, MountainTerrain, Aurora)
└── Routes
    ├── Public
    │   ├── /          ── Landing.tsx
    │   │                 ├── HeroSection.tsx (HeroScene 3D canvas)
    │   │                 ├── RevealSection.tsx (RevealCanvas interactive stego scanner)
    │   │                 ├── HowItWorksSection.tsx
    │   │                 ├── MediaDimensionsSection.tsx
    │   │                 ├── SecuritySection.tsx (ShieldScene 3D canvas)
    │   │                 ├── AboutSection.tsx
    │   │                 ├── FinalCTASection.tsx
    │   │                 └── LandingFooter.tsx
    │   ├── /preview   ── Preview3D.tsx (Three.js isolated testing sandbox)
    │   ├── /login     ── Login.tsx
    │   └── /register  ── Register.tsx
    │
    └── Protected (Wrapped in ProtectedRoute & AppLayout)
        ├── /dashboard     ── Dashboard.tsx (Live KPI metrics & recent activity)
        ├── /stego/image   ── ImageHide.tsx (Image LSB Studio)
        ├── /stego/audio   ── AudioHide.tsx (Audio LSB Studio)
        ├── /stego/video   ── VideoHide.tsx (Video LSB Studio)
        ├── /stego/extract ── ImageExtract.tsx (Universal Multi-Media Extractor)
        ├── /history       ── History.tsx (Paginated audit logs with search)
        ├── /settings      ── Settings.tsx (Profile, password, account deletion)
        ├── /help          ── Help.tsx (Steganography and crypto documentation)
        └── /admin         ── Admin.tsx (Admin-only system status)
```

### Axios Auto-Refresh Token Interceptor (`frontend/src/lib/api.ts`)

```
   HTTP Request
        │
        ▼
   [ Add Bearer Token ] ──▶ Send to API
                                │
        ┌───────────────────────┴───────────────────────┐
   Status 200                                       Status 401 (Token Expired)
        │                                               │
   Return Data                             [ Is Refresh in Progress? ]
                                            ├── YES: Queue request into failedQueue
                                            └── NO:  Lock isRefreshing = true
                                                     Call /auth/refresh
                                                     Update localStorage & Zustand
                                                     Flush & Retry all queued requests
```

---

## 🗄️ Database Schema & Data Models

### Entity Relationship Diagram

```mermaid
erDiagram
    users ||--o{ history : "logs stego actions"
    users ||--o{ login_logs : "records login attempts"

    users {
        uuid id PK
        string email UK
        string username UK
        string password_hash
        string role
        boolean is_active
        string totp_secret
        boolean totp_enabled
        datetime last_login
        datetime created_at
    }

    history {
        uuid id PK
        uuid user_id FK
        string module
        string action
        string filename
        string output_filename
        integer message_length
        integer file_size
        string status
        datetime created_at
    }

    login_logs {
        uuid id PK
        uuid user_id FK
        string email
        string status
        string reason
        string ip_address
        string user_agent
        datetime created_at
    }
```

---

## 📁 Codebase Structure & Directory Tree

### 9.1 Annotated Directory Tree

```
stegavault/
├── app/                              # FastAPI Delivery Layer & API Application
│   ├── modules/                      # Feature modules (Domain-driven vertical slices)
│   │   ├── auth/                     # Authentication, RBAC & user management
│   │   │   ├── deps.py               # FastAPI Depends injectors (get_current_user, get_current_admin)
│   │   │   ├── exceptions.py         # Auth-specific exceptions (InvalidCredentials, TokenExpired)
│   │   │   ├── jwt.py                # JWT creation, decoding, token expiration validation
│   │   │   ├── models.py             # User and LoginLog SQLAlchemy ORM entities
│   │   │   ├── router.py             # HTTP routes (/register, /login, /refresh, /me, /profile, /change-password, /account)
│   │   │   ├── schemas.py            # Pydantic schemas for requests, responses, tokens
│   │   │   └── service.py            # Argon2id password hashing, user registration, authentication logic
│   │   ├── crypto/                   # Crypto layer bridge for app services
│   │   ├── history/                  # Audit trail and metrics module
│   │   │   ├── models.py             # History SQLAlchemy ORM entity
│   │   │   ├── router.py             # HTTP routes (/history, /history/stats, /history/{id})
│   │   │   ├── schemas.py            # Pydantic schemas for paginated history and KPI stats
│   │   │   └── service.py            # Audit logging service, KPI aggregation queries, deletion
│   │   ├── media/                    # Media handling adapters
│   │   │   ├── audio/validator.py    # Audio MIME and size validation
│   │   │   └── image/                # Image handler, preview generator & validator
│   │   └── stego/                    # Steganography API endpoints
│   │       └── router.py             # HTTP routes for capacity, hide & extract (Image, Audio, Video)
│   ├── shared/                       # Cross-cutting shared concerns
│   │   ├── exceptions.py             # Base AppError and HTTP error hierarchy
│   │   └── logging.py                # Structured console logging configuration
│   ├── config.py                     # Pydantic Settings (ENV, JWT, Argon2id, size limits, CORS)
│   ├── database.py                   # Async SQLAlchemy engine, sessionmaker, Base ORM class
│   └── main.py                       # FastAPI factory, lifespan, CORS, GZip, routers mounting
│
├── backend/                          # Pure Computational Core (Zero Web / DB Dependencies)
│   ├── crypto/                       # Cryptographic Engine
│   │   ├── aes_gcm.py                # Argon2id KDF + AES-256-GCM AEAD encryption/decryption
│   │   └── interface.py              # CryptoEngine interface & EncryptedPayload dataclass
│   ├── media/                        # Media Carrier Format Validators
│   │   ├── audio/validator.py        # Validates WAV/MP3 magic bytes, frame sync & ID3 tags
│   │   ├── image/validator.py        # Validates PNG/JPG/BMP magic bytes via puremagic
│   │   └── video/validator.py        # Validates AVI/MP4 container headers (RIFF/AVI, ftyp)
│   ├── stego/                        # Steganography Computational Algorithms
│   │   ├── audio_service.py          # Audio Stego Service (MP3->WAV transcoding, LSB embedding)
│   │   ├── base.py                   # StegoEngine abstract base class
│   │   ├── capacity.py               # Mathematical capacity calculation functions
│   │   ├── exceptions.py             # Stego exceptions (CapacityExceededError, CorruptedPayloadError)
│   │   ├── lsb.py                    # 2D Image LSB Engine (NumPy uint8 raster bit masking)
│   │   ├── lsb_audio.py              # 16-bit PCM Audio LSB Engine (soundfile / NumPy int16)
│   │   ├── lsb_video.py              # Lossless Video LSB Engine (OpenCV FFV1/HuffYUV AVI)
│   │   ├── payload.py                # 12-byte wire format wrapper (SVENC1: magic, flags, length)
│   │   ├── service.py                # Image Stego Service (compression fallback, crypto, embedding)
│   │   └── video_service.py          # Video Stego Service (payload wrapping, encryption, LSB embed)
│   ├── .env                          # Backend environment variables
│   └── requirements.txt              # Python package dependencies
│
├── frontend/                         # Modern React 19 Single-Page Web Client
│   ├── src/
│   │   ├── components/
│   │   │   ├── landing/              # Landing page marketing & showcase sections
│   │   │   │   ├── AboutSection.tsx           # StegaVault mission and technical overview
│   │   │   │   ├── FinalCTASection.tsx        # Call-to-action banner
│   │   │   │   ├── HeroSection.tsx            # Hero banner embedding the 3D HeroScene
│   │   │   │   ├── HowItWorksSection.tsx      # Step-by-step visual steganography breakdown
│   │   │   │   ├── LandingFooter.tsx          # Footer navigation and copyright
│   │   │   │   ├── LandingNav.tsx             # Public top navbar with auth links
│   │   │   │   ├── LegalDialog.tsx            # Terms of service and privacy modals
│   │   │   │   ├── MediaDimensionsSection.tsx # Interactive Image, Audio, Video dimensions
│   │   │   │   ├── RevealCanvas.tsx           # Canvas with dynamic hover/scratch stego scanner
│   │   │   │   ├── RevealSection.tsx          # Reveal demo wrapper section
│   │   │   │   ├── SecuritySection.tsx        # Security spotlight embedding ShieldScene 3D
│   │   │   │   ├── VaultMark.tsx              # Vector SVG branding vault logo mark
│   │   │   │   ├── hooks.ts                   # Reduced motion, intersection & dimension hooks
│   │   │   │   └── primitives.tsx             # Section headings, badges, gradient typography
│   │   │   ├── layout/               # Application navigation and layout wrappers
│   │   │   │   ├── AdminRoute.tsx             # Guard allowing only role='admin'
│   │   │   │   ├── AppLayout.tsx              # Main dashboard frame with sidebar & top navigation
│   │   │   │   ├── ProtectedRoute.tsx         # Guard redirecting unauthenticated users to /login
│   │   │   │   └── TopNav.tsx                 # Header with user avatar, profile menu & logout
│   │   │   ├── three/                # Three.js / React Three Fiber (R3F) 3D Scenes
│   │   │   │   ├── intro/                     # First-time onboarding sequence
│   │   │   │   │   └── IntroScene.tsx         # Camera choreography, terrain, vault door
│   │   │   │   ├── landing/                   # 3D scenes for the landing page
│   │   │   │   │   ├── HeroScene.tsx          # 3D interactive vault cube with orbital particles
│   │   │   │   │   └── ShieldScene.tsx        # 3D holographic wireframe security shield
│   │   │   │   ├── shared/                    # Reusable 3D meshes and shader components
│   │   │   │   │   ├── Aurora.tsx             # Procedural OpenGL aurora shader
│   │   │   │   │   ├── CrypticEye.tsx         # Procedural pulsing cryptic eye mesh
│   │   │   │   │   ├── DigitalPlanet.tsx      # Wireframe glowing globe
│   │   │   │   │   ├── MountainTerrain.tsx    # Low-poly wireframe mountain terrain
│   │   │   │   │   ├── Portal.tsx             # Glowing interdimensional portal mesh
│   │   │   │   │   ├── SnowParticles.tsx      # Atmospheric snow particle system
│   │   │   │   │   └── VaultDoor.tsx          # Multi-gear mechanical vault door mesh
│   │   │   │   ├── BinaryStreams.tsx          # Floating vertical binary green streams
│   │   │   │   ├── CameraRig.tsx              # Mouse-following camera parallax controller
│   │   │   │   ├── HeroImage.tsx              # 3D texture projection mesh
│   │   │   │   ├── PixelGrid.tsx              # Interactive pixel grid visualizer
│   │   │   │   ├── Scene.tsx                  # Base Three.js canvas setup
│   │   │   │   ├── SecretText.tsx             # 3D floating encrypted text glyphs
│   │   │   │   └── gridConstants.ts           # Grid layout and math constants
│   │   │   ├── ui/                   # Reusable Cyberpunk Design System Components
│   │   │   │   ├── Badge.tsx                  # Status and module badge pills
│   │   │   │   ├── BinaryRain.tsx             # Matrix-style falling code animation
│   │   │   │   ├── Card.tsx                   # Dark-themed container card
│   │   │   │   ├── Dropzone.tsx               # Drag-and-drop file upload zone
│   │   │   │   ├── GlassCard.tsx              # Frosted glass card with glow border
│   │   │   │   └── KpiCard.tsx                # Metric indicator card with trend arrows
│   │   │   ├── CapacityModal.tsx     # Carrier capacity inspector and guidance modal
│   │   │   ├── CinematicIntro.tsx    # First-time onboarding 3D intro overlay
│   │   │   └── Loader.tsx            # Cyberpunk Matrix loader with status messages
│   │   ├── lib/                      # Utilities & API Client
│   │   │   ├── api.ts                # Axios instance with auto-refresh token queue
│   │   │   └── three/proceduralTextures.ts # Canvas-generated procedural noise textures
│   │   ├── pages/                    # React Router Page Views
│   │   │   ├── Admin.tsx             # System diagnostics & administration
│   │   │   ├── AudioHide.tsx         # Audio Stego Studio (WAV/MP3 hiding)
│   │   │   ├── ComingSoon.tsx        # Placeholder for Steganalysis scanner
│   │   │   ├── Dashboard.tsx         # User portal, KPIs, quick actions & recent history
│   │   │   ├── ForgotPassword.tsx    # Password recovery request form
│   │   │   ├── Help.tsx              # Cryptography and steganography guides & FAQ
│   │   │   ├── History.tsx           # Full audit log with filters and deletion
│   │   │   ├── ImageExtract.tsx      # Universal Extractor for Image, Audio, and Video
│   │   │   ├── ImageHide.tsx         # Image Stego Studio (PNG/JPG hiding)
│   │   │   ├── Landing.tsx           # Public marketing and 3D demonstration landing page
│   │   │   ├── Login.tsx             # User login form
│   │   │   ├── NotFound.tsx          # 404 error page
│   │   │   ├── Preview3D.tsx         # Dedicated canvas preview sandbox
│   │   │   ├── Register.tsx          # New user account registration
│   │   │   ├── Settings.tsx          # Account settings, profile update, password change
│   │   │   ├── TwoFactor.tsx         # Two-factor authentication verification
│   │   │   ├── VerifyOTP.tsx         # One-time passcode verification
│   │   │   └── VideoHide.tsx         # Video Stego Studio (MP4/AVI lossless hiding)
│   │   ├── store/                    # Global State Management
│   │   │   └── authStore.ts          # Zustand store for user auth, tokens & profile
│   │   ├── styles/                   # Stylesheets
│   │   │   └── landing.css           # Custom animations, glows, and layout styles
│   │   ├── types/                    # TypeScript interfaces & types
│   │   │   └── index.ts              # User, Token, Stego and History types
│   │   ├── App.tsx                   # Router layout, route guards, cinematic intro gating
│   │   ├── index.css                 # Tailwind CSS v4 directives & theme variables
│   │   └── main.tsx                  # Application entry point
│   ├── index.html                    # Single page HTML entry
│   ├── package.json                  # Frontend scripts & npm dependencies
│   ├── tsconfig.json                 # TypeScript compiler configuration
│   └── vite.config.ts                # Vite build and plugin setup
│
├── tests/                            # Automated Regression Test Suites
│   └── test_video_stego.py           # Unittest suite for video stego roundtrips & capacity
│
├── .gitignore                        # Git ignore patterns (.venv, node_modules, temp files)
├── package.json                      # Root workspace scripts and dependencies
├── package-lock.json                 # Locked npm dependencies
└── README.md                         # Complete project documentation & guide
```

---

### 9.2 Comprehensive File-by-File Map

| Path | Purpose & Responsibilities |
| :--- | :--- |
| `app/main.py` | FastAPI application initialization, CORS middleware, GZip, global exception handlers, lifespan database connection. |
| `app/config.py` | Pydantic Settings management; loads `.env`, validates JWT parameters, file size limits, CORS origins. |
| `app/database.py` | Async SQLAlchemy engine creation, sessionmaker (`get_db`), declarative base model. |
| `app/modules/auth/deps.py` | Authentication dependency injection (`get_current_user`, `get_current_admin`). |
| `app/modules/auth/jwt.py` | JWT token generation (`create_access_token`, `create_refresh_token`), verification, claims decoding. |
| `app/modules/auth/models.py` | SQLAlchemy ORM models for `User` and `LoginLog`. |
| `app/modules/auth/router.py` | Auth route controllers: register, login, refresh, profile, change password, delete account. |
| `app/modules/auth/schemas.py` | Pydantic validation schemas for auth requests and responses. |
| `app/modules/auth/service.py` | Argon2id password hashing, user registration, authentication, login audit logging. |
| `app/modules/history/models.py` | SQLAlchemy ORM model for `History`. |
| `app/modules/history/router.py` | History route controllers: paginated listing, aggregated statistics, entry deletion. |
| `app/modules/history/service.py` | History operations logger (`log_operation`), stats aggregation query, deletion logic. |
| `app/modules/stego/router.py` | All Steganography API endpoints for Image, Audio, and Video (capacity, hide, extract). |
| `backend/crypto/aes_gcm.py` | Argon2id KDF derivation and AES-256-GCM AEAD encryption/decryption container. |
| `backend/crypto/interface.py` | Abstract `CryptoEngine` interface definition and `EncryptedPayload` dataclass. |
| `backend/media/image/validator.py` | Validates image magic bytes via `puremagic`, size limits, and allowed MIME types. |
| `backend/media/audio/validator.py` | Validates audio files, detects WAV vs MP3 via frame sync and ID3 headers. |
| `backend/media/video/validator.py` | Validates video container headers (`RIFF...AVI `, `ftyp...mp4`). |
| `backend/stego/payload.py` | 12-byte wire format wrapper (`wrap`, `unwrap`, `parse_header`), magic constants, flag masks. |
| `backend/stego/lsb.py` | 2D Image LSB Engine utilizing NumPy arrays and Pillow. |
| `backend/stego/lsb_audio.py` | Audio LSB Engine reading and writing 16-bit PCM WAV samples via `soundfile`. |
| `backend/stego/lsb_video.py` | Video LSB Engine encoding lossless frames using OpenCV with FFV1/HuffYUV. |
| `backend/stego/service.py` | Image Steganography Service: handles compression fallback, encryption, capacity checks. |
| `backend/stego/audio_service.py` | Audio Steganography Service: handles MP3 to WAV transcoding, metadata stripping, encryption. |
| `backend/stego/video_service.py` | Video Steganography Service: wire protocol packaging, cross-media flag handling, encryption. |
| `tests/test_video_stego.py` | Automated regression test suite for video capacity, roundtrips, odd dimensions, and auth tags. |

---

## 🛠️ Local Development & Setup Guide

### 1. Prerequisites
- **Python:** 3.10 to 3.14.
- **Node.js:** 18.0.0 or higher (LTS recommended).
- **FFmpeg:** Required for audio transcoding and video frame extraction.
  - **Windows:** `winget install Gyan.FFmpeg`
  - **macOS:** `brew install ffmpeg`
  - **Linux (Ubuntu/Debian):** `sudo apt update && sudo apt install -y ffmpeg`
  - *Verify:* `ffmpeg -version`
- **Database:** PostgreSQL (or local SQLite for zero-config testing).

---

### 2. Backend Installation

1. **Clone & Create Virtual Environment:**
   ```bash
   cd stegavault
   python -m venv .venv
   ```

2. **Activate Environment:**
   - **Windows (PowerShell):**
     ```powershell
     .\.venv\Scripts\Activate.ps1
     ```
   - **macOS / Linux:**
     ```bash
     source .venv/bin/activate
     ```

3. **Install Dependencies:**
   ```bash
   pip install -r backend/requirements.txt
   ```

4. **Environment Setup:**
   Create a `.env` file in `backend/.env` (or root `.env`):
   ```ini
   APP_NAME=StegaVault
   ENV=development
   DEBUG=True

   # Database (PostgreSQL recommended; SQLite supported for testing)
   DATABASE_URL=postgresql+asyncpg://postgres:your_password@localhost:5432/stegavault
   # For local SQLite:
   # DATABASE_URL=sqlite+aiosqlite:///./stegavault.db

   # JWT Secret Key (Generate with: openssl rand -hex 32)
   JWT_SECRET=replace-with-a-64-character-random-hex-string
   JWT_ALGORITHM=HS256
   ACCESS_TOKEN_EXPIRE_MINUTES=15
   REFRESH_TOKEN_EXPIRE_DAYS=7

   # Argon2id Parameters
   ARGON2_TIME_COST=3
   ARGON2_MEMORY_COST=65536
   ARGON2_PARALLELISM=4

   # File Size Constraints (in Megabytes)
   MAX_IMAGE_SIZE_MB=25
   MAX_AUDIO_SIZE_MB=50
   MAX_VIDEO_SIZE_MB=100

   # Allowed CORS Origins
   CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
   ```

5. **Start FastAPI ASGI Server:**
   ```bash
   uvicorn app.main:app --reload --port 8618
   ```
   - Interactive OpenAPI Docs: [http://127.0.0.1:8618/docs](http://127.0.0.1:8618/docs)
   - Liveness Probe: [http://127.0.0.1:8618/health](http://127.0.0.1:8618/health)

---

### 3. Frontend Installation

1. **Navigate to Frontend Directory:**
   ```bash
   cd frontend
   ```

2. **Install Node Modules:**
   ```bash
   npm install
   ```

3. **Configure Frontend Environment:**
   Create a `frontend/.env` file:
   ```ini
   VITE_API_URL=http://127.0.0.1:8618
   ```

4. **Start Vite Development Server:**
   ```bash
   npm run dev
   ```
   - Application URL: [http://localhost:5173](http://localhost:5173)

---

## 🧪 Testing & Verification

The repository contains an automated regression test suite targeting the video steganography engine, multi-frame roundtrips, odd dimensions, capacity bounds, and cryptographic validation.

Run the tests from the repository root:
```bash
python -m unittest discover -s tests -v
```

### Key Test Cases in [`tests/test_video_stego.py`](tests/test_video_stego.py):
- `test_capacity_is_positive_and_reserves_wire_overhead`: Verifies wire header and crypto reserve calculations.
- `test_multiframe_roundtrip`: Embeds a $10,000$-byte payload spanning multiple video frames and verifies roundtrip identity.
- `test_odd_dimensions_roundtrip`: Verifies that odd dimensions (e.g. $161 \times 121$) are padded without bit corruption.
- `test_exact_capacity_roundtrip`: Fills a video carrier to 100% capacity and confirms extraction.
- `test_over_capacity_is_rejected_before_writing`: Ensures payloads exceeding capacity raise `CapacityExceededError` before touching disk.
- `test_service_encrypted_roundtrip`: Verifies AES-256-GCM password-protected embedding and decrypts with correct password.
- `test_wrong_password_rejected`: Ensures incorrect passwords raise an exception without leaking plaintext.
- `test_image_payload_sets_flag`: Tests binary image embedding with `FLAG_IMAGE` ($0\text{x}04$) preservation.

---

## ⚠️ Troubleshooting & Failure Modes

| Error / Symptom | Root Cause | Resolution |
| :--- | :--- | :--- |
| **`No StegaVault payload detected`** | The file does not have the `SVENC1:` 7-byte magic signature in its LSBs. | Ensure the uploaded file is an unmodified stego file produced by StegaVault. If transmitted over chat apps (WhatsApp, Discord, Slack), send as an **uncompressed document** to prevent recompression. |
| **`Wrong password or corrupted data`** | AES-GCM authentication tag verification failed. | Check that the password matches the one used during embedding. Ensure the carrier file was not re-encoded or altered. |
| **`Payload too large for carrier`** | Payload byte length exceeds carrier capacity. | Use a larger image, higher-resolution video, or longer audio file, or shorten the secret text. |
| **`Could not create a lossless stego video`** | Neither `FFV1` nor `HFYU` codec was available in the local OpenCV/FFmpeg build. | Ensure FFmpeg is installed and added to the system `PATH`. Reinstall `opencv-python` to ensure standard codec backends are available. |
| **`Cannot detect file type: puremagic.PureError`** | The uploaded file is empty, corrupted, or has an invalid header. | Verify the file plays/opens in VLC or an image viewer before uploading. |
| **`CORS Error in Browser`** | The frontend origin is not in the backend's allowed list. | Update `CORS_ORIGINS` in `backend/.env` to include your frontend URL (e.g., `http://localhost:5173`). |

---

## 📜 License
StegaVault is open-source software licensed under the **MIT License**.
