import fs from 'fs';
let code = fs.readFileSync('src/components/Header.tsx', 'utf8');

code = code.replace(
  /<\/button>\n\s*<\/div>\n\s*\)\}/,
  `</button>
                )}
              </div>`
);

fs.writeFileSync('src/components/Header.tsx', code);
