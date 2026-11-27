# Run:  uvicorn main:app --reload
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from db import engine, base
from model import fruit   # import করলে SQLAlchemy টেবিলটি চিনতে পারে
from routers import fruit_controller

base.metadata.create_all(bind=engine)

app = FastAPI(title="Fruit Inventory Management")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# API routes: /fruits ...
app.include_router(fruit_controller.router)

FRONTEND_FOLDER = Path(__file__).parent / "frontend"
app.mount("/", StaticFiles(directory=FRONTEND_FOLDER, html=True), name="frontend")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)