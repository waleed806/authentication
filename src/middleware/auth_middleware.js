import jwt from "jsonwebtoken";
import UserModel from "../models/user_schema.js";
import session from "../models/session_schema.js";
import dotenv from 'dotenv'
dotenv.config()

async function authenticate_user(request, response, next) {
    const authHeader = request.headers.authorization;
    const bearerToken =
        authHeader && authHeader.startsWith("Bearer ")
            ? authHeader.split(" ")[1]
            : null;
    const access_token = request.cookies?.access_token || bearerToken;

    if (!access_token) {
        return response.status(401)
            .json({
                success: false,
                message: 'Authentication required. Please login'
            })
    }
    try {

        let decoded;
        try {
            decoded = jwt.verify(access_token, process.env.JWT_ACCESS);
        } catch (error) {
            const message =
                error.name === "TokenExpiredError"
                    ? "Access token has expired"
                    : "Invalid access token";

            return response.status(401).json({
                success: false,
                message
            });
        }
 
        const user = await UserModel.findById(decoded.sub);
        if (!user) {
            return response.status(401).json({
                success: false,
                message: "User not found"
            });
        }

        const activeSession = await session.findOne({ user_id: user._id });
        if (!activeSession) {
            return response.status(401).json({
                success: false,
                message: "Session expired or logged out. Please login again"
            });
        }

        request.user = user;
        next();
    } catch (error) {
        console.error(error);
        return response.status(500).json({
            success: false,
            message: "Internal server error",
            ...(process.env.NODE_ENV === "development" && { error: error.message })
        });
    }
}

export default authenticate_user;
