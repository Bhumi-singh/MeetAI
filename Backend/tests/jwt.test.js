
import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";

import {
    generateAccessToken,
    generateRefreshToken,
    verifyAccessToken,
    verifyRefreshToken,
    hashToken
} from "../src/utils/jwt.utils.js";

const user = {
    _id: "507f1f77bcf86cd799439011",
    role: "user"
};

const sessionId = "507f1f77bcf86cd799439012";

// Test 1: Access token generation
test("Generates and verifies access token", () => {
    const token = generateAccessToken(user, sessionId);
    const payload = verifyAccessToken(token);

    assert.equal(payload.sub, user._id);
    assert.equal(payload.role, user.role);
    assert.equal(payload.sid, sessionId);
    assert.equal(payload.type, "access");
});

// Test 2: Refresh token generation
test("Generates and verifies refresh token", () => {
    const token = generateRefreshToken(user._id, sessionId);
    const payload = verifyRefreshToken(token);

    assert.equal(payload.sub, user._id);
    assert.equal(payload.sid, sessionId);
    assert.equal(payload.type, "refresh");
});

// Test 3: Access token expiration
test("Access token expires after 15 minutes", () => {
    const token = generateAccessToken(user, sessionId);
    const payload = verifyAccessToken(token);

    assert.equal(payload.exp - payload.iat, 900);
});

// Test 4: Refresh token expiration
test("Refresh token expires after 7 days", () => {
    const token = generateRefreshToken(user._id, sessionId);
    const payload = verifyRefreshToken(token);

    assert.equal(payload.exp - payload.iat, 604800);
});

// Test 5: Reject expired token
test("Rejects expired access token", () => {
    const token = jwt.sign(
        {
            sub: user._id,
            sid: sessionId,
            role: user.role,
            type: "access"
        },
        process.env.JWT_ACCESS_SECRET,
        {
            algorithm: "HS256",
            expiresIn: -1,
            issuer: "meetai",
            audience: "meetai-api"
        }
    );

    assert.throws(
        () => verifyAccessToken(token),
        { name: "TokenExpiredError" }
    );
});

// Test 6: Reject tampered token
test("Rejects tampered access token", () => {
    const token = generateAccessToken(user, sessionId);
    const parts = token.split(".");

    const payload = JSON.parse(
        Buffer.from(parts[1], "base64url").toString()
    );

    payload.role = "admin";

    parts[1] = Buffer.from(
        JSON.stringify(payload)
    ).toString("base64url");

    const tamperedToken = parts.join(".");

    assert.throws(() => verifyAccessToken(tamperedToken));
});

// Test 7: Reject token substitution
test("Rejects refresh token as access token", () => {
    const token = generateRefreshToken(user._id, sessionId);

    assert.throws(() => verifyAccessToken(token));
});

// Test 8: Unique refresh tokens
test("Generates unique refresh tokens", () => {
    const token1 = generateRefreshToken(user._id, sessionId);
    const token2 = generateRefreshToken(user._id, sessionId);

    assert.notEqual(token1, token2);
});

// Test 9: Refresh token hashing
test("Hashes refresh tokens consistently", () => {
    const token = generateRefreshToken(user._id, sessionId);

    const hash1 = hashToken(token);
    const hash2 = hashToken(token);

    assert.equal(hash1, hash2);
    assert.match(hash1, /^[a-f0-9]{64}$/);
    assert.notEqual(hash1, token);
});
