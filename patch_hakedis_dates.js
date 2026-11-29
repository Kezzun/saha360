import fs from 'fs';
let code = fs.readFileSync('src/lib/useFirestoreSync.ts', 'utf8');

code = code.replace(
  /'app_state\/brifingWorkOrders'\n\];/,
  `'app_state/brifingWorkOrders',
  'app_state/hakedis_dates'
];`
);

fs.writeFileSync('src/lib/useFirestoreSync.ts', code);
