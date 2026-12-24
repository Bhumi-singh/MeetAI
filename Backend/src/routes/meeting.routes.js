
import { Router } from "express";
import multer from "multer";
import rateLimit from "express-rate-limit";

import {
    createMeeting,
    getMeetingHistory,
    getMeeting
} from "../controllers/meeting.controller.js";

import {
    transcribeAudio
} from "../controllers/transcription.controller.js";

import {
    askAI,
    summarizeMeeting,
    endMeeting
} from "../controllers/ai.controller.js";

import {
    authenticate
} from "../middleware/auth.middleware.js";

const router = Router();

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 2 * 1024 * 1024,
        files: 1,
        fields: 1
    },
    fileFilter: (req, file, cb) => {
        cb(null, file.mimetype === "audio/wav");
    }
});

const transcriptionLimiter = rateLimit({
    windowMs: 60000,
    limit: 12,
    keyGenerator: req => req.user._id.toString(),
    standardHeaders: true,
    legacyHeaders: false
});

router.use(authenticate);

router.post("/", createMeeting);
router.get("/", getMeetingHistory);
router.get("/:code", getMeeting);

router.post(
    "/:code/transcribe",
    transcriptionLimiter,
    (req, res, next) => {
        upload.single("audio")(req, res, error => {
            if (error) {
                return res.status(
                    error.code === "LIMIT_FILE_SIZE"
                        ? 413 : 400
                ).json({
                    success: false,
                    message: "Invalid audio upload"
                });
            }
            next();
        });
    },
    transcribeAudio
);

const aiLimiter = rateLimit({
    windowMs: 60000,
    limit: 8,
    keyGenerator: req => req.user._id.toString(),
    standardHeaders: true,
    legacyHeaders: false
});

router.post("/:code/ask", aiLimiter, askAI);

router.post("/:code/summary", aiLimiter, summarizeMeeting);

router.post("/:code/end", aiLimiter, endMeeting);

export default router;
