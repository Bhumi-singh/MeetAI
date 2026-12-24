import { User } from "../models/user.model.js";
import httpStatus from "http-status";
import bcrypt, { hash } from "bcrypt";

import crypto from "node:crypto";
import mongoose from "mongoose";
import { Session } from "../models/session.model.js";

import {
    generateAccessToken,
    generateRefreshToken,
    verifyRefreshToken,
    hashToken
} from "../utils/jwt.utils.js";

const login = async (req, res) => {

    const { username, password } = req.body;

    try {

        const user = await User.findOne({
            username
        }).select("+password");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid username or password"
            });
        }

        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid username or password"
            });
        }

        const sessionId = new mongoose.Types.ObjectId();

        const accessToken = generateAccessToken(
            user,
            sessionId
        );

        const refreshToken = generateRefreshToken(
            user._id,
            sessionId
        );

        const refreshPayload = verifyRefreshToken(
            refreshToken
        );

        const expiresAt = new Date(
            refreshPayload.exp * 1000
        );

        await Session.create({
            _id: sessionId,
            userId: user._id,
            refreshTokenHash: hashToken(refreshToken),
            userAgent: req.get("user-agent") || "Unknown",
            expiresAt,
            revokedAt: null
        });

        res.cookie("refreshToken", refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/api/v1/users",
            expires: expiresAt
        });

        return res.status(200).json({
            success: true,
            message: "Login successful",
            accessToken,
            user: {
                id: user._id,
                name: user.name,
                username: user.username,
                role: user.role
            }
        });

    } catch (error) {

        console.error("Login failed:", error.name);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

const refresh = async (req, res) => {

    const refreshToken = req.cookies?.refreshToken;

    if (!refreshToken) {
        return res.status(401).json({
            success: false,
            message: "Refresh token required"
        });
    }

    let payload;

    try {
        payload = verifyRefreshToken(refreshToken);
    } catch {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired refresh token"
        });
    }

    try {

            const session = await Session.findOne({
        _id: payload.sid,
        userId: payload.sub,
        revokedAt: null,
        expiresAt: { $gt: new Date() }
    }).select("+refreshTokenHash");
        if (!session) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired session"
            });
        }

        const incomingHash = hashToken(refreshToken);

        if (session.refreshTokenHash !== incomingHash) {

            await Session.updateOne(
                { _id: session._id, revokedAt: null },
                { $set: { revokedAt: new Date() } }
            );

            return res.status(401).json({
                success: false,
                message: "Refresh token reuse detected"
            });
        }

        const user = await User.findById(payload.sub);

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "User not found"
            });
        }

        const newAccessToken = generateAccessToken(
            user,
            session._id
        );

        const newRefreshToken = generateRefreshToken(
            user._id,
            session._id
        );

        const newPayload = verifyRefreshToken(
            newRefreshToken
        );

        const absoluteExpiry = new Date(
    session.createdAt.getTime() + 30 * 24 * 60 * 60 * 1000
);

if (absoluteExpiry <= new Date()) {
    await Session.updateOne(
        { _id: session._id },
        { $set: { revokedAt: new Date() } }
    );

    return res.status(401).json({
        success: false,
        message: "Maximum session lifetime exceeded"
    });
}

const expiresAt = new Date(
    Math.min(newPayload.exp * 1000, absoluteExpiry.getTime())
);

        const updatedSession = await Session.findOneAndUpdate(
            {
                _id: session._id,
                refreshTokenHash: incomingHash,
                revokedAt: null,
                expiresAt: { $gt: new Date() }
            },
            {
                $set: {
                    refreshTokenHash: hashToken(newRefreshToken),
                    expiresAt
                }
            },
            { new: true }
        );
if (!updatedSession) {
    await Session.updateOne(
        {
            _id: session._id,
            revokedAt: null
        },
        {
            $set: { revokedAt: new Date() }
        }
    );

    return res.status(401).json({
        success: false,
        message: "Concurrent refresh detected. Please login again."
    });
}

        res.cookie("refreshToken", newRefreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/api/v1/users",
            expires: expiresAt
        });

        return res.status(200).json({
            success: true,
            message: "Token refreshed successfully",
            accessToken: newAccessToken
        });

    } catch (error) {

        console.error("Refresh failed:", error.name);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};




const register = async (req, res) => {

    const { name, username, password } = req.body;

    try {

        const existingUser = await User.exists({
            username
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Username already exists"
            });
        }

        const saltRounds = Number(
            process.env.BCRYPT_SALT_ROUNDS || 12
        );

        const hashedPassword = await bcrypt.hash(
            password,
            saltRounds
        );

        const newUser = await User.create({
            name,
            username,
            password: hashedPassword,
            role: "user"
        });

        return res.status(201).json({
            success: true,
            message: "User registered successfully",
            user: {
                id: newUser._id,
                name: newUser.name,
                username: newUser.username,
                role: newUser.role
            }
        });

    } catch (error) {

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Username already exists"
            });
        }

        console.error("Registration failed:", error.name);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

const getMe = (req, res) => {

    return res.status(200).json({
        success: true,
        user: {
            id: req.user._id,
            name: req.user.name,
            username: req.user.username,
            role: req.user.role
        }
    });

};


const logout = async (req, res, next) => {
    try {
        await Session.updateOne(
            {
                _id: req.sessionId,
                userId: req.user._id,
                revokedAt: null
            },
            {
                $set: {
                    revokedAt: new Date()
                }
            }
        );

        res.clearCookie("refreshToken", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/api/v1/users"
        });

        return res.status(200).json({
            success: true,
            message: "Logged out successfully"
        });

    } catch (error) {
        next(error);
    }
};


export { login, register, refresh, getMe, logout };