import fs from 'fs';
let code = fs.readFileSync('src/components/BrifingModal.tsx', 'utf8');

code = code.replace(
    "import { INITIAL_BILGILER_POZ_LIST, INITIAL_POZ_DATA } from '../data/initialPozData';\nimport { INITIAL_POZ_DATA, PozRow } from '../data/initialPozData';",
    "import { INITIAL_BILGILER_POZ_LIST, INITIAL_POZ_DATA, PozRow } from '../data/initialPozData';"
);

fs.writeFileSync('src/components/BrifingModal.tsx', code);
