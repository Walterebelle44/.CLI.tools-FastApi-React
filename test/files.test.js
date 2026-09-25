import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { renderTemplate, writeRendered, copyTemplateDir, pathExists } from '../src/utils/files.js';

test('renderTemplate replaces simple tokens', async () => {
  const content = await renderTemplate('env/env.frontend.example', {});
  assert.match(content, /VITE_API_BASE/);
});

test('renderTemplate substitutes custom tokens', async () => {
  const content = await renderTemplate('env/env.backend.example', {
    APP_NAME: 'TestApp',
    DATABASE_URL: 'sqlite:///./app.db',
  });
  assert.match(content, /APP_NAME=TestApp/);
  assert.match(content, /DATABASE_URL=sqlite:\/\/\/\.\/app\.db/);
});

test('writeRendered creates the destination file', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'cfr-test-'));
  const dest = path.join(tmpDir, 'nested', '.env.example');

  await writeRendered('env/env.frontend.example', dest, {});

  assert.equal(await pathExists(dest), true);
  const content = await fs.readFile(dest, 'utf-8');
  assert.match(content, /VITE_API_BASE/);

  await fs.rm(tmpDir, { recursive: true, force: true });
});

test('copyTemplateDir recursively copies and renders the backend app tree', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'cfr-test-'));

  await copyTemplateDir('backend/app', path.join(tmpDir, 'app'), {
    APP_NAME: 'TestApp',
    DATABASE_URL: 'sqlite:///./app.db',
    AUTH_DEPS: '',
    DB_DEPS: '',
    AUTH_IMPORT: '',
    AUTH_ROUTER: '',
    AUTH_MODEL: '',
    AUTH_SCHEMA: '',
  });

  assert.equal(await pathExists(path.join(tmpDir, 'app', 'main.py')), true);
  assert.equal(await pathExists(path.join(tmpDir, 'app', 'routers', 'items.py')), true);

  const mainContent = await fs.readFile(path.join(tmpDir, 'app', 'main.py'), 'utf-8');
  assert.doesNotMatch(mainContent, /{{/); // no leftover unrendered tokens

  await fs.rm(tmpDir, { recursive: true, force: true });
});
