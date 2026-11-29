import fs from 'fs';
let code = fs.readFileSync('src/components/Header.tsx', 'utf8');

code = code.replace(
  /\{\(user\?\.role === 'master' \|\| user\?\.canSeeUserManagement\) && \(/,
  `{(user?.role === 'master' || user?.allowedPages?.includes('users')) && (`
);

code = code.replace(
  /\{\/\* Brifing Button \*\/\}\n\s*\{\(user\?\.role === 'master' \|\| user\?\.canSeeBrifing\) && \(/,
  `{/* Brifing Button */}
            {(user?.role === 'master' || user?.allowedPages?.includes('brifingMain')) && (`
);

fs.writeFileSync('src/components/Header.tsx', code);
