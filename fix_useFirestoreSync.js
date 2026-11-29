import fs from 'fs';
let code = fs.readFileSync('src/lib/useFirestoreSync.ts', 'utf8');

code = code.replace(
    /const unsub = onSnapshot\(/,
    'let unsub = () => {};\n    unsub = onSnapshot('
);

code = code.replace(
    /if \(error\.code === 'resource-exhausted'\) \{\n\s*console\.warn\(`Firestore quota limit exceeded for \$\{docPath\}\. App is running smoothly with local storage\.`\);\n\s*\}/,
    `if (error.code === 'resource-exhausted') {
          console.warn(\`Firestore quota limit exceeded for \${docPath}. Stopping listener.\`);
          unsub();
        }`
);

fs.writeFileSync('src/lib/useFirestoreSync.ts', code);
