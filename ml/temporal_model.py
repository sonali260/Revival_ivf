import torch
import torch.nn as nn

from torchvision import models


class EmbryoTemporalModel(nn.Module):

    def __init__(self, number_of_classes=4):

        super().__init__()

        backbone = models.efficientnet_b0(
            weights=None
        )

        self.feature_extractor = backbone.features

        self.pool = nn.AdaptiveAvgPool2d((1, 1))

        self.lstm = nn.LSTM(
            input_size=1280,
            hidden_size=256,
            batch_first=True
        )

        self.classifier = nn.Linear(
            256,
            number_of_classes
        )

    def forward(self, images):

        batch_size, sequence_length, channels, height, width = images.shape

        images = images.view(
            batch_size * sequence_length,
            channels,
            height,
            width
        )

        features = self.feature_extractor(images)

        features = self.pool(features)

        features = features.flatten(1)

        features = features.view(
            batch_size,
            sequence_length,
            -1
        )

        output, _ = self.lstm(features)

        last_output = output[:, -1, :]

        prediction = self.classifier(last_output)

        return prediction


if __name__ == "__main__":

    model = EmbryoTemporalModel()

    sample = torch.randn(
        2, 5, 3, 224, 224
    )

    result = model(sample)

    print("Output shape:", result.shape)
