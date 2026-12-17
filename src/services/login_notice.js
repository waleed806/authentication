import nodemailer from "nodemailer";
import dotenv from 'dotenv'
dotenv.config()



export async function login_notice(info, email, username) {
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
        subject: 'New Login Alert',
        text: `Hello ${username}, a new login to your account was detected (${info}). If this wasn't you, please reset your password immediately.`
    };

    await transporter.sendMail(mail_configuration);
}