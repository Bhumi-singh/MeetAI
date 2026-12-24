
import { Server } from "socket.io";
import mongoose from "mongoose";

import { Meeting } from "../models/meeting.model.js";
import { User } from "../models/user.model.js";
import { Session } from "../models/session.model.js";
import { verifyAccessToken } from "../utils/jwt.utils.js";

const isSessionActive = async (userId, sessionId) => {
    return Session.exists({
        _id: sessionId,
        userId,
        revokedAt: null,
        expiresAt: { $gt: new Date() }
    });
};

export const connectToSocket = (server) => {

    const io = new Server(server, {
        cors: {
            origin: process.env.CLIENT_URL,
            methods: ["GET", "POST"],
            credentials: true
        },
        allowRequest: (req, callback) => {
            callback(
                null,
                req.headers.origin === process.env.CLIENT_URL
            );
        }
    });

    // Authenticate incoming socket connections
    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth.token;

            if (!token) {
                return next(new Error("Unauthorized"));
            }

            const payload = verifyAccessToken(token);

            if (
                !mongoose.isObjectIdOrHexString(payload.sub) ||
                !mongoose.isObjectIdOrHexString(payload.sid)
            ) {
                return next(new Error("Invalid credentials"));
            }

            const session = await isSessionActive(
                payload.sub,
                payload.sid
            );

            const user = await User.findById(payload.sub)
                .select("_id name username");

            if (!session || !user) {
                return next(new Error("Invalid session"));
            }

            socket.data.user = user;
            socket.data.sessionId = payload.sid;

            next();

        } catch {
            next(new Error("Unauthorized"));
        }
    });

    io.on("connection", (socket) => {

        const user = socket.data.user;
        let joining = false;

        // Check session validity on incoming events
        socket.use(async (packet, next) => {
            try {
                const active = await isSessionActive(
                    user._id,
                    socket.data.sessionId
                );

                if (!active) {
                    socket.disconnect(true);
                    return next(new Error("Session expired"));
                }

                next();

            } catch {
                socket.disconnect(true);
                next(new Error("Session verification failed"));
            }
        });

        const sessionCheck = setInterval(async () => {
            try {
                const active = await isSessionActive(
                    user._id,
                    socket.data.sessionId
                );

                if (!active) socket.disconnect(true);

            } catch {
                socket.disconnect(true);
            }
        }, 30000);

        socket.on("error", () => {});

        // Join meeting
        socket.on("join-call", async (meetingCode) => {

            if (joining || socket.data.room) return;

            if (
                typeof meetingCode !== "string" ||
                !/^[a-f0-9-]{36}$/i.test(meetingCode)
            ) {
                socket.emit("meeting-error", "Invalid meeting code");
                return;
            }

            joining = true;

            try {
                const meeting = await Meeting.findOneAndUpdate(
                    {
                        meetingCode,
                        status: "active"
                    },
                    {
                        $addToSet: {
                            participants: user._id
                        }
                    },
                    { new: true }
                );

                if (!meeting) {
                    socket.emit(
                        "meeting-error",
                        "Meeting not found or already ended"
                    );
                    return;
                }

                if (!socket.connected) return;

                const room = `meeting:${meetingCode}`;

                await socket.join(room);

                socket.data.room = room;
                socket.data.meetingCode = meetingCode;

                const clients = Array.from(
                    io.sockets.adapter.rooms.get(room) || []
                );

                io.to(room).emit(
                    "user-joined",
                    socket.id,
                    clients
                );

                // Restore stored chat for the participant
                for (const message of meeting.messages) {
                    socket.emit(
                        "chat-message",
                        message.text,
                        message.sender,
                        null
                    );
                }

            } catch {
                socket.emit(
                    "meeting-error",
                    "Unable to join meeting"
                );
            } finally {
                joining = false;
            }
        });

        // WebRTC signaling within the same meeting
        socket.on("signal", (toId, message) => {

            const room = socket.data.room;
            const target = io.sockets.sockets.get(toId);

            if (
                !room ||
                !target ||
                !target.rooms.has(room) ||
                typeof message !== "string" ||
                message.length > 100000
            ) {
                return;
            }

            target.emit("signal", socket.id, message);
        });

        // Store and broadcast chat messages
        socket.on("chat-message", async (data) => {

            const room = socket.data.room;

            if (
                !room ||
                typeof data !== "string" ||
                !data.trim() ||
                data.length > 2000
            ) {
                return;
            }

            try {
                const message = {
                    sender: user.name,
                    text: data.trim(),
                    timestamp: new Date()
                };

                const result = await Meeting.updateOne(
                    {
                        meetingCode: socket.data.meetingCode,
                        status: "active"
                    },
                    {
                        $push: {
                            messages: {
                                $each: [message],
                                $slice: -200
                            }
                        }
                    }
                );

                if (!result.matchedCount) return;

                io.to(room).emit(
                    "chat-message",
                    message.text,
                    message.sender,
                    socket.id
                );

            } catch {
                socket.emit(
                    "meeting-error",
                    "Unable to send message"
                );
            }
        });

        socket.on("disconnecting", () => {
            if (socket.data.room) {
                socket.to(socket.data.room)
                    .emit("user-left", socket.id);
            }
        });

        socket.on("disconnect", () => {
            clearInterval(sessionCheck);
        });
    });

    return io;
};
