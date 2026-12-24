from fastapi import (
    APIRouter,
    UploadFile,
    File,
    Form,
    Depends,
    HTTPException
)

from fastapi.responses import FileResponse

from sqlalchemy.orm import Session

from datetime import datetime, timezone
from pathlib import Path
import shutil
import uuid

from app.database import get_db
from app.models import (
    TimeLapseSession,
    EmbryoFrame,
    DevelopmentEvent
)

from app.config import (
    IMAGE_DIR,
    VIDEO_DIR,
    REPORT_DIR,
    MAX_FILE_SIZE
)

from app.services.image_service import validate_image

from app.services.video_service import extract_frames

from app.services.report_service import create_report


router = APIRouter(
    prefix="/api",
    tags=["Revival IVF"]
)


@router.post("/sessions/images")
async def upload_images(
    patient_code: str = Form(...),
    embryo_code: str = Form(...),
    captured_times: list[str] = Form(...),
    files: list[UploadFile] = File(...),
    db: Session = Depends(get_db)
):

    if len(files) != len(captured_times):
        raise HTTPException(
            status_code=400,
            detail="Provide one capture time per image"
        )

    session = TimeLapseSession(
        patient_code=patient_code,
        embryo_code=embryo_code,
        source_type="images"
    )

    db.add(session)
    db.commit()
    db.refresh(session)

    for upload, time_value in zip(files, captured_times):

        extension = Path(upload.filename or "").suffix.lower()

        if extension not in [".jpg", ".jpeg", ".png"]:
            raise HTTPException(
                status_code=400,
                detail="Only JPG and PNG images are supported"
            )

        content = await upload.read()

        if len(content) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=413,
                detail="Image exceeds maximum upload size"
            )

        filename = f"{uuid.uuid4().hex}{extension}"

        file_path = IMAGE_DIR / filename

        with open(file_path, "wb") as destination:
            destination.write(content)

        if not validate_image(file_path):

            file_path.unlink(missing_ok=True)

            raise HTTPException(
                status_code=400,
                detail="Invalid image"
            )

        try:
            captured_at = datetime.fromisoformat(
                time_value.replace("Z", "+00:00")
            )

            if captured_at.tzinfo is None:
                raise ValueError()

        except ValueError:
            raise HTTPException(
                status_code=400,
                detail="Capture times must include a timezone"
            )

        frame = EmbryoFrame(
            session_id=session.id,
            filename=filename,
            captured_at=captured_at
        )

        db.add(frame)

    db.commit()

    return {
        "message": "Images uploaded successfully",
        "session_id": session.id
    }


@router.post("/sessions/video")
async def upload_video(
    patient_code: str = Form(...),
    embryo_code: str = Form(...),
    file: UploadFile = File(...),
    interval: int = Form(60),
    db: Session = Depends(get_db)
):

    if interval < 1:
        raise HTTPException(
            status_code=400,
            detail="Interval must be positive"
        )

    extension = Path(file.filename or "").suffix.lower()

    if extension not in [".mp4", ".avi", ".mov"]:
        raise HTTPException(
            status_code=400,
            detail="Unsupported video format"
        )

    content = await file.read()

    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Video exceeds maximum upload size"
        )

    filename = f"{uuid.uuid4().hex}{extension}"

    video_path = VIDEO_DIR / filename

    with open(video_path, "wb") as destination:
        destination.write(content)

    session = TimeLapseSession(
        patient_code=patient_code,
        embryo_code=embryo_code,
        source_type="video"
    )

    db.add(session)
    db.commit()
    db.refresh(session)

    try:

        frames = extract_frames(
            video_path,
            IMAGE_DIR / str(session.id),
            interval
        )

        for item in frames:

            frame = EmbryoFrame(
                session_id=session.id,
                filename=f"{session.id}/{item['filename']}",
                elapsed_seconds=item["elapsed_seconds"]
            )

            db.add(frame)

        db.commit()

    except Exception as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    return {
        "message": "Video processed",
        "session_id": session.id,
        "frames_extracted": len(frames)
    }


@router.get("/sessions")
def get_sessions(
    db: Session = Depends(get_db)
):

    sessions = db.query(
        TimeLapseSession
    ).order_by(
        TimeLapseSession.id.desc()
    ).all()

    return [
        {
            "id": item.id,
            "patient_code": item.patient_code,
            "embryo_code": item.embryo_code,
            "source_type": item.source_type,
            "frames": len(item.frames),
            "events": len(item.events)
        }
        for item in sessions
    ]


@router.get("/sessions/{session_id}")
def get_session(
    session_id: int,
    db: Session = Depends(get_db)
):

    session = db.query(
        TimeLapseSession
    ).filter(
        TimeLapseSession.id == session_id
    ).first()

    if not session:
        raise HTTPException(
            status_code=404,
            detail="Session not found"
        )

    return {
        "id": session.id,
        "patient_code": session.patient_code,
        "embryo_code": session.embryo_code,
        "source_type": session.source_type,

        "frames": [
            {
                "id": frame.id,
                "filename": frame.filename,
                "captured_at": (
                    frame.captured_at.isoformat()
                    if frame.captured_at else None
                ),
                "elapsed_seconds": frame.elapsed_seconds
            }
            for frame in session.frames
        ],

        "events": [
            {
                "id": event.id,
                "event_name": event.event_name,
                "notes": event.notes
            }
            for event in session.events
        ]
    }


@router.post("/sessions/{session_id}/events")
def add_event(
    session_id: int,
    event_name: str = Form(...),
    notes: str = Form(""),
    event_time: str = Form(...),
    db: Session = Depends(get_db)
):

    session = db.query(
        TimeLapseSession
    ).filter(
        TimeLapseSession.id == session_id
    ).first()

    if not session:
        raise HTTPException(
            status_code=404,
            detail="Session not found"
        )

    try:
        timestamp = datetime.fromisoformat(
            event_time.replace("Z", "+00:00")
        )

        if timestamp.tzinfo is None:
            raise ValueError()

    except ValueError:
        raise HTTPException(
            status_code=400,
            detail="Event time must include a timezone"
        )

    event = DevelopmentEvent(
        session_id=session_id,
        event_name=event_name,
        event_time=timestamp,
        notes=notes
    )

    db.add(event)
    db.commit()

    return {
        "message": "Event recorded successfully"
    }


@router.get("/sessions/{session_id}/report")
def download_report(
    session_id: int,
    db: Session = Depends(get_db)
):

    session = db.query(
        TimeLapseSession
    ).filter(
        TimeLapseSession.id == session_id
    ).first()

    if not session:
        raise HTTPException(
            status_code=404,
            detail="Session not found"
        )

    report_path = REPORT_DIR / f"session_{session_id}.pdf"

    create_report(session, report_path)

    return FileResponse(
        path=report_path,
        filename=f"revival_ivf_report_{session_id}.pdf",
        media_type="application/pdf"
    )
