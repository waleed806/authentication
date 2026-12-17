# Authentication API

A Node.js and Express authentication service using MongoDB, JWTs in `httpOnly` cookies, session tracking, refresh token rotation, and email verification.

## Tech Stack

- **Runtime & Framework:** Node.js (ES Modules), Express 5
- **Database:** MongoDB with Mongoose
- **Auth & Security:** `jsonwebtoken`, `bcryptjs`, `cookie-parser`, `helmet`, `cors`, `express-rate-limit`
- **Validation & Email:** `joi`, `nodemailer`

## Project Structure

```text
authentication/
├── index.js
├── package.json
└── src/
    ├── config/
    │   └── database_connection.js
    ├── controllers/
    │   └── auth.js
    ├── middleware/
    │   ├── auth_middleware.js
    │   ├── input_validation.js
    │   └── rate_limiter.js
    ├── models/
    │   ├── session_schema.js
    │   └── user_schema.js
    ├── routes/
    │   └── route.js
    └── services/
        ├── login_notice.js
        ├── send_email.js
        ├── send_otp.js
        └── token.js
```

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Create a `.env` file in the project root:

```env
PORT=8000
NODE_ENV=development
CLIENT_URL=http://localhost:3000

MONGO_URL=mongodb+srv://<username>:<password>@<cluster>/<db-name>

JWT_ACCESS=your_access_token_secret
JWT_REFRESH=your_refresh_token_secret
JWT_EMAIL_VERFICATION=your_email_verification_secret

SMTP_USER=your_smtp_email
SMTP_PASS=your_smtp_password
```

> If your mail provider uses 2FA, use an app-specific password for `SMTP_PASS`.

### 3. Run the server

```bash
node index.js
```

The server starts on `http://localhost:8000` (or your configured `PORT`).

## API Endpoints

All routes are prefixed with `/api/auth`.

| Method | Endpoint | Auth | Rate Limit | Description |
| --- | --- | --- | --- | --- |
| `POST` | `/register` | Public | 5 / hour | Validates input, creates user, sends verification email |
| `POST` | `/verify` | Bearer token | — | Verifies user email using the token sent via email |
| `POST` | `/login` | Public | 5 / 15 min | Authenticates user, creates session, sends login alert email, sets auth cookies |
| `POST` | `/refresh-token` | Refresh cookie | 20 / 15 min | Rotates refresh token and issues a new access token |
| `POST` | `/forget-password` | Public | — | Generates a 6-digit OTP (10 min expiry), hashes it, and emails it |
| `POST` | `/validate-otp` | Public | — | Verifies the OTP against the stored hash and marks OTP as verified |
| `POST` | `/change-password` | OTP verified | — | Updates password after OTP verification and clears active sessions |
| `POST` | `/logout` | Authenticated | — | Deletes active session and clears auth cookies |
| `GET` | `/home` | Authenticated | — | Sample protected route |

### Request Examples

**Register** — `POST /api/auth/register`

```json
{
  "username": "waleed",
  "email": "waleed@example.com",
  "password": "password123"
}
```

**Verify Email** — `POST /api/auth/verify`

```http
Authorization: Bearer <email_verification_token>
```

**Login** — `POST /api/auth/login`

```json
{
  "email": "waleed@example.com",
  "password": "password123"
}
```

**Forget Password** — `POST /api/auth/forget-password`

```json
{
  "email": "waleed@example.com"
}
```

**Validate OTP** — `POST /api/auth/validate-otp`

```json
{
  "email": "waleed@example.com",
  "otp": "482910"
}
```

**Change Password** — `POST /api/auth/change-password`

```json
{
  "email": "waleed@example.com",
  "newPassword": "newpassword123",
  "confirmPassword": "newpassword123"
}
```

## How Auth & Sessions Work

- **Passwords** are hashed before saving via a Mongoose `pre('save')` hook and excluded from queries by default (`select: false`).
- **Access tokens** expire in `15m` and are stored in an `httpOnly` cookie (`access_token`). Protected routes also accept `Authorization: Bearer <token>` as a fallback.
- **Refresh tokens** expire in `15d`, are stored in an `httpOnly` cookie (`refresh_token`), and are hashed with `bcrypt` in the `session` collection alongside the client's `user_agent`, `ip_address`, and `login_at`.
- **Login alerts:** On successful login, an email notice with the device (`user-agent`), IP address, and UTC timestamp is sent via `login_notice.js` (email delivery errors are logged without blocking login).
- **Token rotation:** Calling `/refresh-token` validates the cookie against the stored session hash and issues a new pair of tokens. If a token mismatch is detected, the session is deleted immediately.
- **Password reset (OTP):** `/forget-password` generates a cryptographically secure 6-digit OTP (`crypto.randomInt`), hashes it with `bcrypt`, stores it with a 10-minute expiry (`otpExpires`), and emails it via `send_otp.js`. `/validate-otp` verifies the OTP and sets `isOtpVerified = true`, allowing `/change-password` to update the password and invalidate all existing sessions.
- **Production error handling:** Detailed `error.message` fields on `500` responses are only included when `NODE_ENV=development`.
