// Fails on any @media rule in src/**/*.css (chained into `npm run lint`). Responsive behaviour is
// driven only by antd's Grid.useBreakpoint() (CLAUDE.md "No @media queries anywhere in src/"),
// and ESLint doesn't read CSS. Usage: node scripts/check-no-media.mjs [dir] (default: src).
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.argv[2] ?? 'src');

const cssFiles = fs.readdirSync(root, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith('.css'))
  .map((entry) => path.join(entry.parentPath, entry.name));

const hits = [];
for (const file of cssFiles) {
  // Blank out comments but keep their newlines, so reported line numbers stay right.
  const text = fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
  text.split('\n').forEach((line, i) => {
    if (/@media\b/i.test(line)) hits.push(`${path.relative(process.cwd(), file)}:${i + 1}`);
  });
}

if (hits.length) {
  for (const hit of hits) console.error(`${hit}: @media is not allowed in src/ — use Grid.useBreakpoint() for responsive behaviour`);
  process.exit(1);
}
