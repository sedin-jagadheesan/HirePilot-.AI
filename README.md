# HirePilot AI

HirePilot AI is a full-stack SaaS starter for AI-assisted hiring workflows. It includes a Next.js HR dashboard, a candidate interview experience, an Express/Prisma backend, workflow automation rules, live proctoring, analytics, email delivery, and OpenAI-powered interview generation/evaluation.

## What is included

- HR authentication and interview management
- AI-generated question sets and resume-based question generation
- Candidate invite links, OTP verification, and session binding
- Multi-round interview flows with automatic progression and workflow rules
- Result scoring, analytics, proctoring events, and live monitoring
- Email notifications for invites and decisions
- PostgreSQL, Prisma, Redis, Socket.IO, and Next.js integration

## Workspace structure

- `frontend`: Next.js 14 dashboard and candidate app
- `backend`: Express API, Prisma schema, Socket.IO server, business logic
- `docker-compose.yml`: local PostgreSQL and Redis setup for containerized development
- `.env.example`: shared environment template for local setup

## Local setup

1. Copy `.env.example` to `.env` and update the secrets and service URLs.
2. Install dependencies:

```bash
npm install
```

3. Generate Prisma client:

```bash
npm run prisma:generate
```

4. Start the required infrastructure. You can use Docker Compose for PostgreSQL and Redis:

```bash
docker compose up -d postgres redis
```

5. Start the full app:

```bash
npm run dev
```

Frontend runs on `http://localhost:3000` and the backend API runs on `http://localhost:8080`.

## Important environment variables

- `DATABASE_URL`: PostgreSQL connection string
- `REDIS_URL`: Redis connection string
- `JWT_SECRET`: long random secret, minimum 32 characters
- `OPENAI_API_KEY`: required for AI evaluation, transcription, and question generation
- `EMAIL_PROVIDER`: `smtp` or `sendgrid`
- `NEXT_PUBLIC_API_URL`: frontend API base URL
- `NEXT_PUBLIC_SOCKET_URL`: frontend Socket.IO URL
- `ALLOWED_ORIGINS`: comma-separated CORS allowlist

## Useful scripts

```bash
npm run dev
npm run build
npm run prisma:generate
npm run prisma:migrate
npm run lint --workspace frontend
```

## Notes

- The backend validates environment variables on startup and will fail fast if required values are missing.
- The frontend lint command now expects a standard ESLint setup in `frontend/.eslintrc.json`.
- For production, configure real PostgreSQL, Redis, email credentials, HTTPS origins, and OpenAI credentials before deploying.
