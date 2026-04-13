"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAuth = requireAuth;
exports.requireAdmin = requireAdmin;
const jwt_1 = require("../services/jwt");
/**
 * JWT authentication middleware.
 */
function requireAuth(req, res, next) {
    const authHeader = req.headers.authorization ?? "";
    const [scheme, token] = authHeader.split(" ");
    if (scheme !== "Bearer" || !token) {
        return res.status(401).json({ error: "Unauthorized" });
    }
    try {
        const payload = (0, jwt_1.verifyAccessToken)(token);
        req.authUser = { userId: payload.userId, username: payload.username, role: payload.role };
        return next();
    }
    catch {
        return res.status(401).json({ error: "Invalid token" });
    }
}
/**
 * Admin authorization middleware.
 */
function requireAdmin(req, res, next) {
    if (req.authUser?.role !== "admin") {
        return res.status(403).json({ error: "Forbidden" });
    }
    return next();
}
