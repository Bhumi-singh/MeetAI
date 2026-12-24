
import crypto from "node:crypto";
import { Meeting } from "../models/meeting.model.js";

export const createMeeting = async (req, res, next) => {
    try {
        const meeting = await Meeting.create({
            meetingCode: crypto.randomUUID(),
            host: req.user._id,
            participants: [req.user._id],
            title: "MeetAI Meeting"
        });

        return res.status(201).json({
            success: true,
            meeting
        });

    } catch (error) {
        next(error);
    }
};

export const getMeetingHistory = async (req, res, next) => {
    try {
        const meetings = await Meeting.find({
            participants: req.user._id
        })
        .select("-messages -transcripts")
        .sort({ createdAt: -1 })
        .limit(100);

        return res.json({
            success: true,
            meetings
        });

    } catch (error) {
        next(error);
    }
};

export const getMeeting = async (req, res, next) => {
    try {
        const meeting = await Meeting.findOne({
            meetingCode: req.params.code,
            participants: req.user._id
        });

        if (!meeting) {
            return res.status(404).json({
                success: false,
                message: "Meeting not found"
            });
        }

        return res.json({
            success: true,
            meeting
        });

    } catch (error) {
        next(error);
    }
};
