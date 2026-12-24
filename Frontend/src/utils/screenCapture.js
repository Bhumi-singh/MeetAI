export function captureScreenFrame(video) {

    if (
        !video ||
        !video.videoWidth ||
        !video.videoHeight
    ) {
        throw new Error("Shared screen is not ready");
    }

    const canvas = document.createElement("canvas");

    const scale = Math.min(
        1,
        1280 / Math.max(video.videoWidth, video.videoHeight)
    );

    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);

    const context = canvas.getContext("2d");

    context.drawImage(
        video,
        0,
        0,
        canvas.width,
        canvas.height
    );

    for (const quality of [0.7, 0.5, 0.3]) {
        const image = canvas.toDataURL("image/jpeg", quality);

        if (image.length <= 400000) {
            return image.split(",")[1];
        }
    }

    throw new Error("Screen image is too large");
}