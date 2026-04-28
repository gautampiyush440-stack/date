## API (MVP) — minimal contract

### Auth

- `POST /auth/request-otp`
  - Body: `{ email }`
  - Response: `{ ok: true }`
- `POST /auth/verify-otp`
  - Body: `{ email, code }`
  - Response: `{ token, user }`

### User

- `GET /me`
  - Response: `{ id, email, emailVerified }`

### Profile

- `GET /profile/me`
  - Response: `Profile`
- `PUT /profile/me`
  - Body: `ProfileUpsert`
  - Response: `Profile`

### Discovery

- `GET /discovery/feed`
  - Response: `{ cards: DiscoveryCard[] }`

### Swipes/Matches

- `POST /swipe`
  - Body: `{ toUserId, direction }`
  - Response: `{ matched, matchId }`
- `GET /matches`
  - Response: `{ matches: MatchListItem[] }`

### Chat

- `GET /matches/:matchId/messages`
  - Response: `{ messages: Message[] }`
- `POST /messages`
  - Body: `{ matchId, body }`
  - Response: `{ message: Message }`

### Safety

- `POST /report`
  - Body: `{ reportedId, reason, details? }`
  - Response: `{ ok: true }`
- `POST /block`
  - Body: `{ blockedId }`
  - Response: `{ ok: true }`

