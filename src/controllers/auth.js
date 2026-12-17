import UserModel from "../models/user_schema.js"
import { create_Access_token, create_Refresh_token, create_email_verification_token } from '../services/token.js'
import { send_email } from '../services/send_email.js'
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
import bcrypt from "bcryptjs"
import session from '../models/session_schema.js'
import { login_notice } from '../services/login_notice.js'
import { send_otp } from '../services/send_otp.js'
import crypto from 'node:crypto'

dotenv.config()

function generate_access_refresh_token(user) {
    const access_token = create_Access_token(user)
    const refresh_token = create_Refresh_token(user)

    return { access_token, refresh_token }
}

export async function register(request, response) {
    try {
        const { username, email, password } = request.body
        if (!username || !email || !password) {
            return response.status(400)
                .json({
                    success: false,
                    message: 'All fields are required'
                })
        }

        const emailAlreadyExists = await UserModel.findOne({ email })
        if (emailAlreadyExists) return response.status(409).json({
            success: false,
            message: 'email already exists'
        })

        const user = await UserModel.create({
            username,
            email,
            password
        })

        const email_token = create_email_verification_token(user)
        await send_email(email_token, email, username)


        response.json({
            success: true,
            message: 'user registered successfully, Please verify your email',
            username: user.username,
            email: user.email
        })
    } catch (error) {
        console.error(error);
        return response.status(500).json({
            success: false,
            message: 'Internal server error',
            ...(process.env.NODE_ENV === "development" && { error: error.message })
        })
    }
}

export async function email_verification(request, response) {
    try {
        const authHeader = request.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return response.status(401).json({
                success: false,
                message: "Authorization token is missing or invalid"
            });
        }

        const token = authHeader.split(" ")[1];

        let decoded
        try {
            decoded = jwt.verify(token, process.env.JWT_EMAIL_VERFICATION)
        } catch (error) {
            const message =
                error.name === 'TokenExpiredError'
                    ? 'token has been expired'
                    : 'invalid verification token';

            return response.status(401).json({
                success: false,
                message
            });
        }

        const user = await UserModel.findById(decoded.sub)
        if (!user) {
            return response.status(404)
                .json({
                    success: false,
                    message: 'user not found'
                })
        }

        user.isVerified = true;
        await user.save();

        return response.status(201).json({
            success: true,
            message: 'user verified successfuly'
        })

    } catch (error) {
        console.error(error);
        return response.status(500).json({
            success: false,
            message: 'Internal server error',
            ...(process.env.NODE_ENV === "development" && { error: error.message })
        })
    }
};

export async function login(request, response) {
    try {
        const userAgent = request.headers["user-agent"];
        const { email, password } = request.body
        if (!email || !password) {
            return response.status(400)
                .json({
                    success: false,
                    message: "all inputs are required"
                })
        }

        const user = await UserModel.findOne({ email })
            .select('+password');
        if (!user) {
            return response.status(404)
                .json({
                    success: false,
                    message: "user not found"
                })
        }


        const isMatch = await bcrypt.compare(password, user.password)
        if (!isMatch) {
            return response.status(401)
                .json({
                    success: false,
                    message: 'invalid crendentials'
                })
        }

        if (!user.isVerified) {
            return response.status(403).json({
                success: false,
                message: 'kindly verify your account'
            })
        }

        const already_Session = await session.findOne({
            user_id: user._id
        })

        if (already_Session) {
            await session.deleteOne({ user_id: user._id })

        }

        const { access_token, refresh_token } = generate_access_refresh_token(user)
        const hashed_refresh_token = await bcrypt.hash(refresh_token, 10)

        const ip = request.ip;
        const loginTime = new Date();

        await session.create(
            {
                user_id: user._id,
                user_agent: userAgent || "Unknown",
                ip_address: ip,
                login_at: loginTime,
                refresh_token: hashed_refresh_token
            }
        )

        const info = `Device: ${userAgent || "Unknown"}, IP: ${ip || "Unknown"}, Time: ${loginTime.toUTCString()}`;
        try {
            await login_notice(info, email, user.username)
        } catch (mailError) {
            console.error("Failed to send login notice:", mailError.message)
        }

        response.cookie("access_token", access_token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 1000 * 60 * 15
        });

        response.cookie("refresh_token", refresh_token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 1000 * 60 * 60 * 24 * 15
        });

        user.isLoggedin = true
        await user.save()

        return response.status(200)
            .json({
                success: true,
                message: `Welcome back ${user.username}, Login successfull`
            })

    } catch (error) {
        console.error(error);
        return response.status(500).json({
            success: false,
            message: 'Internal server error',
            ...(process.env.NODE_ENV === "development" && { error: error.message })
        })
    }
}

export async function logout(request, response) {
    try {
        await session.deleteOne(
            { user_id: request.user._id }
        );
        request.user.isLoggedin = false;
        await request.user.save();

        response.clearCookie("access_token", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax"
        });

        response.clearCookie("refresh_token", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax"
        });

        return response.status(200).json({
            success: true,
            message: 'Logout successful'
        });
    } catch (error) {
        console.error(error);
        return response.status(500).json({
            success: false,
            message: 'Internal server error',
            ...(process.env.NODE_ENV === "development" && { error: error.message })
        });
    }
}

export async function refresh_token(request, response) {
    const { refresh_token } = request.cookies
    if (!refresh_token) {
        return response.status(401).json({
            success: false,
            message: "Refresh token missing. Please login again"
        })
    }

    try {
        let decoded_refreshToken;
        try {
            decoded_refreshToken = jwt.verify(refresh_token, process.env.JWT_REFRESH);
        } catch (error) {
            const message =
                error.name === "TokenExpiredError"
                    ? "Refresh token has expired. Please login again"
                    : "Invalid refresh token";

            return response.status(401).json({
                success: false,
                message
            });
        }

        const userSession = await session.findOne({ user_id: decoded_refreshToken.sub })
        if (!userSession) {
            return response.status(401).json({ success: false, message: 'Session not found. Please login again' });
        }

        const isMatched = await bcrypt.compare(refresh_token, userSession.refresh_token);
        if (!isMatched) {
            await session.deleteOne({ _id: userSession._id });
            return response.status(401).json({ success: false, message: 'Unauthorized token' });
        }

        const user = await UserModel.findById(decoded_refreshToken.sub);
        if (!user) {
            return response.status(401).json({ success: false, message: 'User not found' });
        }

        const { access_token, refresh_token: new_refresh_token } = generate_access_refresh_token(user);
        const hashed_refresh_token = await bcrypt.hash(new_refresh_token, 10);

        userSession.refresh_token = hashed_refresh_token;
        await userSession.save();

        response.cookie("access_token", access_token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 1000 * 60 * 15
        });

        response.cookie("refresh_token", new_refresh_token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 1000 * 60 * 60 * 24 * 15
        });

        return response.status(200)
            .json({
                success: true,
                message: 'Token refreshed successfully'
            })
    } catch (error) {
        console.error(error);
        return response.status(500).json({
            success: false,
            message: 'Internal server error',
            ...(process.env.NODE_ENV === "development" && { error: error.message })
        });
    }
}

export async function forget_password(request, response) {
    try {
        const { email } = request.body
        if (!email) {
            return response.status(400).json({
                success: false,
                message: "Email is required"
            });
        }

        const user = await UserModel.findOne({ email })
        if (!user) {
            return response.status(404).json({
                success: false,
                message: "user not found"
            });
        }

        const otp = crypto.randomInt(100000, 1000000).toString();
        user.otp = await bcrypt.hash(otp, 10);
        user.otpExpires = new Date(Date.now() + 10 * 60 * 1000);
        user.isOtpVerified = false;
        await user.save();

        await send_otp(otp, user.email, user.username);

        return response.status(200).json({
            success: true,
            message: "OTP sent to your email"
        });
    } catch (error) {
        console.error(error);
        return response.status(500).json({
            success: false,
            message: 'Internal server error',
            ...(process.env.NODE_ENV === "development" && { error: error.message })
        });
    }
}

export async function validate_otp(request, response) {
    try {

        const { email, otp } = request.body;
        if (!otp) {
            return response.status(400).json({
                success: false,
                message: "OTP is required"
            });
        }

        const user = await UserModel.findOne({ email }).select('+otp +otpExpires');
        if (!user) {
            return response.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        if (!user.otp || !user.otpExpires || user.otpExpires < new Date()) {
            return response.status(400).json({
                success: false,
                message: "OTP is invalid or has expired"
            });
        }

        const isOtpValid = await bcrypt.compare(String(otp), user.otp);
        if (!isOtpValid) {
            return response.status(400).json({
                success: false,
                message: "Invalid OTP"
            });
        }

        user.otp = null;
        user.otpExpires = null;
        user.isOtpVerified = true;
        await user.save();

        return response.status(200).json({
            success: true,
            message: "OTP verified successfully"
        });


    } catch (error) {
        console.error(error);
        return response.status(500).json({
            success: false,
            message: 'Internal server error',
            ...(process.env.NODE_ENV === "development" && { error: error.message })
        });
    }
}

export async function change_password(request, response) {
    try {
        const { email, newPassword, confirmPassword } = request.body;
        if (!email || !newPassword || !confirmPassword) {
            return response.status(400).json({
                success: false,
                message: "Email, new password, and confirm password are required"
            });
        }

        if (newPassword !== confirmPassword) {
            return response.status(400).json({
                success: false,
                message: "Passwords do not match"
            });
        }

        if (newPassword.length < 6) {
            return response.status(400).json({
                success: false,
                message: "Password must be at least 6 characters long"
            });
        }

        const user = await UserModel.findOne({ email });
        if (!user) {
            return response.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        if (!user.isOtpVerified) {
            return response.status(403).json({
                success: false,
                message: "Please verify your OTP before changing password"
            });
        }

        user.password = newPassword;
        user.isOtpVerified = false;
        await user.save();

        await session.deleteMany({ user_id: user._id });

        return response.status(200).json({
            success: true,
            message: "Password changed successfully"
        });
    } catch (error) {
        console.error(error);
        return response.status(500).json({
            success: false,
            message: 'Internal server error',
            ...(process.env.NODE_ENV === "development" && { error: error.message })
        });
    }
}