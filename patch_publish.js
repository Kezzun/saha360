import fs from 'fs';
let code = fs.readFileSync('src/lib/useFirestoreSync.ts', 'utf8');

code = code.replace(
  /const local = localStorage\.getItem\(\`fs_sync_\$\{docPath\}\`\);/,
  `let local = localStorage.getItem(\`fs_sync_\${docPath}\`);
        if (!local) {
          local = localStorage.getItem(docPath);
        }`
);

fs.writeFileSync('src/lib/useFirestoreSync.ts', code);
