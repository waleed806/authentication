import mongoose from "mongoose";
import bcrypt from 'bcryptjs'

const UserSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true
    },

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },

    password: {
        type: String,
        required: true,
        select: false
    },

    role: {
        type: String,
        enum: ["USER", "ADMIN"],
        default: "USER"
    },

    isVerified: {
        type: Boolean,
        default: false
    },

    isLoggedin: {
        type: Boolean,
        default: false
    },

    otp: {
        type: String,
        default: null,
        select: false
    },

    otpExpires: {
        type: Date,
        default: null,
        select: false
    },

    isOtpVerified: {
        type: Boolean,
        default: false
    }
}, { timestamps: true });

UserSchema.pre('save', async function () {
    if (!this.isModified('password')) return;
    const hashedPassword = await bcrypt.hash(this.password, 10)
    this.password = hashedPassword
})

const UserModel = mongoose.model('user', UserSchema)
export default UserModel