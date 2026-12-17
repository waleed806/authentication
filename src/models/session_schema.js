import mongoose from "mongoose";

const session_schema = new mongoose.Schema({
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'user'
    },

    user_agent: {
        type: String
    },

    ip_address: {
        type: String
    },

    login_at: {
        type: Date,
        default: Date.now
    },

    refresh_token: {
        type: String,
        required: true
    }
}, { timestamps: true });


const session = mongoose.model('session', session_schema)
export default session