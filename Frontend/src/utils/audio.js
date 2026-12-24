export function recordClip(stream, duration = 10000, signal) {
    return new Promise((resolve, reject) => {

        if (signal?.aborted) {
            reject(new DOMException("Recording aborted", "AbortError"));
            return;
        }

        const recorder = new MediaRecorder(stream);
        const chunks = [];

        let timer;

        const cleanup = () => {
            clearTimeout(timer);
            signal?.removeEventListener("abort", abort);
        };

        const abort = () => {
            cleanup();

            if (recorder.state !== "inactive") {
                recorder.stop();
            }

            reject(new DOMException("Recording aborted", "AbortError"));
        };

        recorder.ondataavailable = (event) => {
            if (event.data.size > 0) {
                chunks.push(event.data);
            }
        };

        recorder.onstop = () => {
            cleanup();

            resolve(
                new Blob(chunks, {
                    type: recorder.mimeType
                })
            );
        };

        recorder.onerror = (event) => {
            cleanup();
            reject(event.error || new Error("Recording failed"));
        };

        signal?.addEventListener("abort", abort, {
            once: true
        });

        try {
            recorder.start();

            timer = setTimeout(() => {
                if (recorder.state !== "inactive") {
                    recorder.stop();
                }
            }, duration);

        } catch (error) {
            cleanup();
            reject(error);
        }
    });
}


export async function convertToWav(blob) {

    const audioContext = new AudioContext();

    try {
        const arrayBuffer = await blob.arrayBuffer();

        const decoded = await audioContext.decodeAudioData(
            arrayBuffer
        );

        const sampleRate = 16000;

        const offlineContext = new OfflineAudioContext(
            1,
            Math.max(1, Math.ceil(decoded.duration * sampleRate)),
            sampleRate
        );

        const source = offlineContext.createBufferSource();

        source.buffer = decoded;
        source.connect(offlineContext.destination);
        source.start(0);

        const rendered = await offlineContext.startRendering();

        const samples = rendered.getChannelData(0);

        const buffer = new ArrayBuffer(
            44 + samples.length * 2
        );

        const view = new DataView(buffer);

        const writeString = (offset, value) => {
            for (let i = 0; i < value.length; i++) {
                view.setUint8(offset + i, value.charCodeAt(i));
            }
        };

        writeString(0, "RIFF");
        view.setUint32(4, 36 + samples.length * 2, true);
        writeString(8, "WAVE");

        writeString(12, "fmt ");
        view.setUint32(16, 16, true);
        view.setUint16(20, 1, true);
        view.setUint16(22, 1, true);
        view.setUint32(24, sampleRate, true);
        view.setUint32(28, sampleRate * 2, true);
        view.setUint16(32, 2, true);
        view.setUint16(34, 16, true);

        writeString(36, "data");
        view.setUint32(40, samples.length * 2, true);

        let offset = 44;

        for (let i = 0; i < samples.length; i++) {

            const sample = Math.max(
                -1,
                Math.min(1, samples[i])
            );

            view.setInt16(
                offset,
                sample < 0
                    ? sample * 32768
                    : sample * 32767,
                true
            );

            offset += 2;
        }

        return new Blob([buffer], {
            type: "audio/wav"
        });

    } finally {
        await audioContext.close();
    }
}