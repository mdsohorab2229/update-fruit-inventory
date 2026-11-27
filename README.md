# Fruit Inventory Management

FastAPI + SQLAlchemy + MySQL backend with a Bootstrap frontend.

    routers/ -> service/ -> repository/ -> model/     (+ utils/schema.py, db.py, main.py)

## Run

    python -m venv .venv
    source .venv/bin/activate          # Windows: .venv\Scripts\activate
    pip install -r requirements.txt
    uvicorn main:app --reload

Open http://127.0.0.1:8000 (UI) and http://127.0.0.1:8000/docs (API docs).
Database: MySQL by default (see `db.py`); set `DATABASE_URL` to change it.

## API

| Method | URL              | Description                              |
|--------|------------------|------------------------------------------|
| GET    | /fruits          | all fruits (`?search=` name/SKU, `?category=`) |
| GET    | /fruits/summary  | total fruits, total value, low stock count |
| GET    | /fruits/{sku}    | one fruit                                |
| POST   | /fruits          | add a fruit                              |
| PATCH  | /fruits/{sku}    | update only the sent fields              |
| DELETE | /fruits/{sku}    | delete a fruit                           |

## Status rules

Out of Stock (qty <= 0) -> Low Stock (qty <= reorder level) -> In Stock