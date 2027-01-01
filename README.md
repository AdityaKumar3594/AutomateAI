<p align="center">
  <img src="frontend/public/automate-ai-logo.svg" alt="Automate AI Logo" width="72" height="72" />
</p>

<h1 align="center">Automate AI</h1>

<p align="center">
  A full-stack AI automation workspace powered by LangGraph, custom tool-scoped agents, human-in-the-loop approvals, and recurring schedules.
</p>

<p align="center">
  <a href="#features">Features</a> •
  <a href="#architecture">Architecture</a> •
  <a href="#getting-started">Getting Started</a> •
  <a href="#configuration">Configuration</a> •
  <a href="#api-overview">API Overview</a> •
  <a href="#deployment">Deployment</a>
</p>

---

Automate AI connects a conversational React workspace to real external services—**Gmail**, **Google Calendar**, **Instagram**, **Cloudinary**, and **Web Search**—through customizable AI agents. Sensitive write actions pause behind an editable approval card before executing, and every action is recorded in a MongoDB activity log.

## Features

- **Custom AI Agents & Starter Templates** — Create agents with custom instructions, knowledge bases, and strictly enforced per-agent tool selection. Start from built-in templates (*Email Assistant*, *Instagram Creator*, *Meeting Scheduler*, *Study & Research Helper*).
- **Single Shared Chat Timeline** — Keep one continuous conversation across agents with subtle switch dividers, per-response agent badges, dynamic suggestion chips, and real-time SSE token streaming.
- **Editable Human-in-the-Loop Approvals** — Actions such as sending emails, creating calendar events, and publishing Instagram posts pause via LangGraph `interrupt`. Review and edit fields (`to`, `subject`, `body`, `caption`, event details) directly on the approval card before approving or rejecting.
- **Scheduled Automations** — Run any agent automatically on an interval, hourly, daily, or weekly schedule (`Asia/Kolkata` timezone by default). Schedules that trigger approval-gated actions safely pause instead of auto-executing.
- **OAuth Integrations & Media Uploads** — Connect Google (Gmail & Calendar) and Meta (Instagram Unified Login) with AES-encrypted token storage in MongoDB, plus Cloudinary image uploads for Instagram publishing.
- **Activity Log Drawer** — Inspect recent server-logged actions (emails sent, calendar events created, images uploaded/published, scheduled runs) with filtering and deletion support.
- **Public Landing & Auth Flow** — Public `/` marketing page, Firebase authentication with JWT cookies and `Authorization: Bearer` fallback, and protected workspace routes (`/app`, `/agents`, `/create-agent`, `/edit-agent/:id`, `/integrations`, `/schedules`).

## Architecture

```mermaid
flowchart LR
  User["Browser (React + Vite)"] -->|"HTTPS + SSE / JWT or Bearer"| API["Express 5 API"]
  API --> Auth["Firebase Admin + JWT"]
  API --> LG["LangGraph Agents & ChatGraph"]
  LG --> Groq["ChatGroq LLM"]
  LG --> Tools["Scoped Tools (Gmail, Calendar, Instagram, Calculator, Web Search)"]
  LG --> Saver["MongoDB Checkpointer (langgraph)"]
  API --> DB["MongoDB (Users, Agents, Integrations, Schedules, Activity)"]
  API --> Sched["Background Scheduler (60s poll)"]
  Sched --> LG
  API --> Cloud["Cloudinary"]
```

### Project Structure

```text
AutomateAI/
├── backend/
│   ├── config/          # MongoDB, Firebase Admin, Cloudinary, OAuth, AES encryption
│   ├── controllers/     # Auth, agents, chat/SSE, integrations, activity, schedules
│   ├── mcp/             # MCP tool adapter integration
│   ├── middleware/      # Auth protection (cookie + Bearer fallback)
│   ├── models/          # Mongoose schemas
│   ├── routes/          # Express route definitions
│   ├── tests/           # Node.js built-in test runner suite
│   ├── utils/           # LangGraph graphs, tool filtering, approval editor, scheduler
│   └── index.js         # Server entry point
└── frontend/
    ├── features/        # API client modules (auth, agent, chat, integration, activity, schedule)
    ├── public/          # Static assets including automate-ai-logo.svg
    └── src/
        ├── components/  # ActionCard, ActivityDrawer, ApprovalCard, landing primitives
        ├── data/        # Agent templates & dynamic prompt suggestions
        ├── pages/       # Landing, Login, Home, Agents, CreateAgent, Integrations, Schedules
        ├── redux/       # User & agent slices
        └── App.jsx      # Route definitions & auth guards
```

## Getting Started

### Prerequisites

- **Node.js** `>= 20`
- **MongoDB** database (local or MongoDB Atlas)
- **Groq API key** for LLM inference
- **Firebase project** with Google Sign-In enabled
- Optional (for full integration support): Google Cloud OAuth credentials, Meta App (Instagram Unified Login), and Cloudinary credentials

### Installation

Clone the repository and install dependencies for both backend and frontend:

```bash
git clone <your-repo-url>
cd AutomateAI

npm --prefix backend install
npm --prefix frontend install
```

### Running Locally

Start the backend and frontend in separate terminals:

```bash
# Terminal 1 — Backend (http://localhost:8000)
npm --prefix backend run dev

# Terminal 2 — Frontend (http://localhost:5173)
npm --prefix frontend run dev
```

Verify the backend is healthy by opening `http://localhost:8000/health`.

## Configuration

> [!IMPORTANT]
> Never commit `.env` files, service account JSON files, API keys, or encryption secrets to source control.

### Backend (`backend/.env`)

| Variable | Required | Description |
| :--- | :---: | :--- |
| `PORT` | No | HTTP server port (defaults to `8000`). |
| `NODE_ENV` | No | Set to `production` in deployed environments for secure cross-site cookies. |
| `FRONTEND_URL` | Yes | Allowed CORS origin (e.g., `http://localhost:5173` or your Vercel URL). |
| `MONGODB_URI` | Yes | MongoDB connection string used by Mongoose and LangGraph checkpoints. |
| `JWT_SECRET` | Yes | Secret used to sign session JWTs and OAuth state tokens. |
| `ENCRYPTION_KEY` | Yes | 32-byte key (64 hex characters) for encrypting stored OAuth tokens. |
| `GROQ_API_KEY` | Yes | API key for `@langchain/groq`. |
| `FIREBASE_PROJECT_ID` | Yes | Firebase project ID for verifying client ID tokens. |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Recommended | Single-line Firebase service account JSON string for production hosts without ADC. |
| `GOOGLE_CLIENT_ID` | Optional | Google OAuth client ID (Gmail & Calendar). |
| `GOOGLE_CLIENT_SECRET` | Optional | Google OAuth client secret. |
| `GOOGLE_REDIRECT_URI` | Optional | Google OAuth callback URL (`GOOGLE_REDIRECT_URL` is also supported as a fallback). |
| `META_APP_ID` | Optional | Meta App ID for Instagram Unified Login. |
| `META_APP_SECRET` | Optional | Meta App secret. |
| `META_CONFIG_ID` | Optional | Meta Business Login for Instagram configuration ID. |
| `META_REDIRECT_URI` | Optional | Meta OAuth callback URL (`/api/integrations/meta/callback` or `/instagram/callback`). |
| `META_GRAPH_VERSION` | Optional | Meta Graph API version override. |
| `CLOUDINARY_CLOUD_NAME` | Optional | Cloudinary cloud name for chat image uploads. |
| `CLOUDINARY_API_KEY` | Optional | Cloudinary API key. |
| `CLOUDINARY_API_SECRET` | Optional | Cloudinary API secret. |

### Frontend (`frontend/.env`)

| Variable | Required | Description |
| :--- | :---: | :--- |
| `VITE_FIREBASE_API_KEY` | Yes | Firebase Web API key used by the client SDK for authentication. |
| `VITE_SERVER_URL` | Production | Backend base URL used outside Vite dev proxy (e.g., `https://your-api.onrender.com`). |

## API Overview

All routes except `/health` and authentication endpoints require a valid session cookie or `Authorization: Bearer <token>` header.

| Prefix | Highlights |
| :--- | :--- |
| `/health` | Service health check (`{ status, uptime }`). |
| `/api/auth` | Firebase sign-in, session check (`/me`), and logout (rate-limited). |
| `/api/agent` | Create, list, read, update, and delete user-owned agents. |
| `/api/chat` | SSE streaming (`/stream`), standard chat, agent chat, editable approval resume, image upload (`/upload`), history, and threads (rate-limited). |
| `/api/integrations` | List connected providers, initiate Google/Meta OAuth, callbacks, and disconnect. |
| `/api/activity` | Retrieve and delete user-scoped activity log entries. |
| `/api/schedules` | Create, list, update, toggle, delete, and manually trigger (`/run`) scheduled automations. |

## Testing & Verification

Run the backend unit test suite (uses Node's built-in test runner):

```bash
npm --prefix backend test
```

Build the frontend for production:

```bash
npm --prefix frontend run build
```

> [!TIP]
> The backend tests cover tool filtering, safe math evaluation, Cloudinary uploads, LangGraph memory isolation, OAuth state & token encryption, editable approval sanitization, activity routes, and timezone-aware scheduling.

## Deployment

Automate AI is designed to deploy cleanly as a split backend/frontend setup (for example, **Render** + **Vercel**):

1. **Backend (Render)**
   - Root directory: `backend`
   - Build command: `npm install`
   - Start command: `npm start`
   - Configure all required environment variables, setting `NODE_ENV=production` and `FRONTEND_URL` to your deployed frontend origin.
2. **Frontend (Vercel)**
   - Root directory: `frontend`
   - Build command: `npm run build`
   - Output directory: `dist`
   - Set `VITE_SERVER_URL` to your deployed backend URL.
   - SPA routing is handled by `frontend/vercel.json`.

