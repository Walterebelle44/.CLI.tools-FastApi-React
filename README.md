# create-fastapi-react

> Scaffold un projet **FastAPI (Python) + React/TypeScript** complet, connecté et prêt à coder — en une seule commande.

[![npm version](https://img.shields.io/npm/v/create-fastapi-react.svg)](https://www.npmjs.com/package/create-fastapi-react)
[![license](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![node](https://img.shields.io/badge/node-%3E%3D18-brightgreen.svg)](https://nodejs.org)

## Pourquoi ?

Le pendant de [`create-laravel-nuxt`](https://github.com/YOUR_USERNAME/create-laravel-nuxt) pour un stack **Python + React** : backend FastAPI (SQLAlchemy, Pydantic), frontend React + TypeScript (Vite), déjà connectés — CORS configuré, client API typé prêt à l'emploi, authentification JWT en option.

```bash
npx create-fastapi-react mon-projet
```

## Fonctionnalités

- 🚀 Génère un backend **FastAPI** structuré (routers, modèles SQLAlchemy, schémas Pydantic, config via `.env`) et un frontend **React + TypeScript** (via `npm create vite`), déjà reliés (CORS + client API)
- 🔐 Authentification **JWT** en option (`/api/auth/register`, `/login`, `/me`, hash bcrypt via `passlib`)
- 🐳 Génération d'un **docker-compose.yml** (backend, frontend, base de données)
- 🧪 Setup de tests en option : **Pytest** côté backend, **Vitest** côté frontend
- 🗄️ Choix de la base de données : SQLite ou PostgreSQL
- 📦 Un exemple de ressource CRUD complet (`items`) pour démarrer directement avec un pattern qui marche
- 💬 Prompts interactifs ou mode non-interactif avec flags

## Installation

```bash
npx create-fastapi-react mon-projet
```

Ou globalement :

```bash
npm install -g create-fastapi-react
create-fastapi-react mon-projet
```

## Utilisation

### Mode interactif

```bash
npx create-fastapi-react
```

### Mode direct avec flags

```bash
npx create-fastapi-react mon-projet \
  --db postgres \
  --auth \
  --docker \
  --with-tests \
  --yes
```

### Options disponibles

| Flag              | Description                                                          |
| ----------------- | ---------------------------------------------------------------------- |
| `--db <type>`     | Base de données : `sqlite` (défaut), `postgres`                        |
| `--auth`          | Ajoute l'authentification JWT (register/login/me)                      |
| `--docker`        | Génère un `docker-compose.yml` + Dockerfiles                           |
| `--with-tests`    | Ajoute Pytest (backend) et Vitest (frontend)                           |
| `--skip-install`  | Génère uniquement les fichiers, sans créer de venv ni lancer npm/pip   |
| `-y, --yes`       | Passe le mode interactif, utilise les flags/valeurs par défaut         |

## Ce que ça génère

```
mon-projet/
├── backend/
│   └── app/
│       ├── main.py          # FastAPI app, CORS
│       ├── config.py        # Settings (pydantic-settings, lit .env)
│       ├── database.py      # SQLAlchemy engine + session
│       ├── models.py        # Modèle Item (+ User si --auth)
│       ├── schemas.py       # Schémas Pydantic
│       ├── security.py      # JWT + hash bcrypt (si --auth)
│       └── routers/
│           ├── items.py     # Exemple CRUD complet
│           └── auth.py      # register/login/me (si --auth)
├── frontend/
│   └── src/
│       ├── App.tsx           # UI connectée à l'API (liste + ajout d'items)
│       └── api.ts            # Client fetch typé
├── docker-compose.yml        # si --docker
└── README.md                  # instructions générées
```

## Prérequis

- Node.js ≥ 18 et npm (pour scaffolder le frontend)
- Python ≥ 3.10 (sauf si `--skip-install`)
- Docker (optionnel, si `--docker`)

## Développement local du CLI

```bash
git clone https://github.com/YOUR_USERNAME/create-fastapi-react.git
cd create-fastapi-react
npm install
npm link
create-fastapi-react test-projet --skip-install --yes
```

### Tests

```bash
npm test
```

## Roadmap

- [ ] Support Yarn / pnpm
- [ ] Génération de GitHub Actions CI (lint + tests backend/frontend)
- [ ] Template WebSocket pour du temps réel
- [ ] Migrations Alembic pré-configurées

## Contribuer

Les PRs sont bienvenues ! Ouvre une issue avant tout changement conséquent.

## Licence

[MIT](./LICENSE)
