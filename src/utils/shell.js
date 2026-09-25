import { execa } from 'execa';

/**
 * Run a shell command, streaming output to the parent process.
 * Throws if the command exits with a non-zero code.
 */
export async function run(command, args, options = {}) {
  return execa(command, args, {
    stdio: 'inherit',
    ...options,
  });
}

/**
 * Check whether a binary is available on the PATH.
 */
export async function commandExists(command) {
  try {
    await execa(command, ['--version']);
    return true;
  } catch {
    return false;
  }
}

/**
 * Return the first available command from a list of candidates (e.g. python3 vs python).
 */
export async function firstAvailableCommand(candidates) {
  for (const candidate of candidates) {
    if (await commandExists(candidate)) return candidate;
  }
  return null;
}
