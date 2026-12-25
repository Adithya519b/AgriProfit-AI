# API Documentation (current: Module 2)

Base URL: `http://localhost:5000/api`

## Health
- `GET /health` — backend status including DB state.

## Authentication
- `POST /auth/register`
  - Body: `{ "name": string, "email": string, "password": string, "phone"?: string }`
  - Rules: name 2-80 chars, valid email, password 8+ chars with letter and number.
  - Responses: `201 { success, token, user }`, `400` validation, `409` duplicate email.
- `POST /auth/login`
  - Body: `{ "email": string, "password": string }`
  - Responses: `200 { success, token, user }`, `400` validation, `401` invalid credentials.
- `GET /auth/profile`
  - Header: `Authorization: Bearer <token>`
  - Responses: `200 { success, user }`, `401` missing/invalid/expired token.

Passwords are hashed with bcrypt. JWT secret/expiry come from backend `.env`.
