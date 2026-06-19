# IELTS Web

## Prerequisites

- [Node.js](https://nodejs.org/en/download/) >= 22
- [pnpm](https://pnpm.io/) >= 10

## Installation

```bash
pnpm install
```

## Environment

Local development placeholders live in `.env.development`:

```dotenv
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_API_BASE_URL=http://localhost:3000
GOOGLE_CLIENT_ID=replace-with-google-client-id
GOOGLE_CLIENT_SECRET=replace-with-google-client-secret
JWT_SECRET=replace-with-at-least-32-random-characters
DATABASE_PATH=./data/ielts.sqlite
READING_DATA_DIR=../reading/data
```

Environment variables:

- `NEXT_PUBLIC_APP_URL`: public app origin, usually `http://localhost:3000` locally.
- `NEXT_PUBLIC_API_BASE_URL`: API origin, usually `http://localhost:3000` locally.
- `GOOGLE_CLIENT_ID`: Google OAuth client ID.
- `GOOGLE_CLIENT_SECRET`: Google OAuth client secret.
- `JWT_SECRET`: at least 32 random characters used to sign session cookies.
- `DATABASE_PATH`: SQLite database file path. The default is `./data/ielts.sqlite`.
- `READING_DATA_DIR`: read-only IELTS Reading JSON data directory. The default is `../reading/data` relative to this app.

Create the SQLite parent directory before running the app if it does not exist:

```bash
mkdir -p data
```

Configure Google OAuth with this authorized redirect URI for local development:

```text
http://localhost:3000/api/auth/callback
```

For production, set the same callback path on your production origin, for example `https://your-domain.example/api/auth/callback`.

## Development

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Build

```bash
pnpm build
```

## Checks

```bash
pnpm test
pnpm typecheck
pnpm build
```

## Local Setup Commands

```bash
pnpm install
pnpm test
pnpm typecheck
pnpm build
pnpm dev
```

## Production

Using Docker:

```bash
docker build -t frontend .
docker run -p 3000:3000 frontend
```

or in a Node.js server:

```bash
pnpm start
```
