from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

STORAGE_DIR = BASE_DIR / "storage"
IMAGE_DIR = STORAGE_DIR / "images"
VIDEO_DIR = STORAGE_DIR / "videos"
REPORT_DIR = STORAGE_DIR / "reports"

DATABASE_URL = f"sqlite:///{BASE_DIR / 'revival_ivf.db'}"

for folder in [STORAGE_DIR, IMAGE_DIR, VIDEO_DIR, REPORT_DIR]:
    folder.mkdir(parents=True, exist_ok=True)

MAX_FILE_SIZE = 100 * 1024 * 1024
