README
MeetAI

AI-powered video conferencing, collaboration and meeting intelligence.

![MeetAI CI](https://github.com/Bhumi-singh/MeetAI/actions/workflows/ci.yml/badge.svg)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=nodedotjs&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)
![WebRTC](https://img.shields.io/badge/WebRTC-Real--time-263238?logo=webrtc)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

MeetAI brings real-time meetings and AI-assisted documentation into a single full-stack workspace. Participants can communicate through video, audio, chat and screen sharing. With explicit consent, Gemini can transcribe microphone audio, answer questions about meeting records and analyze a snapshot of a shared screen. Hosts can generate meeting minutes containing discussion topics, visual insights, decisions, action items and deadlines.

MeetAI is an independent extension of my earlier Zoom-clone project. The original repository is preserved separately. MeetAI uses direct meeting-context prompting, not RAG, embeddings or vector databases.

Features

Area	Capabilities
Authentication	Registration, login, logout, password hashing, short-lived JWT access tokens, refresh-token rotation, session tracking and role-based authorization
Meetings	Create and join meetings, authenticated signaling, peer-to-peer video/audio, screen sharing and real-time chat
Transcription	Consent-based, near-real-time microphone transcription with Gemini using short microphone audio clips
AI assistant	Questions grounded in the meeting transcript, chat and saved visual insights
Screen intelligence	On-demand analysis of a shared-screen JPEG frame using Gemini's multimodal API
Meeting minutes	Host-controlled summary generation, discussion topics, shared-screen overview, key decisions, owners and deadlines
History and exports	Access to previous meetings and downloadable PDF minutes
DevOps	Separate frontend and backend Docker images, Docker Compose and GitHub Actions CI
Interface	Responsive React dashboard, authentication pages, meeting workspace and AI panels

Technology stack

- Frontend: React, Vite, React Router, Material UI, Axios, jsPDF
- Backend: Node.js, Express, Socket.IO, Zod, bcrypt, jsonwebtoken
- Real-time communication: WebRTC, Socket.IO, MediaDevices, MediaRecorder and Web Audio APIs
- Database: MongoDB Atlas and Mongoose
- Generative AI: Google Gemini via the @google/genai SDK and Interactions API
- DevOps: Docker, Docker Compose, Nginx, GitHub Actions
- Testing: Node.js built-in test runner

Architecture

flowchart LR
    Browser["React + Vite client"]
    API["Node.js / Express API"]
    Signal["Socket.IO signaling"]
    Peers["Other meeting participants"]
    DB[("MongoDB Atlas")]
    Gemini["Google Gemini API"]
    PDF["PDF meeting minutes"]

    Browser <-->|"REST / authentication"| API
    Browser <-->|"Signaling + chat"| Signal
    Browser <-->|"WebRTC media"| Peers
    Signal <--> Peers
    Signal --> DB
    API <--> DB
    Browser -->|"Consented audio / screen frame"| API
    API <-->|"Meeting context + multimodal input"| Gemini
    Browser -->|"Stored summary"| PDF

Media is exchanged between participants using WebRTC. The backend manages authentication, meeting records, signaling, AI requests and persistence. Gemini credentials remain on the backend.

AI workflow

1. Participants explicitly opt in to microphone transcription. The client records approximately 30-second clips and converts them into 16 kHz mono PCM WAV before sending them to the backend.
2. Gemini transcribes the audio, and the resulting text is stored as part of the meeting record.
3. During an active screen share, the user may request analysis of a single frame. The client checks the display stream, obtains permission and compresses the frame to JPEG.
4. If the user separately agrees to save the visual analysis, the textual response is stored as a screen insight. Raw screenshots are not stored in the application database.
5. The AI assistant and host summary generator use meeting transcripts, chat and saved screen insights as context.
6. The frontend renders the generated minutes into a downloadable PDF.

Project structure

MeetAI/
├── Backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── utils/
│   │   ├── validators/
│   │   └── app.js
│   ├── tests/
│   ├── .env.example
│   ├── .dockerignore
│   ├── Dockerfile
│   └── package.json
├── Frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── styles/
│   │   └── utils/
│   ├── .env.example
│   ├── .dockerignore
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── .github/
│   └── workflows/
│       └── ci.yml
├── docker-compose.yml
└── README.md

Getting started

Prerequisites

- Node.js 22 and npm
- A MongoDB Atlas database and database user
- A Gemini API key with an available multimodal model and sufficient quota
- A browser supporting WebRTC, microphone access and screen sharing
- Docker Desktop and Docker Compose (optional for the containerized setup)

1. Clone the repository

git clone https://github.com/Bhumi-singh/MeetAI.git
cd MeetAI

2. Configure environment variables

On Windows PowerShell, copy the example files if you do not already have local environment files:

if (!(Test-Path Backend/.env)) {
    Copy-Item Backend/.env.example Backend/.env
}
if (!(Test-Path Frontend/.env)) {
    Copy-Item Frontend/.env.example Frontend/.env
}

Use the repository's environment examples as the source of truth for additional settings. Configure the backend with your own values, including:

Variable	Purpose
PORT	Backend HTTP port (local default: 8000)
MONGO_URL	MongoDB connection URI
MONGO_DB_NAME	Dedicated MeetAI database name
JWT_ACCESS_SECRET	Separate strong random secret for access tokens
JWT_REFRESH_SECRET	Separate strong random secret for refresh tokens
GEMINI_API_KEY	Backend-only Gemini API key
GEMINI_MODEL	An enabled, compatible Gemini multimodal model
NODE_ENV	Runtime environment

Configure the frontend:

VITE_API_URL=http://localhost:8000

Do not commit real environment files, place Gemini credentials in frontend variables or reuse test secrets in production. Confirm that the configured CORS origin matches the frontend URL, and permit database connectivity from the intended deployment environment.

3. Run locally

From the repository root, open two terminals.

Backend:

cd Backend
npm ci
npm run dev

Frontend:

cd Frontend
npm ci
npm run dev

- Frontend: http://localhost:3000
- Backend: http://localhost:8000
- Backend connectivity check: http://localhost:8000/home

4. Run with Docker

Stop local development servers if ports 3000 or 8000 are occupied. Ensure Docker Desktop is running and environment files are configured.

docker compose up --build -d
docker compose ps
docker compose logs backend --tail=30

Open http://localhost:3000.

Stop only MeetAI's Compose services:

docker compose down

The frontend uses a multi-stage Node/Nginx image, while the backend runs in a separate Node.js container and connects to MongoDB Atlas. The Compose configuration is intended for local development.

Testing and CI

Run the existing JWT unit tests:

npm --prefix Backend test

The unit suite covers token generation, verification, expiry, tampering, token substitution, unique refresh tokens and token hashing.

Build the frontend:

npm --prefix Frontend run build

The GitHub Actions workflow runs backend unit tests with temporary test secrets, builds the frontend and validates both Docker image builds. It does not need the production Gemini API key or MongoDB credentials for the existing JWT unit tests.

Review the current workflow results in the Actions tab.

Security and privacy

- Passwords are hashed rather than stored in plaintext.
- Separate access and refresh tokens, expiring sessions and refresh-token rotation support authentication.
- Meeting endpoints check authenticated membership; summary generation is host-restricted.
- Helmet security headers, configured CORS, input validation and rate limiting help protect the API.
- Transcription and visual analysis require explicit consent; visual analysis is saved only when separately authorized.
- Shared-screen analysis is on demand, not continuous surveillance. The server cannot independently prove the source of an uploaded frame.
- Sensitive configuration is excluded from tracked files and Docker build contexts.

Project status and limitations

- The frontend production build has succeeded, and the Docker backend has connected to MongoDB Atlas.
- Gemini transcription, meeting Q&A, multimodal screen analysis and PDF export have been implemented. The updated combined screen-aware PDF requires a final end-to-end test when the Gemini API quota resets.
- Gemini quota and model availability affect AI requests. The application does not guarantee uninterrupted transcription: recording is chunked and pauses during processing. Transcription is currently disabled while screen sharing is active.
- Meeting summaries are AI-generated and are not guaranteed to capture every detail. Transcript and chat context is bounded, and saved screen insights are capped per meeting.
- The current peer-to-peer WebRTC configuration uses STUN; production-quality connectivity across restrictive networks needs TURN support and additional multi-participant testing.
- Cloud deployment, full integration testing and production security hardening are planned. This is a development-stage portfolio project, not a production-certified conferencing service.

Roadmap

- [ ] Verify GitHub Actions on the new repository
- [ ] Complete the screen-aware PDF end-to-end test
- [ ] Deploy with HTTPS and production authentication configuration
- [ ] Add TURN support and improve multi-participant WebRTC reliability
- [ ] Expand automated integration and authorization tests
- [ ] Optimize frontend bundle sizes and handle AI quota limits gracefully

Author

Bhumi Singh — GitHub

Built as a full-stack engineering portfolio project exploring secure authentication, real-time communication, multimodal generative AI and containerized application development.
