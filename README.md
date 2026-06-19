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

## Development

```bash
pnpm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Build

```bash
pnpm run build
```

## Checks

```bash
pnpm test
pnpm typecheck
```

## Production

Using Docker:

```bash
docker build -t frontend .
docker run -p 3000:3000 frontend
```

or in a Node.js server:

```bash
pnpm run start
```
