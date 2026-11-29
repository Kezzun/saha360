const fs = require('fs');
let code = fs.readFileSync('src/components/Bilgiler.tsx', 'utf8');

code = code.replace(
  /import React, \{ useState, useEffect \} from 'react';/,
  `import React, { useState, useEffect } from 'react';\nimport { useFirestoreSync } from '../lib/useFirestoreSync';`
);

const dataStateRegex = /const \[data, setData\] = useState<BilgilerData>\(\(\) => \{[\s\S]*?\}\);/g;
code = code.replace(dataStateRegex, `const [data, setData] = useFirestoreSync<BilgilerData>('app_state/bilgiler_data', {\n    isBaslangicTarihi: '21.05.2024',\n    hakedisTarihi: '31.10.2024',\n    isinBitisTarihi: '06.07.2025',\n    sozlesmeBedeli: '675.000.000,00',\n    fiyatFarkiEndeksi: '1,15',\n    gunlukKullanilanBedel: '1.200.000,00',\n    isKesfi: '675.000.000',\n    hakedisNo: '4'\n  });`);

const pozStateRegex = /const \[pozList, setPozList\] = useState<PozInfo\[\]>\(\(\) => \{[\s\S]*?\}\);/g;
const defaultPoz = `[
      { id: '1', pozNo: 'A.01', pozAciklama: 'Ø300mm MBB Döşenmesi İşçiliği', toplamKesif: '17000', arnavutkoy: '10000', sultangazi: '4000', gaziosmanpasa: '3000', yukleniciFiyati: '315', iskiFiyati: '0' },
      { id: '2', pozNo: 'A.02', pozAciklama: 'Ø400mm MBB Döşenmesi İşçiliği', toplamKesif: '1050', arnavutkoy: '500', sultangazi: '350', gaziosmanpasa: '200', yukleniciFiyati: '440', iskiFiyati: '0' },
      { id: '3', pozNo: 'A.03', pozAciklama: 'Ø500mm MBB Döşenmesi İşçiliği', toplamKesif: '400', arnavutkoy: '200', sultangazi: '100', gaziosmanpasa: '100', yukleniciFiyati: '580', iskiFiyati: '0' },
    ]`;
code = code.replace(pozStateRegex, `const [pozList, setPozList] = useFirestoreSync<PozInfo[]>('app_state/bilgiler_poz_list', ${defaultPoz});`);

const effect1 = /useEffect\(\(\) => \{[\s\S]*?localStorage\.setItem\('iski_bilgiler_data_v1'[\s\S]*?\}, \[data\]\);\n/g;
const effect2 = /useEffect\(\(\) => \{[\s\S]*?localStorage\.setItem\('iski_bilgiler_poz_v1'[\s\S]*?\}, \[pozList\]\);\n/g;
code = code.replace(effect1, '');
code = code.replace(effect2, '');

fs.writeFileSync('src/components/Bilgiler.tsx', code);
