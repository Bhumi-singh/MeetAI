
import jwt from "jsonwebtoken";
import crypto from "node:crypto";

export const generateAccessToken = (user, sessionId) => {
    return jwt.sign(
        {
            sub: user._id.toString(),
            role: user.role,
            sid: sessionId.toString(),
            type: "access"
        },
        process.env.JWT_ACCESS_SECRET,
        {
            algorithm: "HS256",
            expiresIn: process.env.JWT_ACCESS_EXPIRES_IN,
            issuer: "meetai",
            audience: "meetai-api"
        }
    );
};

export const generateRefreshToken = (userId, sessionId) => {
    return jwt.sign(
        {
            sub: userId.toString(),
            sid: sessionId.toString(),
            type: "refresh"
        },
        process.env.JWT_REFRESH_SECRET,
        {
            algorithm: "HS256",
            expiresIn: process.env.JWT_REFRESH_EXPIRES_IN,
            issuer: "meetai",
            audience: "meetai-refresh",
            jwtid: crypto.randomUUID()
        }
    );
};

export const verifyAccessToken = (token) => {
    const payload = jwt.verify(
        token,
        process.env.JWT_ACCESS_SECRET,
        {
            algorithms: ["HS256"],
            issuer: "meetai",
            audience: "meetai-api"
        }
    );

    if (payload.type !== "access") {
        throw new Error("Invalid token type");
    }

    return payload;
};

export const verifyRefreshToken = (token) => {
    const payload = jwt.verify(
        token,
        process.env.JWT_REFRESH_SECRET,
        {
            algorithms: ["HS256"],
            issuer: "meetai",
            audience: "meetai-refresh"
        }
    );

    if (payload.type !== "refresh") {
        throw new Error("Invalid token type");
    }

    return payload;
};

export const hashToken = (token) => {
    return crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");
};
