import asyncio
import logging
import tempfile
from contextlib import suppress
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, UploadFile, HTTPException
from fastapi.responses import Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.modules.auth.deps import get_current_user
from app.modules.auth.models import User
from app.modules.history.service import log_operation
from backend.stego import payload as stego_payload
from backend.stego.exceptions import CapacityExceededError

# Image Imports
from backend.media.image.validator import validate_image
from backend.stego.capacity import image_capacity_bytes
from backend.stego.service import StegoService

# Audio Imports
from backend.media.audio.validator import validate_audio
from backend.stego.audio_service import AudioStegoService

# Video Imports
from backend.media.video.validator import validate_video
from backend.stego.video_service import VideoStegoService

router = APIRouter(prefix="/stego", tags=["stego"])

logger = logging.getLogger(__name__)

_stego_service: StegoService | None = None
_audio_service = AudioStegoService()
_video_service = VideoStegoService()


async def _log_video_failure(
    db: AsyncSession,
    user: User,
    action: str,
    filename: str,
    file_size: int | None = None,
) -> None:
    """Best-effort audit log; never mask the original video error."""
    with suppress(Exception):
        await log_operation(
            db,
            user_id=user.id,
            module="video",
            action=action,
            filename=filename,
            file_size=file_size,
            status="failed",
        )

def set_stego_service(svc: StegoService) -> None:
    global _stego_service
    _stego_service = svc

def get_stego_service() -> StegoService:
    if _stego_service is None:
        raise RuntimeError("StegoService not initialized")
    return _stego_service

# ============================================================
# IMAGE ENDPOINTS
# ============================================================
@router.post("/capacity")
async def capacity(cover: UploadFile = File(...), _: User = Depends(get_current_user)):
    with tempfile.TemporaryDirectory() as tmp:
        cover_path = Path(tmp) / "cover.png"
        cover_path.write_bytes(await cover.read())
        validate_image(cover_path)
        max_bytes = await asyncio.to_thread(image_capacity_bytes, cover_path)
    return {"max_payload_bytes": max_bytes}

@router.post("/hide")
async def hide(
    cover: UploadFile = File(...),
    secret: str = Form(None),
    secret_image: UploadFile = File(None),
    password: str = Form(None),
    current: User = Depends(get_current_user),
    service: StegoService = Depends(get_stego_service),
    db: AsyncSession = Depends(get_db),
):
    filename = cover.filename or "cover.png"
    stem = Path(filename).stem
    
    if secret_image:
        secret_bytes = await secret_image.read()
    elif secret:
        secret_bytes = secret.encode("utf-8")
    else:
        raise HTTPException(status_code=400, detail="Secret text or image is required")

    try:
        with tempfile.TemporaryDirectory() as tmp:
            cover_path = Path(tmp) / "cover.png"
            output_path = Path(tmp) / "stego.png"
            cover_path.write_bytes(await cover.read())
            validate_image(cover_path)
            result = await asyncio.to_thread(service.hide, cover_path, secret_bytes, password, output_path)
            stego_bytes = output_path.read_bytes()
    except Exception as e:
        await log_operation(db, user_id=current.id, module="image", action="hide", filename=filename, status="failed")
        raise e
        
    out_name = f"{stem}_veiled.png"
    await log_operation(db, user_id=current.id, module="image", action="hide", filename=filename, output_filename=out_name, message_length=len(secret_bytes), file_size=len(stego_bytes))
    
    return Response(
        content=stego_bytes, 
        media_type="image/png", 
        headers={
            "Content-Disposition": f'attachment; filename="{out_name}"', 
            "X-StegaVault-Encrypted": str(result["encrypted"]).lower(), 
            "X-StegaVault-Payload-Bytes": str(result["payload_bytes"])
        }
    )

@router.post("/extract")
async def extract(stego: UploadFile = File(...), password: str = Form(None), current: User = Depends(get_current_user), service: StegoService = Depends(get_stego_service), db: AsyncSession = Depends(get_db)):
    filename = stego.filename or "stego.png"
    file_bytes = await stego.read()
    
    try:
        with tempfile.TemporaryDirectory() as tmp:
            stego_path = Path(tmp) / "stego.png"
            stego_path.write_bytes(file_bytes)
            validate_image(stego_path)
            result = await asyncio.to_thread(service.extract, stego_path, password)
    except Exception as e:
        await log_operation(db, user_id=current.id, module="image", action="extract", filename=filename, file_size=len(file_bytes), status="failed")
        raise e
        
    await log_operation(db, user_id=current.id, module="image", action="extract", filename=filename, message_length=len(result["secret"]), file_size=len(file_bytes))
    
    body = result["secret"]
    
    # Try to decode as text. If it fails, it's an image/binary file.
    try:
        secret_text = body.decode("utf-8")
        return {"secret": secret_text, "encrypted": result["encrypted"], "compressed": result["compressed"], "bytes": len(body)}
    except UnicodeDecodeError:
        # Return raw file if it can't be decoded as text
        return Response(content=body, media_type="application/octet-stream")


# ============================================================
# AUDIO ENDPOINTS
# ============================================================
@router.post("/capacity/audio")
async def capacity_audio(cover: UploadFile = File(...), current_user: User = Depends(get_current_user)):
    content = await cover.read()
    try:
        validated = validate_audio(content, cover.filename or "audio.wav")
        cap = _audio_service.engine.capacity_bytes(validated.data)
        return {"max_payload_bytes": cap}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/hide/audio")
async def hide_audio(
    cover: UploadFile = File(...),
    secret: str = Form(None),
    secret_image: UploadFile = File(None),
    password: str = Form(None),
    current: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    filename = cover.filename or "audio.wav"
    content = await cover.read()
    
    try:
        validated = validate_audio(content, filename)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    payload = b""
    if secret_image:
        payload = await secret_image.read()
    elif secret:
        payload = secret.encode("utf-8")
    else:
        raise HTTPException(status_code=400, detail="Secret text or image is required")

    with tempfile.TemporaryDirectory() as tmp:
        cover_path = Path(tmp) / filename
        output_path = Path(tmp) / f"stego_{filename}"
        cover_path.write_bytes(validated.data)

        try:
            result = await asyncio.to_thread(_audio_service.hide, cover_path, payload, password, output_path)
            stego_bytes = output_path.read_bytes()
        except Exception as e:
            await log_operation(db, user_id=current.id, module="audio", action="hide", filename=filename, status="failed")
            raise HTTPException(status_code=400, detail=str(e))

    out_name = f"stego_{filename}"
    await log_operation(db, user_id=current.id, module="audio", action="hide", filename=filename, output_filename=out_name, message_length=len(payload), file_size=len(stego_bytes))
    media_type = "audio/mpeg" if filename.endswith(".mp3") else "audio/wav"
    return Response(content=stego_bytes, media_type=media_type, headers={"Content-Disposition": f'attachment; filename="{out_name}"', "X-StegaVault-Encrypted": str(result["encrypted"]).lower()})

@router.post("/extract/audio")
async def extract_audio(
    stego_file: UploadFile = File(...),
    password: str = Form(None),
    current: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    filename = stego_file.filename or "audio.wav"
    content = await stego_file.read()
    
    try:
        validated = validate_audio(content, filename)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    with tempfile.TemporaryDirectory() as tmp:
        stego_path = Path(tmp) / filename
        stego_path.write_bytes(validated.data)
        try:
            result = await asyncio.to_thread(_audio_service.extract, stego_path, password)
        except ValueError as e:
            await log_operation(db, user_id=current.id, module="audio", action="extract", filename=filename, file_size=len(content), status="failed")
            raise HTTPException(status_code=400, detail=str(e))

    body = result["secret"]
    flags = result.get("flags", 0)

    await log_operation(db, user_id=current.id, module="audio", action="extract", filename=filename, message_length=len(body), file_size=len(content))

    if flags & 0x02:
        return Response(content=body, media_type="application/octet-stream")
    
    try:
        secret_text = body.decode("utf-8")
        return {"secret": secret_text, "encrypted": result["encrypted"], "compressed": result["compressed"], "bytes": len(body)}
    except UnicodeDecodeError:
         return Response(content=body, media_type="application/octet-stream")


# ============================================================
# VIDEO ENDPOINTS
# ============================================================
@router.post("/capacity/video")
async def capacity_video(
    cover: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    content = await cover.read()
    try:
        validated = validate_video(content, cover.filename or "video.mp4")
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        cover_path = Path(tmp) / f"cover{validated.ext}"
        cover_path.write_bytes(validated.data)
        try:
            cap = await asyncio.to_thread(_video_service.capacity_bytes, cover_path)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=f"Failed to analyze video: {e}")
        except Exception:
            logger.exception("Video capacity analysis failed for %s", cover.filename)
            raise HTTPException(status_code=500, detail="Failed to analyze video.")

    return {"max_payload_bytes": cap}


@router.post("/hide/video")
async def hide_video(
    cover: UploadFile = File(...),
    secret: str = Form(None),
    secret_image: UploadFile = File(None),
    password: str = Form(None),
    current: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    filename = cover.filename or "video.mp4"
    content = await cover.read()

    try:
        validated = validate_video(content, filename)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    is_image = False
    if secret_image:
        payload = await secret_image.read()
        is_image = True
    elif secret:
        payload = secret.encode("utf-8")
    else:
        raise HTTPException(status_code=400, detail="Secret text or image is required")

    if not payload:
        raise HTTPException(status_code=400, detail="Secret payload is empty")

    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        cover_path = Path(tmp) / f"cover{validated.ext}"
        output_path = Path(tmp) / "stego.avi"
        cover_path.write_bytes(validated.data)

        try:
            result = await asyncio.to_thread(
                _video_service.hide,
                cover_path,
                payload,
                password,
                output_path,
                is_image=is_image,
            )
            stego_bytes = output_path.read_bytes()
        except CapacityExceededError as e:
            await _log_video_failure(db, current, "hide", filename)
            raise HTTPException(status_code=413, detail=str(e))
        except ValueError as e:
            await _log_video_failure(db, current, "hide", filename)
            raise HTTPException(status_code=400, detail=str(e))
        except Exception:
            logger.exception("Video hide failed for %s", filename)
            await _log_video_failure(db, current, "hide", filename)
            raise HTTPException(
                status_code=500, detail="Video embedding failed unexpectedly."
            )

    out_name = f"stego_{Path(filename).stem}.avi"
    try:
        await log_operation(
            db,
            user_id=current.id,
            module="video",
            action="hide",
            filename=filename,
            output_filename=out_name,
            message_length=len(payload),
            file_size=len(stego_bytes),
        )
    except Exception:
        logger.exception("Failed to record video hide history for %s", filename)

    return Response(
        content=stego_bytes,
        media_type="video/x-msvideo",
        headers={
            "Content-Disposition": f'attachment; filename="{out_name}"',
            "X-StegaVault-Encrypted": str(result["encrypted"]).lower(),
        },
    )


@router.post("/extract/video")
async def extract_video(
    stego_file: UploadFile = File(...),
    password: str = Form(None),
    current: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    filename = stego_file.filename or "video.avi"
    content = await stego_file.read()

    try:
        validated = validate_video(content, filename)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        stego_path = Path(tmp) / f"stego{validated.ext}"
        stego_path.write_bytes(validated.data)
        try:
            result = await asyncio.to_thread(
                _video_service.extract, stego_path, password
            )
        except ValueError as e:
            await _log_video_failure(db, current, "extract", filename, len(content))
            raise HTTPException(status_code=400, detail=str(e))
        except Exception:
            logger.exception("Video extract failed for %s", filename)
            await _log_video_failure(db, current, "extract", filename, len(content))
            raise HTTPException(
                status_code=500, detail="Video extraction failed unexpectedly."
            )

    body = result["secret"]
    flags = result.get("flags", 0)

    try:
        await log_operation(
            db,
            user_id=current.id,
            module="video",
            action="extract",
            filename=filename,
            message_length=len(body),
            file_size=len(content),
        )
    except Exception:
        logger.exception("Failed to record video extract history for %s", filename)

    if flags & stego_payload.FLAG_IMAGE:
        return Response(content=body, media_type="application/octet-stream")

    try:
        secret_text = body.decode("utf-8")
        return {
            "secret": secret_text,
            "encrypted": result["encrypted"],
            "compressed": False,
            "bytes": len(body),
        }
    except UnicodeDecodeError:
        return Response(content=body, media_type="application/octet-stream")