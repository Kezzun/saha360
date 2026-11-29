const fs = require('fs');
let code = fs.readFileSync('src/components/SubeIlerleme.tsx', 'utf8');

code = code.replace(
  /import React, \{ useState, useEffect, useMemo \} from 'react';/,
  `import React, { useState, useEffect, useMemo } from 'react';\nimport { useFirestoreSync } from '../lib/useFirestoreSync';`
);

const regex = /const \[bilgilerPozList, setBilgilerPozList\] = useState<BilgilerPozInfo\[\]>\(\[\]\);\n[\s\S]*?\}, \[\]\);/g;

code = code.replace(regex, `const [bilgilerPozList] = useFirestoreSync<BilgilerPozInfo[]>('app_state/bilgiler_poz_list', []);\n  const [mutfakPozList] = useFirestoreSync<PozRow[]>('app_state/poz_icmal_data', []);\n  const [gorevlendirmePozList] = useFirestoreSync<PozRow[]>('app_state/gorevlendirme_data', []);`);

fs.writeFileSync('src/components/SubeIlerleme.tsx', code);
