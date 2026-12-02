// Feature-first rules. Run: npm run check:arch
//  1. A feature imports another feature only through its public API:  '@features/<name>'
//  2. shared/ never imports from features/
//  3. No relative imports that cross into another feature's folder (use the alias)
// Route files (*.routes) are the one deep import allowed: the app lazy-loads them.
import fs from 'node:fs';
import path from 'node:path';

const appDir = path.resolve('src/app');
const featuresDir = path.join(appDir, 'features');
const sharedDir = path.join(appDir, 'shared');

const files = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith('.ts')) files.push(full);
  }
})(appDir);

const featureOf = (file) => {
  const rel = path.relative(featuresDir, file);
  return rel.startsWith('..') ? null : rel.split(path.sep)[0];
};
const inShared = (file) => !path.relative(sharedDir, file).startsWith('..');

const problems = [];
for (const file of files) {
  const source = fs.readFileSync(file, 'utf8');
  const from = featureOf(file);
  for (const [, spec] of source.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)) {
    let target = null;
    let deep = '';
    if (spec.startsWith('@features/')) {
      const [name, ...rest] = spec.slice('@features/'.length).split('/');
      target = name;
      deep = rest.join('/');
    } else if (spec.startsWith('.')) {
      const resolved = path.resolve(path.dirname(file), spec);
      target = featureOf(resolved);
      if (target) deep = path.relative(path.join(featuresDir, target), resolved);
      if (target && from && target !== from) {
        problems.push(`${rel(file)}: cross-feature relative import '${spec}'. Use '@features/${target}'.`);
        continue;
      }
    }
    const rel2 = (f) => path.relative(process.cwd(), f);
    if (target && target !== from) {
      if (inShared(file)) problems.push(`${rel2(file)}: shared/ must not depend on features ('${spec}').`);
      else if (deep && !/\.routes$/.test(deep)) problems.push(`${rel2(file)}: deep import '${spec}'. Import '@features/${target}' (its index.ts) instead.`);
    }
  }
}
function rel(f) {
  return path.relative(process.cwd(), f);
}

if (problems.length) {
  console.error(`Architecture check failed (${problems.length}):\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(`Architecture check passed (${files.length} files).`);
