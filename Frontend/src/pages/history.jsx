
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

import {
    Box,
    Button,
    Card,
    CardContent,
    Chip,
    Typography,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions
} from "@mui/material";

import {
    getMeetingHistory,
    getMeeting
} from "../services/meeting.service";

import { downloadMeetingPDF } from "../utils/pdf";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import server from "../environment";

export default function History() {

    const navigate = useNavigate();
    const { user } = useAuth();

    const [meetings, setMeetings] = useState([]);
    const [selected, setSelected] = useState(null);
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(null);
    const [error, setError] = useState("");

    const loadMeetings = async () => {
        try {
            const data = await getMeetingHistory();
            setMeetings(data);
            setError("");
        } catch {
            setError("Unable to load meeting history");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadMeetings();

        const timer = setInterval(
            loadMeetings, 5000
        );

        return () => clearInterval(timer);
    }, []);

    const viewMeeting = async (code) => {
        try {
            setSelected(await getMeeting(code));
        } catch {
            setError("Unable to load meeting details");
        }
    };

    const retrySummary = async (code) => {

        setGenerating(code);
        setError("");

        try {
            await api.post(
                `${server}/api/v1/meetings/${code}/summary`
            );

            await loadMeetings();

        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Summary generation failed"
            );
        } finally {
            setGenerating(null);
        }
    };

    return (
        <Box sx={{
            minHeight: "100vh",
            background: "#f4f6fb",
            p: { xs: 2, md: 5 }
        }}>

            <Button onClick={() => navigate("/home")}>
                Back to Dashboard
            </Button>

            <Typography
                variant="h4"
                fontWeight={700}
                sx={{ my: 3 }}
            >
                Meeting History
            </Typography>

            {error && (
                <Typography color="error" sx={{ mb: 2 }}>
                    {error}
                </Typography>
            )}

            {loading && <p>Loading meetings...</p>}

            {!loading && meetings.length === 0 && (
                <p>No meetings recorded yet.</p>
            )}

            <Box sx={{
                display: "grid",
                gridTemplateColumns: {
                    xs: "1fr",
                    md: "repeat(2, 1fr)"
                },
                gap: 3
            }}>

                {meetings.map(meeting => (
                    <Card
                        key={meeting._id}
                        sx={{
                            borderRadius: 3,
                            boxShadow: "0 3px 16px #0000000d"
                        }}
                    >
                        <CardContent>

                            <Chip
                                label={meeting.status}
                                color={
                                    meeting.status === "active"
                                        ? "success"
                                        : "default"
                                }
                                size="small"
                            />

                            <Typography
                                variant="h6"
                                sx={{ mt: 2 }}
                            >
                                {meeting.title || "MeetAI Meeting"}
                            </Typography>

                            <Typography color="text.secondary">
                                {new Date(
                                    meeting.createdAt
                                ).toLocaleString()}
                            </Typography>

                            <Typography sx={{ my: 2 }}>
                                Participants: {
                                    meeting.participants?.length || 0
                                }
                            </Typography>

                            <Typography sx={{
                                mb: 2,
                                overflowWrap: "anywhere"
                            }}>
                                {meeting.summaryStatus === "pending"
                                    ? "AI summary processing..."
                                    : meeting.aiSummary?.overview
                                    || "No summary available"}
                            </Typography>

                            <Box sx={{
                                display: "flex",
                                gap: 1,
                                flexWrap: "wrap"
                            }}>

                                <Button
                                    variant="outlined"
                                    onClick={() =>
                                        viewMeeting(meeting.meetingCode)
                                    }
                                >
                                    View Details
                                </Button>

                                {meeting.aiSummary?.overview && (
                                    <Button
                                        variant="contained"
                                        onClick={() =>
                                            downloadMeetingPDF(meeting)
                                        }
                                    >
                                        Download PDF
                                    </Button>
                                )}

                                {meeting.status === "active" && (
                                    <Button
                                        onClick={() =>
                                            navigate(
                                                `/${meeting.meetingCode}`
                                            )
                                        }
                                    >
                                        Rejoin
                                    </Button>
                                )}

                                {String(meeting.host) ===
                                    String(user?.id) &&
                                    meeting.summaryStatus !== "pending" &&
                                    !meeting.aiSummary?.overview && (
                                    <Button
                                        disabled={
                                            generating === meeting.meetingCode
                                        }
                                        onClick={() =>
                                            retrySummary(meeting.meetingCode)
                                        }
                                    >
                                        Generate Summary
                                    </Button>
                                )}

                            </Box>

                        </CardContent>
                    </Card>
                ))}
            </Box>

            <Dialog
                open={Boolean(selected)}
                onClose={() => setSelected(null)}
                fullWidth
                maxWidth="md"
            >
                <DialogTitle>Meeting Details</DialogTitle>

                <DialogContent>

                    <h3>Summary</h3>
                    <p>
                        {selected?.aiSummary?.overview ||
                            "No summary available"}
                    </p>

                    <h3>Decisions</h3>

                    <ul>
                        {selected?.aiSummary?.decisions
                            ?.map((item, i) => (
                                <li key={i}>{item}</li>
                            ))}
                    </ul>

                    <h3>Action Items</h3>

                    {selected?.aiSummary?.actionItems
                        ?.map((item, i) => (
                            <Box
                                key={i}
                                sx={{
                                    p: 2,
                                    mb: 1,
                                    bgcolor: "#f4f6fb",
                                    borderRadius: 2
                                }}
                            >
                                <strong>{item.task}</strong>
                                <p>Owner: {item.owner}</p>
                                <p>Deadline: {item.deadline}</p>
                            </Box>
                        ))}

                    <h3>Transcript</h3>

                    {selected?.transcripts?.length
                        ? selected.transcripts.map((item, i) => (
                            <p key={item._id || i}>
                                <strong>{item.speaker}: </strong>
                                {item.text}
                            </p>
                        ))
                        : <p>No transcript recorded.</p>}

                </DialogContent>

                <DialogActions>

                    {selected?.aiSummary?.overview && (
                        <Button
                            variant="contained"
                            onClick={() => downloadMeetingPDF(selected)}
                        >
                            Download PDF
                        </Button>
                    )}

                    <Button onClick={() => setSelected(null)}>
                        Close
                    </Button>

                </DialogActions>
            </Dialog>

        </Box>
    );
}
