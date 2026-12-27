#!/usr/bin/env node
// Validates the Agent Skills under ./skills:
//  - each skills/<name>/ has a SKILL.md with YAML frontmatter
//  - frontmatter `name` equals the directory name
//  - frontmatter `description` is a non-empty, single-line string
//  - no unknown frontmatter keys
//  - every relative *.md link in SKILL.md / references resolves to an existing file
//
// Zero dependencies. Run via `npm run skills:check`.

import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, resolve, relative, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const skillsDir = join(root, 'skills');

const ALLOWED_KEYS = new Set(['name', 'description']);
const errors = [];

function fail(file, message) {
  errors.push(`${relative(root, file)}: ${message}`);
}

function parseFrontmatter(text, file) {
  if (!text.startsWith('---\n') && !text.startsWith('---\r\n')) {
    fail(file, 'missing YAML frontmatter (file must start with `---`)');
    return null;
  }
  const end = text.indexOf('\n---', 3);
  if (end === -1) {
    fail(file, 'unterminated YAML frontmatter (missing closing `---`)');
    return null;
  }
  const raw = text.slice(text.indexOf('\n') + 1, end);
  const data = {};
  let lastKey = null;

  for (const line of raw.split(/\r?\n/)) {
    if (!line.trim()) continue;
    // continuation of a block scalar / wrapped value
    if (/^\s/.test(line)) {
      if (lastKey === 'description' && data.description !== undefined) {
        data.description += ' ' + line.trim();
      }
      continue;
    }
    const match = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line);
    if (!match) {
      fail(file, `invalid frontmatter line: ${line}`);
      continue;
    }
    const [, key, value] = match;
    lastKey = key;
    if (!ALLOWED_KEYS.has(key)) {
      fail(file, `unknown frontmatter key \`${key}\` (allowed: name, description)`);
    }
    data[key] = value.trim();
  }

  const body = text.slice(end + 4);
  return { data, body };
}

function stripQuotes(value) {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1);
  }
  return value;
}

function checkLinks(file, body) {
  // Markdown links: [text](target) — ignore external URLs and anchors
  const re = /\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  let match;
  while ((match = re.exec(body)) !== null) {
    const target = match[1];
    if (/^(https?:|mailto:|#)/.test(target)) continue;
    const clean = target.split('#')[0];
    if (!clean || clean.startsWith('data:')) continue;
    const resolved = resolve(dirname(file), decodeURIComponent(clean));
    if (!existsSync(resolved)) {
      fail(file, `broken relative link: ${target}`);
    }
  }
}

function validateSkill(dir) {
  const name = basename(dir);
  const skillFile = join(dir, 'SKILL.md');
  if (!existsSync(skillFile)) {
    fail(dir, 'missing SKILL.md');
    return;
  }
  const text = readFileSync(skillFile, 'utf8');
  const parsed = parseFrontmatter(text, skillFile);
  if (!parsed) return;

  const { data, body } = parsed;

  if (!data.name) {
    fail(skillFile, 'frontmatter missing `name`');
  } else if (stripQuotes(data.name) !== name) {
    fail(skillFile, `frontmatter name "${data.name}" does not match directory name "${name}"`);
  }

  const description = data.description ? stripQuotes(data.description) : '';
  if (!description) {
    fail(skillFile, 'frontmatter missing non-empty `description`');
  } else if (description.length < 20) {
    fail(skillFile, '`description` is too short — it must explain when to use the skill');
  } else if (!/\bwhen\b|\buse\b/i.test(description)) {
    fail(skillFile, '`description` should state when the skill should be used (include "Use when...")');
  }

  if (!body.trim()) {
    fail(skillFile, 'SKILL.md body is empty');
  }

  checkLinks(skillFile, body);

  const refsDir = join(dir, 'references');
  if (existsSync(refsDir)) {
    for (const entry of readdirSync(refsDir)) {
      if (!entry.endsWith('.md')) continue;
      const refFile = join(refsDir, entry);
      if (!statSync(refFile).isFile()) continue;
      const refText = readFileSync(refFile, 'utf8');
      if (!refText.trim()) fail(refFile, 'reference file is empty');
      checkLinks(refFile, refText);
    }
  }

  // Every file referenced as `references/<name>.md` in the body must exist.
  const refRe = /references\/([A-Za-z0-9._-]+\.md)/g;
  let m;
  while ((m = refRe.exec(body)) !== null) {
    const refPath = join(dir, 'references', m[1]);
    if (!existsSync(refPath)) {
      fail(skillFile, `references file not found: references/${m[1]}`);
    }
  }
}

function main() {
  if (!existsSync(skillsDir) || !statSync(skillsDir).isDirectory()) {
    console.error(`skills directory not found: ${skillsDir}`);
    process.exit(1);
  }

  const dirs = readdirSync(skillsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => join(skillsDir, d.name))
    .sort();

  if (dirs.length === 0) {
    console.error('no skill directories found under skills/');
    process.exit(1);
  }

  for (const dir of dirs) validateSkill(dir);

  // Each skill must be listed in skills/README.md
  const readme = join(skillsDir, 'README.md');
  if (!existsSync(readme)) {
    fail(skillsDir, 'missing skills/README.md');
  } else {
    const readmeText = readFileSync(readme, 'utf8');
    for (const dir of dirs) {
      const name = basename(dir);
      if (!readmeText.includes(`./${name}/SKILL.md`) && !readmeText.includes(`(./${name}/`)) {
        fail(readme, `skill "${name}" is not listed in skills/README.md`);
      }
    }
  }

  if (errors.length > 0) {
    console.error(`\n✖ skills check failed (${errors.length} problem(s)):\n`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }

  console.log(`✔ skills check passed (${dirs.length} skills)`);
}

main();
