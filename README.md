# Paracetamol

Multilingual Personalized Medication Safety and Adherence Assistant.

## Run the backend (FastAPI safety engine)

From the repository root:

```powershell
backend\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --reload --port 8000
```

Run backend tests:

```powershell
backend\.venv\Scripts\python.exe -m pytest -v -c backend\pytest.ini backend\tests
```

## Run the frontend (React + Vite)

```powershell
npm.cmd --prefix frontend run dev
```
