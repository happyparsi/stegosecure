# StegoSecure – Project Overview

This document provides a high‑level description of the StegoSecure repository, explaining the purpose of each major directory, module, and file. The project is a **lightweight, Docker‑free** implementation of the StegoSecure steganography platform as defined in the *StegoSecure_Master_Specification_v2.docx*.

---

## Repository Structure

```
image_steg/
│
├── backend/                     # Core FastAPI application
│   ├── app/                     # Application packages
│   │   ├── auth/                # Authentication (JWT, login/register)
│   │   │   └── router.py        # Auth endpoints
│   │   ├── projects/            # Project CRUD
│   │   │   └── router.py
│   │   ├── embedding/           # Image upload & dummy steganography
│   │   │   └── router.py
│   │   ├── db/                  # Database layer
│   │   │   ├── base.py          # SQLAlchemy engine, session, Base
│   │   │   └── models.py        # SQLAlchemy ORM models
│   │   ├── core/                # Shared configuration
│   │   │   └── config.py        # Pydantic‑settings based config
│   │   └── main.py              # FastAPI app creation & routing
│   ├── alembic/                 # Database migration files
│   │   ├── versions/            # Migration scripts
│   │   ├── env.py               # Alembic environment (loads .env)
│   │   ├── README               # Alembic usage notes
│   │   └── script.py.mako       # Migration template
│   ├── requirements.txt         # Python dependencies
│   ├── .venv/                   # Virtual environment (created by setup)
│   ├── Dockerfile               # (unused in lightweight mode)
│   └── docker/                  # (placeholder for Docker‑related files)
│
├── frontend/                    # Optional React SPA (not required for API)
│   └── public/                  # Static files served by FastAPI
│       └── index.html           # Simple landing page
│
├── local_store/                 # Folder for uploaded files (covers, payloads, stego images)
│
├── run_stegosecure.bat          # Double‑click to start the backend (Windows)
│
├ .env                           # Environment variables (JWT keys, DB URL, etc.)
├── stegosecure_dev.db           # SQLite database (created by Alembic)
├── PROJECT_OVERVIEW.md          # This file
└── StegoSecure_Master_Specification_v2.docx  # Original specification (binary)
```

---

## Backend Details

### `backend/app/main.py`
- Creates the FastAPI application.
- Adds CORS middleware (allowing all origins for development).
- Includes the API routers (`auth`, `projects`, `embedding`) under the `/api` prefix.
- Serves the frontend static files (`frontend/public`) at the root (`/`).
- Provides a health check endpoint (`/api/health`).

### `backend/app/core/config.py`
- Uses **pydantic‑settings** to load environment variables from `.env`.
- Defines settings for:
  * Environment (`ENVIRONMENT`, `DEBUG`)
  * Database (`DATABASE_URL` – SQLite by default)
  * JWT (`JWT_PRIVATE_KEY`, `JWT_PUBLIC_KEY`, expiration times)
  * Storage (`STORAGE_TYPE`, `LOCAL_STORAGE_PATH`, `MAX_UPLOAD_MB`)
  * Celery broker/result backend (`CELERY_BROKER_URL`, `CELERY_RESULT_BACKEND`, `CELERY_TASK_ALWAYS_EAGER`)

### `backend/app/db/base.py`
- Creates a SQLAlchemy engine using the SQLite URL from `settings`.
- Defines `SessionLocal` factory.
- Declares `Base = declarative_base()` for ORM models.
- Imports `app.db.models` to register all models with `Base.metadata`.
- Provides a dependency `get_db()` that yields a database session.

### `backend/app/db/models.py`
- Defines PostgreSQL‑compatible models mapped to SQLite tables:
  * **User** – id, email, hashed_password, display_name, role, etc.
  * **Project** – id, user_id (FK), name, description, status.
  * **EmbedRun** – represents an embedding/extraction run:
      - FK to `Project`
      - `run_number`, `status`, `edge_detector`, `embed_strength`, `kdf`, `kdf_iterations`
      - Cryptographic material (`salt_hex`, `iv_hex`)
      - Object‑storage keys (`payload_key`, `stego_key`)
      - Sizes, timestamps, error message.
  * **Metrics** – stores PSNR, SSIM, MSE, BER, entropy, etc. (FK to `EmbedRun`).
- Uses `Enum` classes for roles, statuses, detectors, and KDFs to keep the schema clear.

### Authentication (`backend/app/auth/router.py`)
- **Endpoints** (all prefixed with `/api/auth`):
  * `POST /register` – creates a new user (password hashing omitted for demo).
  * `POST /login` – validates credentials, returns a **JWT** (RS256) access token.
  * `GET /me` – returns the current user profile (protected).
- JWT handling:
  * Private and public keys are stored base64‑encoded in `.env`.
  * `load_private_key()` / `load_public_key()` decode and load them with the `cryptography` library.
  * Tokens are signed with RS256 and include `sub` (user id) and `exp`.

### Projects (`backend/app/projects/router.py`)
- **Endpoints** (prefixed with `/api/projects`):
  * `POST /` – create a new project (requires authentication).
  * `GET /` – list projects belonging to the authenticated user.
  * `GET /{project_id}` – retrieve a single project.
  * `PUT /{project_id}` – update project name/description.
  * `DELETE /{project_id}` – soft‑delete (sets status to `deleted`; actual deletion omitted for simplicity).

### Embedding (`backend/app/embedding/router.py`)
- **Endpoints** (prefixed with `/api/embed`):
  * `POST /` – multipart/form‑data upload:
      - `project_id` (path/query)
      - `cover_image` (file)
      - `payload_file` (file)
      - `password` (string)
      - `edge_detector` (enum: sobel, canny, log, hybrid)
      - `embed_strength` (float)
      - `kdf` (enum: pbkdf2, argon2id)
    - Validates that the project belongs to the user.
    - Saves the uploaded files to `LOCAL_STORAGE_PATH` with UUID‑prefixed filenames.
    - Creates an `EmbedRun` record (status set to `done` instantly for demo).
    - Returns JSON with `run_id` and a URL to the stego image (`/local_store/<filename>`).
  * `GET /local_store/{filename}` – serves files from the local storage folder (for testing only).

> **Note:** The actual steganography algorithm (AES‑256‑CBC encryption, adaptive LSB embedding, etc.) is **not implemented** in this lightweight version. The router demonstrates where the calls would go and how the data model would be populated.

### Database Migrations (`backend/alembic/`)
- Alembic is configured to use the SQLite database.
- `alembic/env.py` loads environment variables via `python‑dotenv` and overrides the SQLAlchemy URL.
- Running `python -m alembic upgrade head` creates/updates the tables based on `app.db.models`.
- Model changes can be captured with `python -m alembic revision --autogenerate -m "description"`.

### Dependencies (`backend/requirements.txt`)
Key packages (versions pinned for reproducibility):
- **FastAPI** `0.111.0`
- **Uvicorn** `0.30.1`
- **SQLAlchemy** `2.0.30` + **Alembic** `1.13.1`
- **PyCryptodome** `3.20.0` (AES)
- **argon2‑cffi** `23.1.0`, **passlib[argon2]** `1.7.4` (password hashing)
- **python‑jose[cryptography]** `3.3.0` (JWT)
- **python‑magic** `0.4.27` (MIME detection)
- **opencv‑python** `4.10.0.84` (image processing)
- **Pillow** `10.3.0` & **ReportLab** `4.2.0` (image & PDF generation)
- **numpy** `1.26.4`, **scikit‑image** `0.24.0`, **pandas** `2.2.2` (metrics)
- **Redis** `5.0.5` & **Celery** `5.4.0` (background tasks)
- **Pydantic** `2.7.1` + **pydantic‑settings** `2.2.1` (settings)
- **python‑dotenv** `1.0.1` (load `.env`)
- Test tools: **pytest**, **pytest‑asyncio**, **httpx**

### Environment (`.env`)
Example content (actual values generated during setup):
```dotenv
# === JWT (generated with OpenSSL) ===
JWT_PRIVATE_KEY=LS0tLS1CRUdJTiBSU0EgUFJJVkFURSBLRVktLS0tLQo...
JWT_PUBLIC_KEY=LS0tLS1CRUdJTiBQVUJMSUMgS0VZLS0tLS0NCk...

# === Environment ===
ENVIRONMENT=local
DEBUG=true

# === Database (SQLite) ===
DATABASE_URL=sqlite:///./stegosecure_dev.db

# === Broker for Celery (SQLite used when eager mode is on) ===
CELERY_BROKER_URL=db+sqlite:///./celerydb.sqlite
CELERY_RESULT_BACKEND=db+sqlite:///./celerydb.sqlite

# === File storage (local folder) ===
STORAGE_TYPE=local
LOCAL_STORAGE_PATH=./local_store
MAX_UPLOAD_MB=50

# === Celery task execution ===
CELERY_TASK_ALWAYS_EAGER=true   # set to false for real worker
```

### Startup Script (`run_stegosecure.bat`)
- Changes to the `backend/` directory.
- Activates the virtual environment (`.venv\Scripts\activate`).
- Launches the API with:
  ```bat
  uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
  ```
- Double‑clicking the file opens a console window, starts the server, and leaves it running until the window is closed or `Ctrl+C` is pressed.

### Frontend (`frontend/public/index.html`)
- A minimal static landing page that describes the project and links to the API documentation (`/docs` and `/redoc`).
- When the backend runs, the same FastAPI instance serves this file at `http://localhost:8000/`.

---

## How the Pieces Fit Together

1. **Configuration** – `.env` provides runtime settings; `app.core.config.Settings` loads them into a singleton `settings` object.
2. **Database** – `app.db.base` creates the engine and session; `app.db.models` defines the ORM tables. Alembic migrations keep the schema in sync.
3. **Authentication** – `app.auth.router` handles user registration, login (issuing RS256 JWT), and protected routes via a JWT dependency (`get_current_user`).
4. **Business Logic** – `app.projects.router` and `app.embedding.router` implement the core API endpoints. They receive a DB session (`Depends(get_db)`) and the current user (`Depends(get_current_user)`) to enforce ownership.
5. **File Storage** – Uploaded files are written to the local folder (`local_store/`). In a production deployment you would swap `STORAGE_TYPE` to `minio` or S3 and use signed URLs.
6. **Background Tasks** – The project is wired for Celery; setting `CELERY_TASK_ALWAYS_EAGER=false` and starting a worker (`celery -A app.core.celery_app worker`) would enable real asynchronous processing (embedding, extraction, benchmarking, report generation). In the current lightweight mode, tasks run synchronously for immediate feedback.
7. **Frontend** – Served directly by FastAPI (`StaticFiles`). For a richer UI you could replace the static files with a React build (`npm run build`) or develop against the API via `http://localhost:8000`.

---

## Getting Started (Recap)

1. **Ensure you have**:
   - Python ≥3.11
   - Node.js ≥18 (optional, for frontend)
   - Git (to clone the repo – you already have it)
   - OpenSSL (to generate JWT keys – done by the setup script)

2. **Run the backend**:
   - Double‑click `run_stegosecure.bat` **or**
   - In a terminal:
     ```bat
     cd backend
     .venv\Scripts\activate
     uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
     ```

3. **Open your browser**:
   - API Docs: <http://localhost:8000/docs>
   - Landing page: <http://localhost:8000/>
   - Health check: <http://localhost:8000/api/health>

4. **Experiment** with the API using `curl`, httpie, Postman, or the frontend.

---

## Future Enhancements (aligned with the specification)

- Implement the full steganography pipeline (AES‑256‑CBC, PBKDF2/Argon2, adaptive LSB, edge detection, etc.).
- Add extraction, benchmarking, and report generation routers.
- Replace the dummy file storage with MinIO/S3 integration.
- Add unit & integration tests (pytest).
- Enable real Celery workers (`CELERY_TASK_ALWAYS_EAGER=false`) and monitor with Flower.
- Deploy with Docker‑Compose or Kubernetes for production.
- Expand the frontend into a full React SPA (login dashboard, project list, embed/extract wizards, lab benchmarking, reports).

---

**That completes the overview of the StegoSecure lightweight, Docker‑free implementation.**  
Feel free to explore the code, run the API, and extend it toward the full feature set described in the official specification. Happy steganography building! 🚀