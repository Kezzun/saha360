const fs = require('fs');
let code = fs.readFileSync('src/components/Bilgiler.tsx', 'utf8');

code = code.replace(
  /hakedisNo: '4'/g,
  "hakedisNo: '4',\n    ihaleSuresiGun: '400',\n    gerceklesenKirim: '0',\n    teklifKirim: '0',\n    calisilanGun: '0',\n    fiyatFarkiKatsayisi: '1'"
);

fs.writeFileSync('src/components/Bilgiler.tsx', code);
