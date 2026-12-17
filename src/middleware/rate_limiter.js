import { rateLimit } from "express-rate-limit";

function createLimiter({ windowMs, max, message }) {
    return rateLimit({
        windowMs,
        max,
        standardHeaders: true,
        legacyHeaders: false,
        handler: (request, response) => {
            return response.status(429).json({
                success: false,
                message
            });
        }
    });
}

export const registerLimiter = createLimiter({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 5,
    message: "Too many registration attempts. Please try again after an hour"
});

export const loginLimiter = createLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5,
    message: "Too many login attempts. Please try again after 15 minutes"
});

export const refreshLimiter = createLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 20,
    message: "Too many token refresh requests. Please try again later"
});
