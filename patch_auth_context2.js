import fs from 'fs';
let code = fs.readFileSync('src/context/AuthContext.tsx', 'utf8');

code = code.replace(
  /export const ALL_PAGES = \[\n\s*'main',\n\s*'duplicates',\n\s*'hakedis',\n\s*'pozSummary',\n\s*'gorevlendirme',\n\s*'bilgiler',\n\s*'subeIlerleme',\n\s*'genelIlerleme',\n\s*'genelIlerlemeTable',\n\s*'users'\n\];/,
  `export const ALL_PAGES = [
  'main',
  'brifingMain',
  'duplicates',
  'hakedis',
  'pozSummary',
  'gorevlendirme',
  'bilgiler',
  'subeIlerleme',
  'genelIlerleme',
  'genelIlerlemeTable',
  'users'
];`
);

fs.writeFileSync('src/context/AuthContext.tsx', code);
