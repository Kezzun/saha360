const fs = require('fs');
let code = fs.readFileSync('src/components/Bilgiler.tsx', 'utf8');

code = code.replace(/gunlukKullanilanBedel: string;/, "gunlukKullanilanBedel: string;\n  isKesfi?: string;");

fs.writeFileSync('src/components/Bilgiler.tsx', code);
