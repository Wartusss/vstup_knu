import { spawnSync } from 'node:child_process';
import path from 'node:path';
import process from 'node:process';
import { filesByExtension, projectRoot, read, relative, walk } from './project-utils.mjs';

const errors = [];
const report = (file, message) => errors.push(`${relative(file)}: ${message}`);
const removedSlug = ['reitynhy', 'ta', 'statystyka'].join('-');
const removedTitlePattern = new RegExp(['рейтинги', 'та', 'статистика'].join('\\s+'), 'i');
const deletedPatterns = [new RegExp(removedSlug, 'i'), removedTitlePattern];

const validate = spawnSync(process.execPath, [path.join(projectRoot, 'tools/validate-project.mjs')], {
  cwd: projectRoot,
  encoding: 'utf8',
});
if (validate.status !== 0) {
  errors.push(validate.stderr.trim() || validate.stdout.trim() || 'validate-project.mjs failed');
}

const pageAudit = spawnSync(process.execPath, [path.join(projectRoot, 'tools/audit-pages.mjs')], {
  cwd: projectRoot,
  encoding: 'utf8',
});
if (pageAudit.status !== 0) {
  errors.push(pageAudit.stderr.trim() || pageAudit.stdout.trim() || 'audit-pages.mjs failed');
}

for (const file of walk()) {
  if (!/\.(?:html|css|js|mjs|json)$/i.test(file)) continue;
  const source = read(file);
  deletedPatterns.forEach((pattern) => {
    if (pattern.test(source)) report(file, `contains removed page reference matching ${pattern}`);
  });
}

const cssSyntax = (source) => {
  const issues = [];
  const sanitized = source
    .replace(/\/\*[\s\S]*?\*\//g, (comment) => ' '.repeat(comment.length))
    .replace(/(['"])(?:\\.|(?!\1)[\s\S])*\1/g, (value) => ' '.repeat(value.length));
  const stack = [];
  let lastDelimiter = -1;
  const lineAt = (index) => sanitized.slice(0, index).split('\n').length;

  for (let index = 0; index < sanitized.length; index += 1) {
    const character = sanitized[index];
    if (character === ';') {
      lastDelimiter = index;
      continue;
    }
    if (character === '{') {
      const prelude = sanitized.slice(lastDelimiter + 1, index).trim();
      const parent = stack.at(-1);
      const isGroupAtRule = /^@(media|supports|container|layer|document|scope|keyframes|-webkit-keyframes)\b/i.test(prelude);
      const isDeclarationAtRule = /^@(font-face|page|property|counter-style)\b/i.test(prelude);
      const isKeyframeStep = parent?.type === 'keyframes';
      if (parent?.type === 'rule' && !prelude.startsWith('@')) {
        issues.push(`line ${lineAt(index)}: nested selector inside a declaration block (${prelude.slice(0, 80)})`);
      }
      stack.push({
        type: isGroupAtRule
          ? /keyframes/i.test(prelude)
            ? 'keyframes'
            : 'group'
          : isDeclarationAtRule
            ? 'declarations'
            : isKeyframeStep
              ? 'rule'
              : 'rule',
        line: lineAt(index),
      });
      lastDelimiter = index;
      continue;
    }
    if (character === '}') {
      if (!stack.length) issues.push(`line ${lineAt(index)}: unmatched closing brace`);
      else stack.pop();
      lastDelimiter = index;
    }
  }
  stack.forEach((block) => issues.push(`line ${block.line}: unclosed block`));
  return issues;
};

for (const file of filesByExtension('.css')) {
  const source = read(file);
  cssSyntax(source).forEach((issue) => report(file, issue));
  if (/^n\/\*/m.test(source)) report(file, 'stray character before CSS comment');
}

for (const file of filesByExtension('.js', '.mjs')) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) report(file, result.stderr.trim() || 'JavaScript syntax check failed');
}

const localSidebarImplementations = filesByExtension('.js').filter((file) =>
  /(?:const|function)\s+createSideNav\b/.test(read(file)),
);
if (localSidebarImplementations.length) {
  localSidebarImplementations.forEach((file) => report(file, 'duplicates the shared sidebar implementation'));
}

if (errors.length) {
  console.error(`Lint failed with ${errors.length} issue(s):`);
  errors.forEach((error) => console.error(`- ${error}`));
  process.exit(1);
}

console.log(`Lint passed: ${walk().length} project files checked, including CSS structure, JavaScript syntax, routes and removed-page references.`);
