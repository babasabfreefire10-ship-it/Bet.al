# BET.AL — Sportsbook demo starter

A responsive Albanian-language sportsbook-style website with Express API, SQLite database and admin panel. It is a **demo scaffold**, not a licensed gambling service.

## Current capabilities
- Mobile-first sportsbook-inspired home page.
- Fictional demo fixtures only; no real odds or live feed.
- SQLite users and audit log tables.
- Admin login using a password hash (bcrypt).
- Admin summary, user list and suspend/activate controls.
- Rate-limited login, JWT sessions, Helmet headers.
- Explicitly blocked `/api/wagers` endpoint.
- Provider adapter seam for a future contracted sports-data feed.

## Not included / must not be represented as ready
- No real-money deposits, withdrawals, betting, settlement or wallet.
- No real sports data credentials.
- No operator integration or licence.
- No KYC/AML vendor integration or regulator certification.
- No payment processing.

## Run locally
Requirements: Node.js 20+.

```bash
npm install
cp .env.example .env
```

Edit `.env`:
- Set `JWT_SECRET` to a random secret of at least 32 characters.
- Set `ADMIN_EMAIL`.
- Set `ADMIN_PASSWORD` to a strong password of at least 14 characters.

Then:
```bash
npm run admin
npm start
```
Open http://localhost:3000

## API routes
- `GET /api/health`
- `GET /api/events` — fictional demo events
- `POST /api/auth/login`
- `GET /api/me`
- `GET /api/admin/summary` — admin only
- `GET /api/admin/users` — admin only
- `PATCH /api/admin/users/:id/status` — admin only
- `GET /api/operator/status`
- `POST /api/wagers` — intentionally returns HTTP 403

## Before any regulated launch
1. Obtain Albanian legal advice and verify the current licensing position with AMLF / the competent authority.
2. The licensed operator must contract the platform/software and sports-data suppliers and provide documented API specifications, sandbox credentials and production credentials.
3. Implement only the contracted operator's wallet, bet placement, pricing, settlement, cancellation, limits and reconciliation APIs. Never store or calculate a real-money balance in this demo.
4. Complete identity/age verification, exclusion-register checks, AML/CFT, responsible-gambling controls, complaints handling, audit retention, security testing and regulator/system certification as required.
5. Use a compliant payment institution/bank and obtain written approval before enabling payments.
6. Have the operator and its counsel sign off the full system before any production activation.

## Security notes
- Keep `.env` private and never commit it.
- Use HTTPS, secure hosting, backups, monitoring and secret rotation.
- Add CSRF protection if cookie-based auth is introduced.
- Use a managed database and proper migrations for production.
- Review CORS, CSP and session policy with a security engineer before launch.

## License
Private starter project. Add your own licence terms before distributing.
