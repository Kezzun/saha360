const fs = require('fs');

// GorevlendirmeSummary.tsx
let gov = fs.readFileSync('src/components/GorevlendirmeSummary.tsx', 'utf8');
gov = gov.replace(/if \(!window\.confirm\("Toplu yapıştırma işlemi mevcut verilerin üzerine yazılacaktır\. Devam etmek istiyor musunuz\?"\)\) \{\s*return;\s*\}/g, '');
fs.writeFileSync('src/components/GorevlendirmeSummary.tsx', gov);

// PozIcmalSummary.tsx
let poz = fs.readFileSync('src/components/PozIcmalSummary.tsx', 'utf8');
poz = poz.replace(/if \(!window\.confirm\("Toplu yapıştırma işlemi mevcut verilerin üzerine yazılacaktır\. Devam etmek istiyor musunuz\?"\)\) \{\s*return;\s*\}/g, '');
fs.writeFileSync('src/components/PozIcmalSummary.tsx', poz);
