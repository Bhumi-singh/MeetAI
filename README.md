# MeetAI

AI-powered video meetings with transcription, a meeting assistant and automatic minutes.

![MeetAI CI](https://github.com/Bhumi-singh/MeetAI/actions/workflows/ci.yml/badge.svg)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=nodedotjs&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)
![WebRTC](https://img.shields.io/badge/WebRTC-Real--time-263238?logo=webrtc)

**Live demo:** https://meetai-uqh5.onrender.com

> The demo runs on a free instance, so the first load after a period of inactivity can take about a minute. AI features depend on Gemini API quota and availability.

## Features

- **Secure accounts:** hashed passwords, short-lived access tokens, refresh-token rotation and session tracking
- **Video meetings:** peer-to-peer video and audio, screen sharing and real-time chat
- **Transcription:** opt-in microphone transcription in roughly 30-second clips
- **AI assistant:** ask questions about the meeting transcript, chat and saved screen insights
- **Screen analysis:** on-demand analysis of a shared-screen snapshot, with consent
- **Meeting minutes:** host-generated summary with topics, decisions, action items and deadlines
- **History:** revisit past meetings and download minutes as PDF

## Tech stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, React Router, Material UI, Axios, jsPDF |
| Backend | Node.js, Express, Socket.IO, Zod, JWT, bcrypt |
| Real-time | WebRTC, MediaRecorder, Web Audio API |
| Database | MongoDB Atlas, Mongoose |
| AI | Google Gemini (`@google/genai`) |
| DevOps | Render, Docker, Docker Compose, GitHub Actions |

## Architecture

```mermaid
flowchart LR
    Browser["React client"]
    API["Express API + Socket.IO"]
    Peer["Other participants"]
    DB[("MongoDB Atlas")]
    Gemini["Gemini API"]

    Browser <-->|"REST, signaling, chat"| API
    Browser <-->|"WebRTC media"| Peer
    API <--> DB
    API <-->|"Audio, screen frames, meeting context"| Gemini
```

In production, a single service serves both the built React app and the API. Gemini credentials stay on the backend.

## Getting started

### Prerequisites

- Node.js 22 and npm
- A MongoDB Atlas database
- A Gemini API key

### 1. Clone

```bash
git clone https://github.com/Bhumi-singh/MeetAI.git
cd MeetAI
```

### 2. Configure

Copy `Backend/.env.example` to `Backend/.env`, and `Frontend/.env.example` to `Frontend/.env`.

| Backend variable | Value |
|---|---|
| `PORT` | `8000` |
| `NODE_ENV` | `development` |
| `CLIENT_URL` | `http://localhost:3000` |
| `MONGO_URL` | MongoDB connection string |
| `MONGO_DB_NAME` | Database name |
| `JWT_ACCESS_SECRET` | Random string, 64+ characters |
| `JWT_REFRESH_SECRET` | A different random string, 64+ characters |
| `JWT_ACCESS_EXPIRES_IN` | `15m` |
| `JWT_REFRESH_EXPIRES_IN` | `7d` |
| `BCRYPT_SALT_ROUNDS` | `12` |
| `GEMINI_API_KEY` | Your Gemini API key |
| `GEMINI_MODEL` | `gemini-3.6-flash` |

Frontend: `VITE_API_URL=http://localhost:8000`

Generate each JWT secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### 3. Run

Backend:

```bash
cd Backend
npm ci
npm run dev
```

Frontend, in a second terminal:

```bash
cd Frontend
npm ci
npm run dev
```

Open http://localhost:3000. The backend health check is at http://localhost:8000/health.

### Run with Docker (local development)

```bash
docker compose up --build -d
docker compose down
```

## Deploy on Render

Create a **Web Service** with the **Node** runtime and leave the root directory empty.

**Build command**

```bash
npm ci --prefix Frontend --include=dev && npm run build --prefix Frontend && npm ci --prefix Backend
```

**Start command**

```bash
npm start --prefix Backend
```

Add the backend variables above (Render sets `PORT` itself), with these differences:

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `NODE_VERSION` | `22` |
| `CLIENT_URL` | Your Render URL, without a trailing slash |
| `VITE_API_URL` | The same Render URL |

Allow the service to reach your database under **Network Access** in MongoDB Atlas.

## Using MeetAI

1. Register, log in and create a meeting.
2. Share the meeting code with participants.
3. Turn on your microphone and click **Start Transcription**. Screen sharing pauses transcription.
4. Open **AI Assistant** to ask questions or analyze a shared screen.
5. As host, click **End & Summarize**. The summary appears in **History**.

## Testing

```bash
npm --prefix Backend test
npm --prefix Frontend run build
```

The backend tests cover JWT handling and need JWT secrets in `Backend/.env`. GitHub Actions runs them, builds the frontend and builds both Docker images.

## Security and privacy

- Audio and screen snapshots are sent to Gemini only after consent.
- Raw screenshots are not stored in the database.
- Meeting APIs check membership, and only the host can generate summaries.
- Helmet headers, origin checks, input validation and rate limiting protect the API.

## Known limitations

- WebRTC uses STUN only, so calls may fail on restrictive networks without a TURN server.
- Transcription is near real-time, not live, and depends on Gemini quota.
- AI summaries can miss or misstate details, so review them before relying on them.
- This is a portfolio project and is not production-certified.

## Roadmap

- [ ] Add TURN server support
- [ ] Improve AI quota and error handling
- [ ] Expand integration and authorization tests
- [ ] Reduce frontend bundle size

## Author

[Bhumi Singh](https://github.com/Bhumi-singh)
