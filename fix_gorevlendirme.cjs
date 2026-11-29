const fs = require('fs');
let code = fs.readFileSync('src/components/GorevlendirmeSummary.tsx', 'utf8');

code = code.replace(
  /import React, \{ useState, useMemo, useEffect \} from 'react';/,
  `import React, { useState, useMemo, useEffect } from 'react';\nimport { useFirestoreSync } from '../lib/useFirestoreSync';`
);

const bgListRegex = /const \[bilgilerPozList, setBilgilerPozList\] = useState<any\[\]>\(\[\]\);\n  useEffect\(\(\) => \{[\s\S]*?\}, \[\]\);/g;
code = code.replace(bgListRegex, `const [bilgilerPozList, setBilgilerPozList] = useFirestoreSync<any[]>('app_state/bilgiler_poz_list', []);`);

const pozListRegex = /const \[pozList, setPozList\] = useState<PozRow\[\]>\(\(\) => \{[\s\S]*?\}\);/g;
code = code.replace(pozListRegex, `const [pozList, setPozList] = useFirestoreSync<PozRow[]>('app_state/gorevlendirme_data', INITIAL_POZ_DATA);`);

const eff1 = /localStorage\.setItem\('is_emri_gorevlendirme_data_v2', JSON\.stringify\(pozList\)\);/g;
code = code.replace(eff1, '');

const eff2 = /localStorage\.removeItem\('is_emri_gorevlendirme_data_v2'\);/g;
code = code.replace(eff2, '');

fs.writeFileSync('src/components/GorevlendirmeSummary.tsx', code);
