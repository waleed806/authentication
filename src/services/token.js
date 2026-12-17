import jwt from 'jsonwebtoken'
import dotenv from "dotenv";
dotenv.config();

export function create_Access_token(user){
   const payload = {
    sub: user._id.toString(),
    role: user.role
  };

  const access_token = jwt.sign(payload, process.env.JWT_ACCESS, {
    expiresIn: '15m'
  })
  return access_token
}

export function create_Refresh_token(user){
   const payload = {
    sub: user._id.toString(),
    role: user.role
  };

  const  refresh_token = jwt.sign(payload, process.env.JWT_REFRESH, {
    expiresIn: '15d'
  })
  return refresh_token
}

export function create_email_verification_token(user){
    const payload = {
    sub: user._id.toString(),
    role: user.role
  };

  const  email_token = jwt.sign(payload, process.env.JWT_EMAIL_VERFICATION, {
    expiresIn: '10min'
  })
  return email_token
}

