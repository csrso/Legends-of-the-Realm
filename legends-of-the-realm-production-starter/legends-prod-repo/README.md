# Legends of the Realm — Hardened Starter

## What this includes

- server-authoritative gameplay
- DB-backed accounts and characters
- refresh-token rotation with httpOnly cookies
- short-lived socket access tokens
- auth rate limiting
- socket event rate limiting
- moderation/report persistence
- rejected-name persistence
- audit logging
- SQLite backup script
- separated backend/frontend structure

## Run locally

### Backend

```bash
cd backend
cp .env.example .env
npm install
npm start
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Before production

- set real secrets in `.env`
- set `CLIENT_ORIGIN`
- set `COOKIE_SECURE=true`
- serve through HTTPS/WSS
- run `npm run backup` on a schedule
- plan Postgres + Redis before scaling out

## Important note

This is a hardened starter, not a finished enterprise MMO stack.
