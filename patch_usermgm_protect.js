import fs from 'fs';
let code = fs.readFileSync('src/components/UserManagement.tsx', 'utf8');

code = code.replace(
  /if \(user\?\.role !== 'master'\) \{/,
  `if (user?.role !== 'master' && !user?.canSeeUserManagement) {`
);

fs.writeFileSync('src/components/UserManagement.tsx', code);
