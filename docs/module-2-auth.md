# Module 2 - Frontend UI and Authentication

## Objective
Add farmer registration/login and protected dashboard access backed by JWT auth and MongoDB Atlas.

## Implemented
- Backend: `User` model (bcrypt password hashing), register/login/profile endpoints, validation, JWT signing, bearer-token middleware.
- Frontend: landing page (existing), register/login pages, AuthContext/session persistence, Axios auth interceptor, protected route, dashboard shell with sidebar + profile + service status.
- Error handling: validation messages, duplicate email (409), invalid credentials (401), invalid/expired token (401).
- `.env` files are local-only and ignored by Git.

## Verification notes
- Frontend build verified.
- Backend syntax verified.
- API verification requires a real reachable `MONGODB_URI`. Placeholder/example URIs will fail DNS/auth and registration/login cannot pass.
