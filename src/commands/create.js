import path from 'node:path';
import fs from 'node:fs/promises';
import * as p from '@clack/prompts';
import pc from 'picocolors';
import { run, commandExists, firstAvailableCommand } from '../utils/shell.js';
import { writeRendered, copyTemplateDir, renderTemplate, ensureDir, pathExists } from '../utils/files.js';

export async function createProject(projectNameArg, options) {
  console.log();
  p.intro(pc.bgGreen(pc.black(' create-fastapi-react ')));

  const answers = await gatherAnswers(projectNameArg, options);
  if (p.isCancel(answers)) {
    p.cancel('Opération annulée.');
    process.exit(0);
  }

  const root = path.resolve(process.cwd(), answers.projectName);

  if (await pathExists(root)) {
    const files = await fs.readdir(root);
    if (files.length > 0) {
      p.cancel(`Le dossier "${answers.projectName}" existe déjà et n'est pas vide.`);
      process.exit(1);
    }
  }
  await ensureDir(root);

  const tools = await checkPrerequisites(answers);

  await scaffoldBackend(root, answers, tools);
  await scaffoldFrontend(root, answers, tools);

  if (answers.docker) {
    await writeDockerFiles(root, answers);
  }

  await writeRootReadme(root, answers);

  p.outro(pc.green(`✔ Projet "${answers.projectName}" créé avec succès !`));
  printNextSteps(answers);
}

async function gatherAnswers(projectNameArg, options) {
  if (options.yes) {
    return {
      projectName: projectNameArg || 'mon-projet',
      db: options.db || 'sqlite',
      auth: !!options.auth,
      docker: !!options.docker,
      withTests: !!options.withTests,
      skipInstall: !!options.skipInstall,
    };
  }

  let projectName = projectNameArg;
  if (!projectName) {
    projectName = await p.text({
      message: 'Nom du projet / dossier à créer :',
      placeholder: 'mon-projet',
      validate: (value) => {
        if (!value) return 'Le nom du projet est requis.';
        if (!/^[a-z0-9-_]+$/i.test(value)) return 'Utilise uniquement lettres, chiffres, - et _.';
      },
    });
    if (p.isCancel(projectName)) return projectName;
  }

  const db = options.db || await p.select({
    message: 'Quelle base de données ?',
    options: [
      { value: 'sqlite', label: 'SQLite (recommandé pour démarrer vite)' },
      { value: 'postgres', label: 'PostgreSQL' },
    ],
  });
  if (p.isCancel(db)) return db;

  const auth = options.auth || await p.confirm({
    message: 'Inclure l\'authentification (JWT : register/login/me) ?',
    initialValue: true,
  });
  if (p.isCancel(auth)) return auth;

  const docker = options.docker || await p.confirm({
    message: 'Générer un docker-compose.yml ?',
    initialValue: false,
  });
  if (p.isCancel(docker)) return docker;

  const withTests = options.withTests || await p.confirm({
    message: 'Configurer les tests (Pytest + Vitest) ?',
    initialValue: true,
  });
  if (p.isCancel(withTests)) return withTests;

  return {
    projectName,
    db,
    auth,
    docker,
    withTests,
    skipInstall: !!options.skipInstall,
  };
}

async function checkPrerequisites(answers) {
  const s = p.spinner();
  s.start('Vérification des prérequis');

  const tools = { python: null, npm: null, node: null };
  const missing = [];

  if (!answers.skipInstall) {
    tools.python = await firstAvailableCommand(['python3', 'python']);
    if (!tools.python) missing.push('python');
    if (!(await commandExists('npm'))) missing.push('npm'); else tools.npm = 'npm';
    if (!(await commandExists('node'))) missing.push('node'); else tools.node = 'node';
  }

  if (missing.length > 0) {
    s.stop(pc.yellow(`Outils manquants : ${missing.join(', ')}`));
    p.note(
      `Certains outils requis ne sont pas installés : ${missing.join(', ')}.\n` +
      `Tu peux relancer avec --skip-install pour générer uniquement les fichiers,\n` +
      `puis installer les dépendances toi-même dans backend/ et frontend/.`,
      'Attention'
    );
  } else {
    s.stop('Prérequis OK');
  }

  return tools;
}

function buildTokens(answers) {
  const databaseUrl = answers.db === 'postgres'
    ? `postgresql://postgres:secret@localhost:5432/${answers.projectName.replace(/-/g, '_')}`
    : 'sqlite:///./app.db';

  const authDeps = answers.auth
    ? 'python-jose[cryptography]==3.3.0\nbcrypt==4.2.0\npython-multipart==0.0.12\n'
    : '';
  const dbDeps = answers.db === 'postgres' ? 'psycopg2-binary==2.9.9\n' : '';

  return {
    APP_NAME: answers.projectName,
    DATABASE_URL: databaseUrl,
    AUTH_DEPS: authDeps,
    DB_DEPS: dbDeps,
    AUTH_IMPORT: answers.auth ? ', auth' : '',
    AUTH_ROUTER: answers.auth ? '\napp.include_router(auth.router)' : '',
    AUTH_MODEL: '',
    AUTH_SCHEMA: '',
  };
}

async function scaffoldBackend(root, answers, tools) {
  const backendDir = path.join(root, 'backend');
  const s = p.spinner();
  s.start('Génération de la structure backend (FastAPI)');

  const tokens = buildTokens(answers);

  // Copy the whole backend template tree (main.py, database.py, config.py, routers/items.py, ...)
  await copyTemplateDir('backend/app', path.join(backendDir, 'app'), tokens);
  await writeRendered('backend/requirements.txt', path.join(backendDir, 'requirements.txt'), tokens);

  if (answers.auth) {
    // Append the User model / auth schemas, and add the auth-specific files
    const userModelFragment = await renderTemplate('fragments/user_model.py', tokens);
    await fs.appendFile(path.join(backendDir, 'app', 'models.py'), userModelFragment.replace('{{AUTH_MODEL}}', ''));

    const authSchemaFragment = await renderTemplate('fragments/auth_schema.py', tokens);
    await fs.appendFile(path.join(backendDir, 'app', 'schemas.py'), authSchemaFragment);

    await writeRendered('fragments/security.py', path.join(backendDir, 'app', 'security.py'), tokens);
    await writeRendered('fragments/auth_router.py', path.join(backendDir, 'app', 'routers', 'auth.py'), tokens);
  }

  // Resolve the {{AUTH_MODEL}} / {{AUTH_SCHEMA}} placeholders left in models.py / schemas.py when auth is off
  for (const file of ['models.py', 'schemas.py']) {
    const filePath = path.join(backendDir, 'app', file);
    let content = await fs.readFile(filePath, 'utf-8');
    content = content.replace('{{AUTH_MODEL}}', '').replace('{{AUTH_SCHEMA}}', '');
    await fs.writeFile(filePath, content, 'utf-8');
  }

  if (answers.withTests) {
    await writeRendered('env/env.backend.example', path.join(backendDir, '.env.example'), tokens); // ensure dir exists first
    await ensureDir(path.join(backendDir, 'tests'));
    await fs.writeFile(
      path.join(backendDir, 'tests', 'test_items.py'),
      PYTEST_ITEMS_TEST,
      'utf-8'
    );
    await fs.writeFile(path.join(backendDir, 'tests', '__init__.py'), '', 'utf-8');
    const reqPath = path.join(backendDir, 'requirements.txt');
    await fs.appendFile(reqPath, '\npytest==8.3.3\nhttpx==0.27.2\n');
  } else {
    await writeRendered('env/env.backend.example', path.join(backendDir, '.env.example'), tokens);
  }

  if (answers.skipInstall) {
    s.stop('Structure backend générée (installation ignorée)');
    return;
  }

  s.stop('Structure backend générée');

  const python = tools?.python;
  if (!python) {
    p.note('Python introuvable — installe les dépendances manuellement dans backend/.', 'Attention');
    return;
  }

  const s2 = p.spinner();
  s2.start('Création du virtualenv et installation des dépendances (pip)');
  await run(python, ['-m', 'venv', 'venv'], { cwd: backendDir, stdio: 'ignore' });

  const pipBin = process.platform === 'win32'
    ? path.join(backendDir, 'venv', 'Scripts', 'pip.exe')
    : path.join(backendDir, 'venv', 'bin', 'pip');

  await run(pipBin, ['install', '-q', '-r', 'requirements.txt'], { cwd: backendDir, stdio: 'ignore' });
  s2.stop('Dépendances backend installées (venv/)');
}

const PYTEST_ITEMS_TEST = `from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_check():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_create_and_list_item():
    create_res = client.post("/api/items", json={"name": "Test item"})
    assert create_res.status_code == 201
    item_id = create_res.json()["id"]

    list_res = client.get("/api/items")
    assert list_res.status_code == 200
    assert any(item["id"] == item_id for item in list_res.json())
`;

async function scaffoldFrontend(root, answers, tools) {
  const frontendDir = path.join(root, 'frontend');
  const s = p.spinner();

  if (answers.skipInstall) {
    s.start('Génération de la structure frontend (sans installation)');
    await ensureDir(path.join(frontendDir, 'src'));
    await writeRendered('env/env.frontend.example', path.join(frontendDir, '.env.example'), {});
    await writeRendered('frontend-extra/api.ts', path.join(frontendDir, 'src', 'api.ts'), {});
    await writeRendered('frontend-extra/App.tsx', path.join(frontendDir, 'src', 'App.tsx'), {
      APP_NAME: answers.projectName,
    });
    await writeRendered('frontend-extra/App.css', path.join(frontendDir, 'src', 'App.css'), {});
    s.stop('Structure frontend générée (installation ignorée)');
    return;
  }

  s.start('Installation de React + TypeScript (npm create vite)');
  await run(
    'npm',
    ['create', 'vite@latest', 'frontend', '--', '--template', 'react-ts'],
    { cwd: root, stdio: 'ignore' }
  );
  s.stop('Vite (React + TypeScript) installé');

  s.start('Installation des dépendances frontend');
  await run('npm', ['install'], { cwd: frontendDir, stdio: 'ignore' });
  if (answers.withTests) {
    await run('npm', ['install', '-D', 'vitest', '@testing-library/react', '@testing-library/jest-dom', 'jsdom'], {
      cwd: frontendDir,
      stdio: 'ignore',
    });
  }
  s.stop('Dépendances frontend installées');

  s.start('Écriture des fichiers de configuration frontend');
  await writeRendered('env/env.frontend.example', path.join(frontendDir, '.env.example'), {});
  await writeRendered('frontend-extra/api.ts', path.join(frontendDir, 'src', 'api.ts'), {});
  await writeRendered('frontend-extra/App.tsx', path.join(frontendDir, 'src', 'App.tsx'), {
    APP_NAME: answers.projectName,
  });
  await writeRendered('frontend-extra/App.css', path.join(frontendDir, 'src', 'App.css'), {});
  s.stop('Configuration frontend écrite');
}

async function writeDockerFiles(root, answers) {
  const s = p.spinner();
  s.start('Génération des fichiers Docker');

  const isPostgres = answers.db === 'postgres';
  const dbTokens = {
    DB_DEPENDS_ON: isPostgres ? '    depends_on:\n      - db\n' : '',
    DB_SERVICE: isPostgres
      ? `
  db:
    image: postgres:16
    container_name: ${answers.projectName}-db
    restart: unless-stopped
    environment:
      POSTGRES_DB: ${answers.projectName.replace(/-/g, '_')}
      POSTGRES_PASSWORD: secret
    ports:
      - "5432:5432"
    volumes:
      - db-data:/var/lib/postgresql/data

volumes:
  db-data:
`
      : '',
    PROJECT_NAME: answers.projectName,
  };

  await writeRendered('docker/docker-compose.yml', path.join(root, 'docker-compose.yml'), dbTokens);
  await writeRendered('docker/backend.Dockerfile', path.join(root, 'backend', 'Dockerfile'), {});
  await writeRendered('docker/frontend.Dockerfile', path.join(root, 'frontend', 'Dockerfile'), {});

  s.stop('Fichiers Docker générés');
}

async function writeRootReadme(root, answers) {
  await writeRendered('root-readme.md', path.join(root, 'README.md'), {
    PROJECT_NAME: answers.projectName,
    DB: answers.db,
    AUTH_LINE: answers.auth
      ? '- Authentification via **JWT** déjà configurée (`/api/auth/register`, `/login`, `/me`).'
      : '- Pas d\'authentification pré-configurée.',
    DOCKER_LINE: answers.docker
      ? '- `docker compose up -d` pour lancer backend, frontend et la base de données.'
      : '- Pas de setup Docker (lance backend et frontend manuellement, voir ci-dessous).',
    TESTS_LINE: answers.withTests
      ? '- Tests backend avec **Pytest**, tests frontend avec **Vitest**.'
      : '- Pas de setup de tests inclus.',
  });
}

function printNextSteps(answers) {
  const lines = [`cd ${answers.projectName}`];

  if (answers.docker) {
    lines.push('docker compose up -d');
  } else {
    lines.push('cd backend && python -m venv venv && source venv/bin/activate && pip install -r requirements.txt && cp .env.example .env && uvicorn app.main:app --reload --port 8000');
    lines.push('cd frontend && cp .env.example .env && npm install && npm run dev');
  }

  p.note(lines.join('\n'), 'Prochaines étapes');
}
