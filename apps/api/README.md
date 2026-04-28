# @rinki/api

Express + Socket.IO API for RINKI.

## Routes (MVP)

- `POST /auth/request-otp`
- `POST /auth/verify-otp`
- `GET /me`
- `GET /profile/me`
- `PUT /profile/me`
- `GET /discovery/feed`
- `POST /swipe`
- `GET /matches`
- `GET /matches/:matchId/messages`
- `POST /messages`
- `POST /report`
- `POST /block`

## Realtime (Socket.IO)

- Authenticate with `Authorization: Bearer <token>`
- Join match rooms automatically after connect

