from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.auth.router import router as auth_router
from app.projects.router import router as projects_router
from app.embedding.router import router as embedding_router

app = FastAPI(
    title="StegoSecure API",
    description="Secure Adaptive Image Steganography Platform",
    version="0.1.0",
)

# Include routers with /api prefix
app.include_router(auth_router, prefix="/api")
app.include_router(projects_router, prefix="/api")
app.include_router(embedding_router, prefix="/api")

@app.get("/api/health")
def health_check():
    return {"status": "healthy"}

# Mount Vite assets directory for css/js resources
app.mount("/assets", StaticFiles(directory="../frontend/dist/assets"), name="assets")

# Catch-all route to serve the React SPA
@app.get("/{full_path:path}", include_in_schema=False)
async def serve_frontend(full_path: str):
    if full_path.startswith("api/"):
        raise HTTPException(status_code=404, detail="Not Found")
    return FileResponse("../frontend/dist/index.html")
