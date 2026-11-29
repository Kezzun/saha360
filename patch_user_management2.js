import fs from 'fs';
let code = fs.readFileSync('src/components/UserManagement.tsx', 'utf8');

code = code.replace(
  /main: 'Ana Sayfa \(İş Emirleri\)',\n\s*duplicates: 'Mükerrer Taraması',/,
  `main: 'Ana Sayfa (İş Emirleri)',
    brifingMain: 'Brifing Verileri (Sayfa)',
    duplicates: 'Mükerrer Taraması',`
);

fs.writeFileSync('src/components/UserManagement.tsx', code);
