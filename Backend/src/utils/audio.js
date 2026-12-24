
export async function convertToWav(blob) {

    const context = new AudioContext();

    try {
        const decoded = await context.decodeAudioData(
            await blob.arrayBuffer()
        );

        const sampleRate = 16000;

        const offline = new OfflineAudioContext(
            1,
            Math.ceil(decoded.duration * sampleRate),
            sampleRate
        );

        const source = offline.createBufferSource();
        source.buffer = decoded;
        source.connect(offline.destination);
        source.start();

        const rendered = await offline.startRendering();

        const samples = rendered.getChannelData(0);

        const buffer = new ArrayBuffer(
            44 + samples.length * 2
        );

        const view = new DataView(buffer);

        const write = (offset, text) => {
            for (let i = 0; i < text.length; i++) {
                view.setUint8(
                    offset + i,
                    text.charCodeAt(i)
                );
            }
        };

        write(0, "RIFF");
        view.setUint32(4, buffer.byteLength - 8, true);
        write(8, "WAVE");
        write(12, "fmt ");

        view.setUint32(16, 16, true);
        view.setUint16(20, 1, true);
        view.setUint16(22, 1, true);
        view.setUint32(24, sampleRate, true);
        view.setUint32(28, sampleRate * 2, true);
        view.setUint16(32, 2, true);
        view.setUint16(34, 16, true);

        write(36, "data");
        view.setUint32(40, samples.length * 2, true);

        for (let i = 0; i < samples.length; i++) {
            const sample = Math.max(
                -1, Math.min(1, samples[i])
            );

            view.setInt16(
                44 + i * 2,
                sample < 0
                    ? sample * 32768
                    : sample * 32767,
                true
            );
        }

        return new Blob([buffer], {
            type: "audio/wav"
        });

    } finally {
        await context.close();
    }
}

export function recordClip(stream, duration, signal) {

    return new Promise((resolve, reject) => {

        if (signal.aborted) {
            reject(new Error("Recording cancelled"));
            return;
        }

        const recorder = new MediaRecorder(stream);
        const chunks = [];

        let timer;

        const stopRecorder = () => {
            if (recorder.state !== "inactive") {
                recorder.stop();
            }
        };

        recorder.ondataavailable = event => {
            if (event.data.size) {
                chunks.push(event.data);
            }
        };

        recorder.onstop = () => {
            clearTimeout(timer);

            signal.removeEventListener(
                "abort", stopRecorder
            );

            resolve(new Blob(chunks, {
                type: recorder.mimeType
            }));
        };

        recorder.onerror = event => {
            clearTimeout(timer);
            signal.removeEventListener(
                "abort", stopRecorder
            );
            reject(event.error);
        };

        recorder.start();

        timer = setTimeout(stopRecorder, duration);

        signal.addEventListener(
            "abort", stopRecorder,
            { once: true }
        );
    });
}
