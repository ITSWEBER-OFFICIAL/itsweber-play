#!/usr/bin/env node
// =============================================================================
// prepare-release.mjs — ITSWEBER Play (Docker) Release Validator
// =============================================================================
// Aufruf:
//   node scripts/prepare-release.mjs --dry-run    Trockenlauf, nur prüfen
//   node scripts/prepare-release.mjs              Validieren
// =============================================================================

import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';

// -----------------------------------------------------------------------------
// PROJEKTSPEZIFISCH
// -----------------------------------------------------------------------------

const ALLOWED_PREFIXES = [
  'apps/',
  'packages/',
  'docker/',
  'docs/',
  'scripts/',
  'assets/',
  '.github/',
];

const ALLOWED_ROOT_FILES = [
  'README.md',
  'CHANGELOG.md',
  'LICENSE',
  'SECURITY.md',
  'CONTRIBUTING.md',
  'CLAUDE.md',
  'Makefile',
  'package.json',
  'pnpm-lock.yaml',
  'pnpm-workspace.yaml',
  'tsconfig.base.json',
  'turbo.json',
  '.gitignore',
  '.dockerignore',
  '.gitattributes',
  '.editorconfig',
  'docker-compose.yml',
  'docker-compose.dev.yml',
  'docker-compose.example.yml',
  'docker-compose.all-in-one.yml',
  '.env.example',
  '.env.production.example',
  '.env.all-in-one.example',
];

const NEVER_RELEASE = [
  'docs/internal/',
  'docs/audits/',
  'docs/release-prep/',
  '_archive/',
  'previews/',
  '.claude/',
  '.continue/',
  '.agents/',
  'skills/',
  '.volumes/',
  'data/',
  'backups/',
  'node_modules/',
  '.next/',
  '.turbo/',
  'dist/',
  'build/',
  'coverage/',
  'packages/db/generated/',
];

const NEVER_RELEASE_FILES = [
  '.env',
  '.env.prod',
  '.env.unraid.bak',
  'skills-lock.json',
];

const NEVER_RELEASE_GLOBS = [
  /\.env\..*\.bak$/,
  /\.env\.prod$/,
  /\.code-workspace$/,
  /^previews\/assets\//,
];

// -----------------------------------------------------------------------------
// HELFER
// -----------------------------------------------------------------------------

const DRY_RUN = process.argv.includes('--dry-run');
const ROOT = process.cwd();

function listGitFiles() {
  const out = execSync('git ls-files', { encoding: 'utf8' });
  return out.split('\n').filter(Boolean);
}

function isAllowed(file) {
  if (file.includes('/')) {
    return ALLOWED_PREFIXES.some((p) => file.startsWith(p));
  }
  return ALLOWED_ROOT_FILES.includes(file);
}

function isNeverRelease(file) {
  if (NEVER_RELEASE.some((p) => file.startsWith(p))) return true;
  if (NEVER_RELEASE_FILES.includes(file)) return true;
  if (NEVER_RELEASE_GLOBS.some((re) => re.test(file))) return true;
  return false;
}

function checkCLAUDEMd() {
  const claude = path.join(ROOT, 'CLAUDE.md');
  if (!existsSync(claude)) return { ok: false, msg: 'CLAUDE.md fehlt' };
  return { ok: true, msg: 'CLAUDE.md vorhanden' };
}

// -----------------------------------------------------------------------------
// HAUPTPRÜFUNG
// -----------------------------------------------------------------------------

function main() {
  const errors = [];
  const warnings = [];
  const files = listGitFiles();

  console.log(`prepare-release.mjs (ITSWEBER Play) — prüfe ${files.length} Dateien`);
  if (DRY_RUN) console.log('Modus: DRY-RUN');

  for (const f of files) {
    if (isNeverRelease(f)) {
      errors.push(`NEVER_RELEASE: ${f}`);
      continue;
    }
    if (!isAllowed(f)) {
      warnings.push(`Nicht in Allowlist: ${f}`);
    }
  }

  const check = checkCLAUDEMd();
  if (!check.ok) warnings.push(`CLAUDE.md-Check: ${check.msg}`);
  else console.log(`CLAUDE.md-Check: ${check.msg}`);

  if (errors.length) {
    console.error(`\n${errors.length} FEHLER:`);
    errors.forEach((e) => console.error(`  ✗ ${e}`));
  }
  if (warnings.length) {
    console.warn(`\n${warnings.length} WARNUNGEN:`);
    warnings.forEach((w) => console.warn(`  ! ${w}`));
  }
  if (!errors.length && !warnings.length) {
    console.log('\nAlle Prüfungen bestanden.');
  }

  if (errors.length) process.exit(1);
  if (DRY_RUN) {
    console.log('\nDry-Run abgeschlossen.');
    return;
  }
  console.log('\nRelease-Validierung abgeschlossen.');
}

main();
