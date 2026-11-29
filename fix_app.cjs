const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(
  /import React, \{ useState, useEffect, useMemo \} from 'react';/,
  `import React, { useState, useEffect, useMemo } from 'react';\nimport { useFirestoreSync } from './lib/useFirestoreSync';`
);

const stateRegex = /\/\/ Load initial orders from localStorage[\s\S]*?\] = useState<WorkOrder\[\]>\([\s\S]*?\n  \}\);\n/g;
code = code.replace(stateRegex, `const [workOrders, setWorkOrders] = useFirestoreSync<WorkOrder[]>('app_state/workOrders', []);\n`);

const effectRegex = /\/\/ Save to localStorage[\s\S]*?useEffect\(\(\) => \{[\s\S]*?localStorage\.setItem\('is_emri_hakedis_orders_v3'[\s\S]*?\}, \[workOrders\]\);\n/g;
code = code.replace(effectRegex, '');

fs.writeFileSync('src/App.tsx', code);
