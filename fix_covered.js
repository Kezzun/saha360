import fs from 'fs';
let code = fs.readFileSync('src/components/BrifingModal.tsx', 'utf8');

code = code.replace(
    /coveredMonths: typeof coveredMonths !== 'undefined' \? coveredMonths : 'ALL'/g,
    "coveredMonths: 'ALL'"
);

fs.writeFileSync('src/components/BrifingModal.tsx', code);
