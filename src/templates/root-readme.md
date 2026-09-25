# {{PROJECT_NAME}}

Projet généré avec [create-fastapi-react](https://github.com/YOUR_USERNAME/create-fastapi-react) — FastAPI backend + React/TypeScript frontend.

## Stack

- **backend/** — API FastAPI (base de données : {{DB}})
- **frontend/** — Application React + TypeScript (Vite)

{{AUTH_LINE}}
{{DOCKER_LINE}}
{{TESTS_LINE}}

## Démarrage

### Avec Docker

```bash
docker compose up -d
```

- Backend : http://localhost:8000 (doc interactive sur `/docs`)
- Frontend : http://localhost:5173

### Sans Docker

**Backend :**

```bash
cd backend
python -m venv venv
source venv/bin/activate   # Windows (Git Bash) : source venv/Scripts/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

**Frontend :**

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

## Structure

```
{{PROJECT_NAME}}/
├── backend/
│   └── app/
│       ├── main.py         # point d'entrée, CORS
│       ├── models.py       # modèles SQLAlchemy
│       ├── schemas.py      # schémas Pydantic
│       ├── config.py       # configuration (variables d'env)
│       ├── database.py     # connexion base de données
│       └── routers/
│           └── items.py    # exemple de ressource CRUD
├── frontend/
│   └── src/
│       ├── App.tsx          # exemple connecté à l'API
│       └── api.ts           # client API typé
└── docker-compose.yml
```
