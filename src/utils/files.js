import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const TEMPLATES_DIR = path.join(__dirname, '../templates');

/**
 * Read a template file and replace {{tokens}} with values from `data`.
 */
export async function renderTemplate(templateRelPath, data = {}) {
  const filePath = path.join(TEMPLATES_DIR, templateRelPath);
  let content = await fs.readFile(filePath, 'utf-8');
  for (const [key, value] of Object.entries(data)) {
    content = content.replaceAll(`{{${key}}}`, value);
  }
  return content;
}

/**
 * Render a template and write it to destPath, creating parent dirs as needed.
 */
export async function writeRendered(templateRelPath, destPath, data = {}) {
  const content = await renderTemplate(templateRelPath, data);
  await fs.mkdir(path.dirname(destPath), { recursive: true });
  await fs.writeFile(destPath, content, 'utf-8');
}

/**
 * Recursively copy every file under a template directory to a destination
 * directory, rendering {{tokens}} in each file along the way.
 */
export async function copyTemplateDir(templateRelDir, destDir, data = {}) {
  const srcDir = path.join(TEMPLATES_DIR, templateRelDir);
  const entries = await fs.readdir(srcDir, { withFileTypes: true });

  await fs.mkdir(destDir, { recursive: true });

  for (const entry of entries) {
    const srcPath = path.join(srcDir, entry.name);
    const relFromTemplates = path.join(templateRelDir, entry.name);
    const destPath = path.join(destDir, entry.name);

    if (entry.isDirectory()) {
      await copyTemplateDir(relFromTemplates, destPath, data);
    } else {
      await writeRendered(relFromTemplates, destPath, data);
    }
  }
}

export async function pathExists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

export async function ensureDir(p) {
  await fs.mkdir(p, { recursive: true });
}
