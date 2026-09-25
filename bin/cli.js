#!/usr/bin/env node
import { Command } from 'commander';
import { createProject } from '../src/commands/create.js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(readFileSync(path.join(__dirname, '../package.json'), 'utf-8'));

const program = new Command();

program
  .name('create-fastapi-react')
  .description('Scaffold a FastAPI backend + React/TypeScript frontend project in one command')
  .version(pkg.version);

program
  .argument('[project-name]', 'Name of the project / directory to create')
  .option('--db <type>', 'Database: sqlite, postgres', null)
  .option('--auth', 'Include JWT authentication scaffolding (register/login/me)', false)
  .option('--docker', 'Generate a docker-compose.yml setup', false)
  .option('--with-tests', 'Add Pytest (backend) and Vitest (frontend) test setups', false)
  .option('--skip-install', 'Skip pip/npm install (just generate files)', false)
  .option('-y, --yes', 'Skip interactive prompts and use flags/defaults', false)
  .action(async (projectName, options) => {
    await createProject(projectName, options);
  });

program.parseAsync(process.argv);
