"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.signAccessToken = signAccessToken;
exports.verifyAccessToken = verifyAccessToken;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
/**
 * Sign JWT for authenticated user.
 */
function signAccessToken(payload) {
    const secret = process.env.JWT_SECRET;
    if (!secret)
        throw new Error("Missing environment variable: JWT_SECRET");
    const expiresIn = (process.env.JWT_EXPIRES_IN ?? "7d");
    return jsonwebtoken_1.default.sign(payload, secret, {
        expiresIn,
    });
}
/**
 * Verify JWT and return typed payload.
 */
function verifyAccessToken(token) {
    const secret = process.env.JWT_SECRET;
    if (!secret)
        throw new Error("Missing environment variable: JWT_SECRET");
    return jsonwebtoken_1.default.verify(token, secret);
}
