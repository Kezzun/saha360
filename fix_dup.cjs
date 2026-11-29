const fs = require('fs');
let code = fs.readFileSync('src/components/DuplicateAnalysis.tsx', 'utf8');

code = code.replace(
  /import React, \{ useMemo, useState, useEffect \} from 'react';/,
  `import React, { useMemo, useState, useEffect } from 'react';\nimport { useFirestoreSync } from '../lib/useFirestoreSync';`
);

const stateRegex = /\/\/ Persist checked duplicate group keys[\s\S]*?\] = useState<Set<string>>\([\s\S]*?\n  \}\);\n/g;
code = code.replace(stateRegex, `const [checkedGroupKeysArray, setCheckedGroupKeysArray] = useFirestoreSync<string[]>('app_state/checked_groups', []);\n  const checkedGroupKeys = new Set(checkedGroupKeysArray);\n`);

const effectRegex = /useEffect\(\(\) => \{[\s\S]*?localStorage\.setItem\('is_emri_checked_groups_v1'[\s\S]*?\}, \[checkedGroupKeys\]\);\n/g;
code = code.replace(effectRegex, '');

const toggleRegex = /setCheckedGroupKeys\(\(prev\) => \{[\s\S]*?\}\);/g;
code = code.replace(toggleRegex, `setCheckedGroupKeysArray((prevArray) => {\n      const next = new Set(prevArray);\n      if (next.has(groupKey)) {\n        next.delete(groupKey);\n      } else {\n        next.add(groupKey);\n      }\n      return Array.from(next);\n    });`);

fs.writeFileSync('src/components/DuplicateAnalysis.tsx', code);
