import cv2
from pathlib import Path


def extract_frames(video_path, output_folder, interval=60):

    output_folder = Path(output_folder)

    output_folder.mkdir(
        parents=True,
        exist_ok=True
    )

    video = cv2.VideoCapture(str(video_path))

    if not video.isOpened():
        raise ValueError("Unable to open video")

    fps = video.get(cv2.CAP_PROP_FPS)

    if fps <= 0:
        video.release()
        raise ValueError("Invalid video frame rate")

    frame_interval = max(1, int(fps * interval))

    frame_number = 0
    saved_frames = []

    while True:

        success, frame = video.read()

        if not success:
            break

        if frame_number % frame_interval == 0:

            filename = (
                output_folder /
                f"frame_{frame_number}.jpg"
            )

            cv2.imwrite(str(filename), frame)

            saved_frames.append({
                "filename": filename.name,
                "elapsed_seconds": int(frame_number / fps)
            })

        frame_number += 1

    video.release()

    return saved_frames
