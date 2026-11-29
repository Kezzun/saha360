import fs from 'fs';
let code = fs.readFileSync('src/lib/useFirestoreSync.ts', 'utf8');

code = code.replace(
    /onSnapshot\(\n\s*doc\(db, docPath\),/g,
    'let globalUnsub = () => {};\n    globalUnsub = onSnapshot(\n      doc(db, docPath),'
);

code = code.replace(
    /if \(error\.code === 'resource-exhausted'\) \{\n\s*console\.warn\(`Firestore quota limit exceeded for \$\{docPath\}\.`\);\n\s*\}/g,
    `if (error.code === 'resource-exhausted') {
          console.warn(\`Firestore quota limit exceeded for \${docPath}. Stopping global listener.\`);
          globalUnsub();
        }`
);

fs.writeFileSync('src/lib/useFirestoreSync.ts', code);
