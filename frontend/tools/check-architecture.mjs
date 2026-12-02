// Layer rules. Run: npm run check:arch
//
//   features/<name>   a business screen set (patients, appointments ...)
//   shell/            app frame: sidebar, toolbar
//   core/<area>       app-wide infrastructure (auth, http, services ...)
//   shared/           small things any layer may use
//   app (src/app/*.ts) wires everything together
//
// Who may import whom:
//   app       -> everything
//   features  -> core, shared, other features
//   shell     -> core, shared
//   core      -> other core areas, shared
//   shared    -> nothing else
//
// Crossing a unit uses its public API only: '@features/<name>', '@core/<area>', '@shell'.
// A feature may add a second public entry, '@features/<name>/ui', for the screens others open;
// app (startup) files must not import it, or those screens land in the first download.
// '@shared/...' may be imported by path. Route files (*.routes) are the one deep import
// allowed, because the app and the shell lazy-load them. No relative imports across units.
import fs from 'node:fs';
import path from 'node:path';

const appDir = path.resolve('src/app');
const LAYER_ALLOWS = {
  app: ['app', 'features', 'shell', 'core', 'shared'],
  features: ['features', 'core', 'shared'],
  shell: ['shell', 'core', 'shared'],
  core: ['core', 'shared'],
  shared: ['shared'],
};

const files = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith('.ts')) files.push(full);
  }
})(appDir);

/** unit = the thing that owns a file, e.g. 'features/patients', 'core/auth', 'shell', 'shared', 'app' */
function unitOfPath(file) {
  const rel = path.relative(appDir, file).split(path.sep);
  if (rel[0] === 'features' || rel[0] === 'core') return rel.length > 2 ? `${rel[0]}/${rel[1]}` : rel[0];
  if (rel[0] === 'shell' || rel[0] === 'shared') return rel[0];
  return 'app';
}
const layerOf = (unit) => unit.split('/')[0] === 'features' ? 'features' : unit.split('/')[0] === 'core' ? 'core' : unit;

/** Where an import points: { unit, deep } or null for packages and unknown aliases. */
function resolveImport(file, spec) {
  let m;
  if ((m = /^@features\/([^/]+)(?:\/(.+))?$/.exec(spec))) return { unit: `features/${m[1]}`, deep: m[2] ?? '' };
  if ((m = /^@core\/([^/]+)(?:\/(.+))?$/.exec(spec))) return { unit: `core/${m[1]}`, deep: m[2] ?? '' };
  if ((m = /^@shell(?:\/(.+))?$/.exec(spec))) return { unit: 'shell', deep: m[1] ?? '' };
  if ((m = /^@shared\/(.+)$/.exec(spec))) return { unit: 'shared', deep: '' };
  if (spec.startsWith('.')) {
    const resolved = path.resolve(path.dirname(file), spec);
    if (!resolved.startsWith(appDir)) return null;
    const unit = unitOfPath(resolved);
    const rel = path.relative(appDir, resolved).split(path.sep);
    const depth = unit === 'app' ? 0 : unit.includes('/') ? 2 : 1;
    return { unit, deep: rel.slice(depth).join('/'), relative: true };
  }
  return null;
}

const rel = (f) => path.relative(process.cwd(), f);
const problems = [];

for (const file of files) {
  const from = unitOfPath(file);
  const source = fs.readFileSync(file, 'utf8');
  for (const [, spec] of source.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)) {
    const target = resolveImport(file, spec);
    if (!target || target.unit === from) continue;

    const fromLayer = layerOf(from);
    const toLayer = layerOf(target.unit);
    if (!LAYER_ALLOWS[fromLayer].includes(toLayer)) {
      problems.push(`${rel(file)}: ${fromLayer} must not depend on ${toLayer} ('${spec}').`);
      continue;
    }
    const isRoutes = /\.routes$/.test(target.deep);
    const isUi = toLayer === 'features' && target.deep === 'ui' && !target.relative;
    if (isUi && fromLayer === 'app') {
      problems.push(`${rel(file)}: startup files must not import '${spec}'.`);
      continue;
    }
    if (target.relative && !(fromLayer === 'app' && isRoutes)) {
      problems.push(`${rel(file)}: relative import across units ('${spec}'). Use the alias of ${target.unit}.`);
    } else if (target.deep && !isRoutes && !isUi) {
      problems.push(`${rel(file)}: deep import '${spec}'. Import the public API of ${target.unit} instead.`);
    }
  }
}

if (problems.length) {
  console.error(`Architecture check failed (${problems.length}):\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(`Architecture check passed (${files.length} files).`);
