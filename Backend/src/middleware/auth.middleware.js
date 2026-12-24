
import mongoose from "mongoose";
import { User } from "../models/user.model.js";
import { Session } from "../models/session.model.js";
import { verifyAccessToken } from "../utils/jwt.utils.js";

export const authenticate = async (req, res, next) => {

    const authorization = req.get("Authorization");

    const match = authorization?.match(/^Bearer\s+(\S+)$/i);

    if (!match) {
        return res.status(401).json({
            success: false,
            message: "Access token required"
        });
    }

    const token = match[1];

    let payload;

    try {
        payload = verifyAccessToken(token);
    } catch {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired access token"
        });
    }

    if (
        !mongoose.isObjectIdOrHexString(payload.sub) ||
        !mongoose.isObjectIdOrHexString(payload.sid)
    ) {
        return res.status(401).json({
            success: false,
            message: "Invalid token claims"
        });
    }

    try {

        const session = await Session.exists({
            _id: payload.sid,
            userId: payload.sub,
            revokedAt: null,
            expiresAt: { $gt: new Date() }
        });

        if (!session) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired session"
            });
        }

        const user = await User.findById(payload.sub)
            .select("_id name username role");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "User not found"
            });
        }

        req.user = user;
        req.sessionId = payload.sid;

        next();

    } catch (error) {
        next(error);
    }
};
