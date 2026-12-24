# 📬 MailMind

**An AI-assisted email platform that turns your inbox into tasks, calendar events and reminders.**

MailMind connects to Gmail, iCloud and any IMAP mailbox, sorts incoming mail into categories and reads it with an LLM running on your own machine. Anything new it finds is saved as a **proposal**: you approve it or reject it.

![NestJS](https://img.shields.io/badge/NestJS-E0234E?style=flat-square&logo=nestjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=flat-square&logo=prisma&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-F7931E?style=flat-square&logo=scikitlearn&logoColor=white)
![Ollama](https://img.shields.io/badge/Ollama-000000?style=flat-square&logo=ollama&logoColor=white)

> **Status:** in active development. The API and web app are the most complete parts; the mobile app is at an early stage.

## ✨ Features

- **One inbox for several accounts:** Gmail over OAuth, iCloud and generic IMAP, with sending, drafts, stars and folders
- **Automatic categories:** a machine learning model sorts Turkish mail into six categories
- **AI proposals:** tasks, calendar events and reminders extracted from mail, each with a confidence score
- **Meeting changes:** detects cancelled and rescheduled meetings, and reads `.ics` invitations directly
- **Recurring events:** understands phrases such as "every Monday" and stores them as RRULEs
- **Google Calendar:** pushes approved events to your calendar
- **AI writing:** drafts an email from a short prompt, in Turkish or English, with a chosen tone and length

## 🏗️ Architecture

The backend is a modular monolith. Background workers handle everything slow, so API requests don't wait for mail servers or the LLM.

```mermaid
flowchart LR
  Web[React web app] --> API[NestJS API]
  Mobile[Expo mobile app] --> API
  API --> DB[(PostgreSQL)]
  DB --> Workers[Background workers]
  Workers --> Mail[Gmail / iCloud / IMAP]
  Workers --> ML[FastAPI classifier]
  Workers --> LLM[Ollama LLM]
  Workers --> Cal[Google Calendar]
```

| Folder | What it is |
|---|---|
| `mailmind-api` | NestJS API, background workers and Prisma schema |
| `mailmind-api/ml` | Email classifier: training code, model and FastAPI service |
| `mailmind-api/eval/ai` | Evaluation suite for the LLM's email analysis |
| `mailmind-web` | React + Vite + Tailwind web app |
| `mailmind-mobil` | Expo / React Native mobile app |

**Design choices**

- **Outbox pattern:** connecting a mailbox writes an event to the database, and a worker picks it up from there
- **Safe retries:** workers claim jobs atomically, retry with increasing delays and recover jobs left behind by a crash
- **Automatic pause:** a mailbox that keeps failing to sync is paused instead of being retried forever
- **You stay in control:** new items always wait for approval; changes to existing events are applied automatically only above a confidence threshold

**Security**

- Passwords and refresh tokens are hashed with Argon2
- 15-minute access tokens, with refresh tokens rotated on every use and backed by database sessions
- IMAP passwords and OAuth credentials are encrypted with AES-256-GCM

## 🤖 Email classifier

Word and character n-gram TF-IDF features are combined with numeric ones, such as length and punctuation. Four models were compared on a 2,044-email test set:

| Model | Accuracy | Macro F1 |
|---|:---:|:---:|
| **Linear SVM** (in use) | **90.1%** | **0.884** |
| Logistic Regression | 88.6% | 0.868 |
| Naive Bayes | 85.4% | 0.829 |
| XGBoost | 84.8% | 0.821 |

An earlier 10-category version lives in [mailmind-model](https://github.com/GokhanGuclu/mailmind-model).

## 🚀 Getting started

You need Node.js 20+, Docker and [Ollama](https://ollama.com).

**1. Create `mailmind-api/.env`**

```dotenv
DATABASE_URL="postgresql://mailmind:mailmind_dev@localhost:5432/mailmind?schema=public"
JWT_ACCESS_SECRET="a-long-random-string"
JWT_REFRESH_SECRET="another-long-random-string"
MAILBOX_CRED_KEY_V1="output of: openssl rand -base64 32"
OLLAMA_MODEL="qwen2.5:7b-instruct"

# Only for Gmail and Google Calendar
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
GOOGLE_REDIRECT_URI="http://localhost:4000/integrations/google/callback"
```

**2. Start the database, classifier and API**

```bash
ollama pull qwen2.5:7b-instruct

cd mailmind-api
docker volume create mailmind_pgdata_mailmind
docker compose up -d postgres classifier
npm install
npx prisma migrate dev
npm run start:dev          # http://localhost:4000
```

**3. Start the web app** in a second terminal

```bash
cd mailmind-web
npm install
npm run dev                # http://localhost:5173
```

## 🧪 Tests

```bash
cd mailmind-api
npm test                   # unit tests
npm run ai:eval            # LLM evaluation on 34 sample emails, needs Ollama
```

More detail: [authentication module](./mailmind-api/src/modules/iam/README.md) · [AI evaluation](./mailmind-api/eval/ai/README.md)

## 📄 License

[MIT](./LICENSE)
