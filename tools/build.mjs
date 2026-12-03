import fs from 'node:fs';
import path from 'node:path';
import { projectRoot } from './project-utils.mjs';

const output = path.join(projectRoot, 'dist');
const excluded = new Set(['.git', 'artifacts', 'dist', 'node_modules', 'tools', 'package.json', 'package-lock.json']);
fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });

const copy = (source, destination) => {
  const stat = fs.statSync(source);
  if (stat.isDirectory()) {
    fs.mkdirSync(destination, { recursive: true });
    for (const entry of fs.readdirSync(source)) {
      if (excluded.has(entry)) continue;
      copy(path.join(source, entry), path.join(destination, entry));
    }
    return;
  }
  fs.copyFileSync(source, destination);
};

for (const entry of fs.readdirSync(projectRoot)) {
  if (excluded.has(entry)) continue;
  copy(path.join(projectRoot, entry), path.join(output, entry));
}

const routes = [];
const collectRoutes = (directory) => {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) collectRoutes(target);
    else if (entry.name === 'index.html') routes.push(`/${path.relative(output, target).replaceAll(path.sep, '/').replace(/index\.html$/, '')}`);
  }
};
collectRoutes(output);
routes.sort();
fs.writeFileSync(
  path.join(output, 'build-manifest.json'),
  `${JSON.stringify({ routeCount: routes.length, routes }, null, 2)}\n`,
);
console.log(`Production build created in dist/ with ${routes.length} routes.`);
