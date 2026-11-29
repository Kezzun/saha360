import fs from 'fs';
let code = fs.readFileSync('src/components/Header.tsx', 'utf8');

code = code.replace(
  /user\?\.allowedPages\?\.includes\('genelIlerleme'\)\) && \(/,
  `user?.allowedPages?.includes('genelIlerleme') ||
            user?.allowedPages?.includes('brifingMain')) && (`
);

code = code.replace(
  /<button\n\s*onClick=\{\(\) => setActiveTab\('brifingMain'\)\}/,
  `{user?.allowedPages?.includes('brifingMain') && (
                  <button
                    onClick={() => setActiveTab('brifingMain')}`
);

code = code.replace(
  /<span>Brifing Verileri<\/span>\n\s*<\/button>\n\s*<\/>/,
  `<span>Brifing Verileri</span>
                  </button>
                  )}
                </>`
);

fs.writeFileSync('src/components/Header.tsx', code);
