# StegoSecure

**StegoSecure** is a secure, interactive, and high-fidelity adaptive steganography platform. It enables researchers to hide secret payload files inside cover images using edge detection algorithms (Sobel, Canny, LoG) and adaptive LSB embedding.

---

## Key Features

1. **Vite + React SPA Frontend**: 
   * A premium dark-slate glassmorphic dashboard styled with responsive Vanilla CSS grids and clean navigation controls.
   * Workspace managers, interactive drag-and-drop file uploaders, embedding parameter controls, real-time progress simulation loaders, and metric visualization cards.
   * Administrative panel to review researcher profiles, update roles (`admin`, `researcher`, `viewer`), or toggle account deactivations.
2. **FastAPI Backend**:
   * Highly optimized routing architecture serving API endpoints under the `/api` prefix and the compiled React static files under `/`.
   * Integrates an SQLite database and SQLAlchemy ORM models (`User`, `Project`, `EmbedRun`, and `Metrics`).
3. **Argon2 Cryptographic Security**:
   * Secure user passwords utilizing `Argon2` hashing context.
   * OAuth2 password validation using `RS256` JWT asymmetric signatures (private and public key blocks base64-encoded in settings).

---

## Project Structure

```
image_steg/
│
├── backend/                     # FastAPI backend application
│   ├── app/                     # Python source files
│   │   ├── auth/                # Register, login, and user management routes
│   │   ├── projects/            # Project workspace CRUD
│   │   ├── embedding/           # Image file uploads and local serving routes
│   │   ├── db/                  # SQL database schemas and session hooks
│   │   └── core/                # Configuration management and key generation
│   ├── requirements.txt         # Pinned python packages
│   └── stegosecure_dev.db       # Relational SQLite database
│
├── frontend/                    # React SPA
│   ├── src/                     # App.tsx state components and App.css layout
│   ├── dist/                    # Compiled distribution bundles
│   ├── package.json             # Node dependencies and build scripts
│   └── vite.config.ts           # Bundler build config
│
├── .vscode/                     # VS Code debuggers and build tasks
├── test_api_client.py           # Integration API validator
└── test_admin_endpoints.py      # Admin control operations validator
```

---

## Getting Started

### 1. Requirements
* **Python** $\ge$ 3.11
* **Node.js** $\ge$ 18

### 2. Launch the Backend Server
From the root directory:
```powershell
cd backend
.\.venv\Scripts\activate
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
The server will boot and run on **`http://127.0.0.1:8000/`**. Interactive OpenAPI Swagger specs are served at **`/docs`**.

### 3. Build the React Frontend
Navigate to the `frontend` folder:
```powershell
cd frontend
npm install
npm run build
```
Vite will compile the SPA into `frontend/dist/`, which is immediately picked up and served by the FastAPI application.

---

## VS Code Integration

We have included pre-configured workspace debuggers:
1. Open the repository root folder in VS Code.
2. Go to **Run and Debug** (`Ctrl + Shift + D`) and select **"StegoSecure: Launch Backend"**. Click play or press `F5` to start debugging.
3. Build the production build anytime by running task `StegoSecure: Build Frontend (Production)` using `Ctrl + Shift + B`.

---

## Validation Testing

To run the automated integration tests:
1. Ensure the server is active on port 8000.
2. Run the following validation scripts:
   ```powershell
   .\backend\.venv\Scripts\python.exe test_api_client.py
   .\backend\.venv\Scripts\python.exe test_admin_endpoints.py
   ```
   All integration runs, registration logins, and administrative role modifications should report successful status.
