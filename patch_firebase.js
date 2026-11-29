import fs from 'fs';
let code = fs.readFileSync('src/lib/firebase.ts', 'utf8');

code = code.replace(
  'import { getFirestore } from "firebase/firestore";',
  'import { getFirestore, setLogLevel as setFirestoreLogLevel } from "firebase/firestore";\nimport { setLogLevel } from "firebase/app";\n\nsetLogLevel("silent");\nsetFirestoreLogLevel("silent");'
);

fs.writeFileSync('src/lib/firebase.ts', code);
