import express from 'express'
import { register, email_verification, login, logout, refresh_token } from '../controllers/auth.js'
import input_validation, { login_validation } from '../middleware/input_validation.js'
import authenticate_user from '../middleware/auth_middleware.js'
import { registerLimiter, loginLimiter, refreshLimiter } from '../middleware/rate_limiter.js'

const router = express.Router();
router.get('/home', authenticate_user, (request, response)=>{
   response.json({
    success: true,
    message: 'Welcome to the Home Page'
   })
})
router.route('/register')
.post(registerLimiter, input_validation, register)

router.post('/verify', email_verification)

router.route('/login')
.post(loginLimiter, login_validation, login)

router.post('/logout', authenticate_user, logout)
router.post('/refresh-token', refreshLimiter, refresh_token)

export default router