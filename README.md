[README.md](https://github.com/user-attachments/files/37020633/README.md)
# fast-api# FastAPI Project

This project is organized into separate `backend/` and `frontend/` folders.

## Structure

- `backend/` — FastAPI API (`main.py` in-memory CRUD + products, `main1.py` PostgreSQL version, `mockData.py`, `requirements.txt`, `.env.example`, `.venv/`)
- `frontend/` — Vanilla HTML/CSS/JS dashboard (`index.html`, `styles.css`, `app.js`)

## Run Backend

```bash
cd backend
.venv/bin/uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

API docs: http://127.0.0.1:8000/docs

## Run Frontend

```bash
cd frontend
python3 -m http.server 3000 --bind 127.0.0.1
```

App UI: http://127.0.0.1:3000
