"""
Entrypoint to run Roti Bombal full-stack web server.
"""
import os
import uvicorn

if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8000"))
    host = os.environ.get("HOST", "127.0.0.1")
    uvicorn.run("backend.server:app", host=host, port=port, reload=False)
