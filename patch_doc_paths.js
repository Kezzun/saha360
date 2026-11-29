import fs from 'fs';
let code = fs.readFileSync('src/lib/useFirestoreSync.ts', 'utf8');

code = code.replace(
  /'app_state\/gorevlendirme_data'\n\];/,
  `'app_state/gorevlendirme_data',
  'app_state/brifingWorkOrders'
];`
);

fs.writeFileSync('src/lib/useFirestoreSync.ts', code);
