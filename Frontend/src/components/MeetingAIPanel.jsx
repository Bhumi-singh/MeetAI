import { useState, useEffect } from "react";
import { Button } from "@mui/material";

import api from "../services/api";
import server from "../environment";
import { useAuth } from "../context/AuthContext";

export default function MeetingAIPanel({
    meetingCode,
    screenSharing,
    getScreenSnapshot
}) {

    const { user } = useAuth();

    const [open, setOpen] = useState(false);
    const [question, setQuestion] = useState("");
    const [answer, setAnswer] = useState("");
    const [summary, setSummary] = useState(null);
    const [isHost, setIsHost] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const url =
        `${server}/api/v1/meetings/${encodeURIComponent(meetingCode)}`;

    useEffect(() => {
        let active = true;

        const load = async () => {
            try {
                const { data } = await api.get(url);

                if (!active) return;

                setIsHost(
                    String(data.meeting.host) ===
                    String(user?.id)
                );

                if (data.meeting.aiSummary?.overview) {
                    setSummary(data.meeting.aiSummary);
                }

            } catch {
                // Membership may still be initializing.
            }
        };

        load();

        const interval = setInterval(load, 10000);

        return () => {
            active = false;
            clearInterval(interval);
        };
    }, [url, user?.id]);


    // Text and screen-aware AI assistant
    const askQuestion = async (withScreen = false) => {

        if (loading) return;

        const text = question.trim() ||
            (withScreen ? "Explain the shared screen." : "");

        if (!text) return;

        if (withScreen) {

            if (!screenSharing || !getScreenSnapshot) {
                setError("Share your screen first.");
                return;
            }

            const consent = window.confirm(
                "Allow MeetAI to send a screenshot of your " +
                "shared screen to Google Gemini for analysis?"
            );

            if (!consent) return;
        }

        setLoading(true);
        setError("");
        setAnswer("");

        try {

            const payload = {
                question: text
            };

            if (withScreen) {

                payload.saveScreenInsight = window.confirm(
                    "Include Gemini's textual screen analysis " +
                    "in the meeting history and downloadable PDF?"
                );

                payload.screenImage = getScreenSnapshot();
                payload.screenConsent = true;
            }

            const { data } = await api.post(
                `${url}/ask`,
                payload
            );

            if (withScreen && payload.saveScreenInsight) {

            setAnswer(
                    data.answer +
                    (data.screenInsightSaved
                        ? "\n\nSaved to meeting minutes."
                        : "\n\nScreen insight could not be saved.")
                );

            } else {
                setAnswer(data.answer);
            }

        } catch (error) {

            setError(
                error.response?.data?.message ||
                error.message ||
                "Unable to contact Gemini"
            );

        } finally {
            setLoading(false);
        }
    };


    // Meeting summary
    const generateSummary = async (end = false) => {

        if (loading) return;

        if (
            end &&
            !window.confirm(
                "End the meeting for everyone and generate minutes?"
            )
        ) return;

        setLoading(true);
        setError("");

        try {

            const { data } = await api.post(
                `${url}/${end ? "end" : "summary"}`
            );

            setSummary(data.summary);

        } catch (error) {

            setError(
                error.response?.data?.message ||
                "Unable to generate summary"
            );

        } finally {
            setLoading(false);
        }
    };


    return (
        <div className="meetai-assistant-panel">

            <Button
                variant="contained"
                onClick={() => setOpen(!open)}
            >
                {open ? "Close AI Assistant" : "AI Assistant"}
            </Button>

            {open && (
                <>
                    <h3>Ask MeetAI</h3>

                    <textarea
                        value={question}
                        maxLength={1000}
                        onChange={e => setQuestion(e.target.value)}
                        placeholder="Ask about this meeting or shared screen..."
                        style={{
                            width: "100%",
                            minHeight: 80,
                            padding: 10,
                            boxSizing: "border-box",
                            borderRadius: 8,
                            resize: "vertical"
                        }}
                    />

                    <div style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 10,
                        marginTop: 10
                    }}>

                        <Button
                            variant="contained"
                            disabled={loading || !question.trim()}
                            onClick={() => askQuestion(false)}
                        >
                            Ask Gemini
                        </Button>

                        <Button
                            variant="outlined"
                            sx={{ color: "white" }}
                            disabled={loading || !screenSharing}
                            onClick={() => askQuestion(true)}
                        >
                            Analyze Shared Screen
                        </Button>

                    </div>

                    {!screenSharing && (
                        <p style={{ fontSize: 12 }}>
                            Share your screen to enable screen analysis.
                        </p>
                    )}

                    {loading && <p>Processing...</p>}

                    {error && (
                        <p style={{ color: "salmon" }}>
                            {error}
                        </p>
                    )}

                    {answer && (
                        <div style={{
                            background: "#26344a",
                            padding: 12,
                            borderRadius: 8,
                            marginTop: 15,
                            overflowWrap: "anywhere"
                        }}>
                            <strong>Gemini Response</strong>

                            <p style={{ whiteSpace: "pre-wrap" }}>
                                {answer}
                            </p>
                        </div>
                    )}

                    {isHost && (
                        <div style={{ marginTop: 15 }}>

                            <Button
                                sx={{ color: "white" }}
                                disabled={loading}
                                onClick={() => generateSummary(false)}
                            >
                                Generate Summary
                            </Button>

                            <Button
                                color="error"
                                disabled={loading}
                                onClick={() => generateSummary(true)}
                            >
                                End & Summarize
                            </Button>

                        </div>
                    )}

                    {summary && (
                        <>
                            <h3>Meeting Summary</h3>

                            <p>{summary.overview}</p>

                            <h3>Decisions</h3>

                            <ul>
                                {(summary.decisions || [])
                                    .map((decision, i) => (
                                        <li key={i}>
                                            {decision}
                                        </li>
                                    ))
                                }
                            </ul>

                            <h3>Action Items</h3>

                            {(summary.actionItems || [])
                                .map((item, i) => (
                                    <div
                                        key={i}
                                        style={{
                                            background: "#26344a",
                                            padding: 10,
                                            marginBottom: 8,
                                            borderRadius: 6
                                        }}
                                    >
                                        <strong>{item.task}</strong>

                                        <p>Owner: {item.owner}</p>

                                        <p>Deadline: {item.deadline}</p>
                                    </div>
                                ))
                            }
                        </>
                    )}
                </>
            )}
        </div>
    );
}