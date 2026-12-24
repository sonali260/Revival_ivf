from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from pathlib import Path

from app.database import Base, engine
from app.routers.timelapse import router

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Revival IVF",
    description="Embryo Time-Lapse Monitoring Research Prototype",
    version="1.0"
)

app.include_router(router)

STATIC_DIR = Path(__file__).parent / "static"

app.mount(
    "/static",
    StaticFiles(directory=STATIC_DIR),
    name="static"
)


@app.get("/")
def home():

    from fastapi.responses import FileResponse

    return FileResponse(
        STATIC_DIR / "index.html"
    )


@app.get("/health")
def health():

    return {
        "status": "running",
        "project": "Revival IVF"
    }
