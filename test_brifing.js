import fs from 'fs';
let code = fs.readFileSync('src/components/BrifingModal.tsx', 'utf8');

// I will just add a console log inside pozStats useMemo to debug
code = code.replace(
    'return { stats, unmatchedCount: 0, unmatchedMeters: 0, unmatchedDetails: {} };',
    'console.log("activeHakedisNumbers:", activeHakedisNumbers);\nconsole.log("hakedisDates:", hakedisDates);\nconsole.log("pozList:", pozList);\nreturn { stats, unmatchedCount: 0, unmatchedMeters: 0, unmatchedDetails: {} };'
);
fs.writeFileSync('src/components/BrifingModal.tsx', code);
