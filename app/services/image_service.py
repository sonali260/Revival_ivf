from PIL import Image
from pathlib import Path


ALLOWED_FORMATS = {"JPEG", "PNG"}


def validate_image(image_path):

    try:
        with Image.open(image_path) as image:
            image.verify()

        with Image.open(image_path) as image:
            if image.format not in ALLOWED_FORMATS:
                return False

        return True

    except Exception:
        return False


def preprocess_image(image_path):

    image = Image.open(image_path)

    image = image.convert("RGB")

    image = image.resize((224, 224))

    return image
