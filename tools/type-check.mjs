import { spawnSync } from 'node:child_process';
import process from 'node:process';
import { filesByExtension, relative } from './project-utils.mjs';

const files = filesByExtension('.js', '.mjs');
const errors = [];
for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) errors.push(`${relative(file)}: ${result.stderr.trim()}`);
}

if (errors.length) {
  console.error(`Type/syntax check failed with ${errors.length} issue(s):`);
  errors.forEach((error) => console.error(`- ${error}`));
  process.exit(1);
}
console.log(`Type/syntax check passed for ${files.length} JavaScript modules.`);
