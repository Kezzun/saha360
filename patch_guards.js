import fs from 'fs';
let code = fs.readFileSync('src/lib/useFirestoreSync.ts', 'utf8');

// Remove the first guard
code = code.replace(
  /\/\/ Guard: do NOT overwrite non-empty local state with empty remote array\n\s*if \(\n\s*Array\.isArray\(remoteData\) &&\n\s*remoteData\.length === 0 &&\n\s*Array\.isArray\(localDataRef\.current\) &&\n\s*localDataRef\.current\.length > 0\n\s*\) \{\n\s*return;\n\s*\}/g,
  ''
);

// Remove the second guard
code = code.replace(
  /\/\/ Guard: do NOT overwrite local array with an older\/smaller remote snapshot\n\s*if \(\n\s*Array\.isArray\(remoteData\) &&\n\s*Array\.isArray\(localDataRef\.current\) &&\n\s*remoteData\.length < localDataRef\.current\.length\n\s*\) \{\n\s*return;\n\s*\}/g,
  ''
);

fs.writeFileSync('src/lib/useFirestoreSync.ts', code);
