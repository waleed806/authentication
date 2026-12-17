import nodemailer from "nodemailer";
import dotenv from 'dotenv'
dotenv.config()



export async function send_email(token, email, username) {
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
        subject: 'Email verification',
        text: `Hello ${username}, please verify your email using this token: ${token}`
    };

    await transporter.sendMail(mail_configuration);
}