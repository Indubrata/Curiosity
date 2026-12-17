# Curiosity

Curiosity is a study workspace that turns course material into grounded conversations and practice. Upload your sources, ask questions, and follow references back to the relevant pages.

## Features

- Organize PDF, Word, and PowerPoint material by subject.
- Ask questions with answers grounded in retrieved passages.
- Study with quizzes, flashcards, revision sheets, concept maps, and other modes.
- Track course-plan lectures and revisit flashcards.
- Create a private account with email verification and password recovery.

## Technology

The frontend uses React and Vite. The FastAPI backend extracts and chunks documents, uses Gemini embeddings and ChromaDB for retrieval, and generates answers with Groq.

## Local development

Use Python and Node.js, then install the backend dependencies and configure the environment.

```bash
cd backend
python -m pip install -r requirements.txt
cp .env.example .env
```

Set `GEMINI_API_KEY` and `GROQ_API_KEY` in `backend/.env`. To send verification codes, set `SMTP_APP_PASSWORD` to a Google app password for the configured sender. Never commit credentials.

```bash
uvicorn app.main:app --reload
```

In another terminal, install and start the frontend.

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite forwards `/api` requests to the local backend at port 8000.

## Deployment and data

`render.yaml` describes the backend service. Set its API keys, `SMTP_APP_PASSWORD`, `COOKIE_SECURE`, and `ALLOWED_ORIGINS` in the hosting environment. The InfinityFree configuration in `deploy/infinityfree` forwards same-origin `/api` requests to the backend. Build the frontend with `npm run build` and deploy its `dist` contents together with those proxy files.

Accounts, sessions, workspace data, uploads, and the Chroma index require persistent storage. Configure `SLCM_DATA_DIR` on a persistent volume and back up the stores together. An ephemeral host can lose this data on restart or redeployment. Existing accounts created with registration numbers require a separate migration to email-based login.

## Verification

```bash
cd frontend
npm run lint
npm run build
```

Backend tests are in `backend/tests` and can be run with Python's unittest discovery.
