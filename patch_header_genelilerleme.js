import fs from 'fs';
let code = fs.readFileSync('src/components/Header.tsx', 'utf8');

code = code.replace(
  /\{\(user\?\.allowedPages\?\.includes\('genelIlerleme'\) \|\| user\?\.allowedPages\?\.includes\('genelIlerlemeTable'\)\) && \(/g,
  `{user?.allowedPages?.includes('genelIlerlemeTable') && (`
);

fs.writeFileSync('src/components/Header.tsx', code);
