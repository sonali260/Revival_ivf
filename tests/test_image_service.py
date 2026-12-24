from PIL import Image

from app.services.image_service import (
    validate_image,
    preprocess_image
)


def test_validate_image(tmp_path):

    image_path = tmp_path / "test.jpg"

    image = Image.new(
        "RGB",
        (300, 300),
        color="white"
    )

    image.save(image_path)

    assert validate_image(image_path) is True


def test_preprocess_image(tmp_path):

    image_path = tmp_path / "test.jpg"

    image = Image.new(
        "RGB",
        (300, 300),
        color="white"
    )

    image.save(image_path)

    result = preprocess_image(image_path)

    assert result.size == (224, 224)
