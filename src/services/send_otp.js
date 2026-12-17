import nodemailer from "nodemailer";
import dotenv from 'dotenv'
dotenv.config()



export async function send_email(otp, email, username) {
    const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
        },
    });

    const mail_configuration = {
        from: process.env.SMTP_USER,
        to: email,
        subject: 'Your Verification OTP',
        text: `Hello ${username}, your OTP code is: ${otp}. It will expire in 10 minutes. Do not share this code with anyone.`
    };

    await transporter.sendMail(mail_configuration);
}