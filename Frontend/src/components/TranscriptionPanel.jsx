
import { useState, useRef, useEffect } from "react";
import { Button } from "@mui/material";

import api from "../services/api";
import server from "../environment";
import { convertToWav, recordClip } from "../utils/audio";

export default function TranscriptionPanel({
    meetingCode,
    enabled
}) {

    const [recording, setRecording] = useState(false);
    const [transcripts, setTranscripts] = useState([]);
    const [error, setError] = useState("");

    const runRef = useRef(null);

    const url =
        `${server}/api/v1/meetings/${encodeURIComponent(meetingCode)}`;

    const stop = () => {
        const run = runRef.current;
        runRef.current = null;

        if (run) {
            run.controller.abort();
            run.stream?.getTracks()
                .forEach(track => track.stop());
        }

        setRecording(false);
    };

    useEffect(() => {
        if (!enabled) stop();
    }, [enabled]);

    useEffect(() => {
        let active = true;

        const load = async () => {
            try {
                const { data } = await api.get(url);

                if (active) {
                    setTranscripts(
                        data.meeting.transcripts || []
                    );
                }
            } catch {
                // Meeting may not have joined yet.
            }
        };

        load();

        const interval = setInterval(load, 5000);

        return () => {
            active = false;
            clearInterval(interval);
            stop();
        };
    }, [url]);

    const start = async () => {

        if (!enabled || runRef.current) return;

        const consent = window.confirm(
            "Allow MeetAI to record your microphone, " +
            "send audio clips to Google Gemini and store " +
            "the transcript for meeting participants?"
        );

        if (!consent) return;

        setError("");

        const controller = new AbortController();

        const run = {
            controller,
            stream: null
        };

        runRef.current = run;

        setRecording(true);

        try {
            run.stream =
                await navigator.mediaDevices.getUserMedia({
                    audio: {
                        echoCancellation: true,
                        channelCount: 1
                    }
                });

            if (controller.signal.aborted) {
                run.stream.getTracks()
                    .forEach(track => track.stop());
                return;
            }

            while (!controller.signal.aborted) {

                const clip = await recordClip(
                    run.stream,
                    30000,
                    controller.signal
                );

                if (controller.signal.aborted) break;

                const wav = await convertToWav(clip);

                if (controller.signal.aborted) break;

                const formData = new FormData();

                formData.append(
                    "audio",
                    wav,
                    "recording.wav"
                );

                formData.append("consent", "true");

                const { data } = await api.post(
                    `${url}/transcribe`,
                    formData,
                    {
                        signal: controller.signal
                    }
                );

                if (
                    data.transcript &&
                    !controller.signal.aborted
                ) {
                    setTranscripts(prev => [
                        ...prev,
                        data.transcript
                    ]);
                }
            }

        } catch (error) {
            if (!controller.signal.aborted) {
                setError(
                    error.response?.data?.message ||
                    "Transcription unavailable"
                );
            }
        } finally {
            run.stream?.getTracks()
                .forEach(track => track.stop());

            if (runRef.current === run) {
                runRef.current = null;
                setRecording(false);
            }
        }
    };

    return (
        <div className="meetai-transcript-panel">
            <h3>AI Live Transcript</h3>

            <Button
                variant="contained"
                color={recording ? "error" : "primary"}
                onClick={recording ? stop : start}
                disabled={!enabled && !recording}
            >
                {recording
                    ? "Stop Transcription"
                    : "Start Transcription"}
            </Button>

            {recording && (
                <p style={{ color: "#ff6464" }}>
                    ● Transcription enabled
                </p>
            )}

            {!enabled && (
                <p>Enable your microphone to transcribe.</p>
            )}

            {error && (
                <p style={{ color: "salmon" }}>{error}</p>
            )}

            <div style={{
                maxHeight: 250,
                overflowY: "auto",
                marginTop: 10
            }}>
                {transcripts.map((item, index) => (
                    <div key={item._id || index}>
                        <strong>{item.speaker}</strong>
                        <p>{item.text}</p>
                    </div>
                ))}
            </div>
        </div>
    );
}
