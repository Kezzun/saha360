import fs from 'fs';
let code = fs.readFileSync('src/lib/useFirestoreSync.ts', 'utf8');

code = code.replace(
    /unsub = let globalUnsub = \(\) => \{\};\n\s*globalUnsub = onSnapshot\(/,
    'unsub = onSnapshot('
);

code = code.replace(
    /console\.warn\(`Firestore quota limit exceeded for \$\{docPath\}\. Stopping global listener\.`\);\n\s*globalUnsub\(\);/,
    'console.warn(`Firestore quota limit exceeded for ${docPath}. Stopping listener.`);\n          unsub();'
);

fs.writeFileSync('src/lib/useFirestoreSync.ts', code);
