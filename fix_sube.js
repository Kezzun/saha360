import fs from 'fs';
let code = fs.readFileSync('src/components/SubeIlerleme.tsx', 'utf8');

code = code.replace(
    /const unsub = onSnapshot\(/,
    'let unsub = () => {};\n    unsub = onSnapshot('
);

code = code.replace(
    /\(err\) => console\.warn\('Hakedis selection Firestore sync warning:', err\)/,
    `(error) => {
        if (error.code === 'resource-exhausted') {
          console.warn('Hakedis selection Firestore quota limit exceeded. Stopping listener.');
          unsub();
        } else {
          console.warn('Hakedis selection Firestore sync warning:', error);
        }
      }`
);

fs.writeFileSync('src/components/SubeIlerleme.tsx', code);
