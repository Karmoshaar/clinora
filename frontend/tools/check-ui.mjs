// UI & Material rules check. Run: npm run check:ui
//  1. Only Toast / ResultHandler may import or use MatSnackBar.
//  2. Templates must not display raw internal IDs or label fields as "معرّف".
//  3. Typography scale tokens must be defined in src/styles.scss and no component uses tiny (<12px) text.
//  4. Role names live only in core/auth: pages and the shell ask can('capability'), never compare roles.
import fs from 'node:fs';
import path from 'node:path';

const srcDir = path.resolve('src');
const appDir = path.join(srcDir, 'app');

const tsFiles = [];
const htmlFiles = [];
const scssFiles = [];

(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else if (entry.name.endsWith('.ts')) {
      tsFiles.push(full);
    } else if (entry.name.endsWith('.html')) {
      htmlFiles.push(full);
    } else if (entry.name.endsWith('.scss')) {
      scssFiles.push(full);
    }
  }
})(appDir);

const rel = (f) => path.relative(process.cwd(), f);
const problems = [];

// 1. Only Toast / ResultHandler may use MatSnackBar.
const snackBarAllowed = new Set([
  path.join(appDir, 'shared', 'ui', 'toast.ts'),
  path.join(appDir, 'core', 'http', 'result-handler.ts'),
]);

for (const file of tsFiles) {
  if (file.endsWith('.spec.ts') || snackBarAllowed.has(file)) continue;
  const source = fs.readFileSync(file, 'utf8');
  if (/\bMatSnackBar\b/.test(source)) {
    problems.push(`${rel(file)}: use ResultHandler or Toast instead of MatSnackBar directly.`);
  }
}

// 2. No raw IDs or "معرّف" in templates.
const rawIdInterpolation = /\{\{\s*(?:[a-zA-Z0-9_?]+\.)*(?:id|[a-zA-Z0-9_]+Id)\s*\}\}/g;
const rawIdWord = /معرّ?ف/;

for (const file of htmlFiles) {
  const html = fs.readFileSync(file, 'utf8');
  for (const match of html.matchAll(rawIdInterpolation)) {
    problems.push(`${rel(file)}: raw ID interpolation '${match[0]}' in template.`);
  }
  if (rawIdWord.test(html)) {
    problems.push(`${rel(file)}: avoid 'معرّف' in UI templates; display human names instead.`);
  }
}

for (const file of tsFiles) {
  if (file.endsWith('.spec.ts')) continue;
  const source = fs.readFileSync(file, 'utf8');
  const templateMatch = source.match(/template\s*:\s*`([\s\S]*?)`/);
  if (!templateMatch) continue;
  const tpl = templateMatch[1];
  for (const match of tpl.matchAll(rawIdInterpolation)) {
    problems.push(`${rel(file)}: raw ID interpolation '${match[0]}' in inline template.`);
  }
  if (rawIdWord.test(tpl)) {
    problems.push(`${rel(file)}: avoid 'معرّف' in inline template; display human names instead.`);
  }
}

// 4. Role names only inside core/auth (the single permissions map).
const roleLiteral = /['"`](?:Admin|Receptionist|Doctor)['"`]/;
for (const file of tsFiles) {
  if (file.endsWith('.spec.ts') || file.includes(`${path.sep}core${path.sep}auth${path.sep}`))
    continue;
  if (roleLiteral.test(fs.readFileSync(file, 'utf8'))) {
    problems.push(
      `${rel(file)}: do not compare role names here. Use a capability (auth.can / capabilityGuard).`,
    );
  }
}

// 3. Typography scale in src/styles.scss + no sub-12px font sizes in component styles.
const globalStyles = fs.readFileSync(path.join(srcDir, 'styles.scss'), 'utf8');
for (const token of ['--text-xs', '--text-sm', '--text-base', '--text-lg', '--text-xl']) {
  if (!globalStyles.includes(token)) {
    problems.push(`src/styles.scss: missing typography scale token '${token}'.`);
  }
}

for (const file of scssFiles) {
  const css = fs.readFileSync(file, 'utf8');
  for (const match of css.matchAll(/font-size\s*:\s*(\d+(?:\.\d+)?)px/g)) {
    const px = Number(match[1]);
    if (px < 12) {
      problems.push(`${rel(file)}: font-size ${px}px is below 12px minimum.`);
    }
  }
}

if (problems.length) {
  console.error(`UI check failed (${problems.length}):\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(
  `UI check passed (${tsFiles.length} ts, ${htmlFiles.length} html, ${scssFiles.length} scss).`,
);
