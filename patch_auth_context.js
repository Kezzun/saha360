import fs from 'fs';
let code = fs.readFileSync('src/context/AuthContext.tsx', 'utf8');

// Replace User interface
code = code.replace(
  /export interface User \{\n\s*id: string;\n\s*name: string;\n\s*phone: string;\n\s*password\?: string;\n\s*role: Role;\n\s*allowedPages: string\[\];\n\}/,
  `export interface User {
  id: string;
  name: string;
  phone: string;
  password?: string;
  role: Role;
  allowedPages: string[];
  defaultPage?: string;
  canSeeUserManagement?: boolean;
  canSeeBrifing?: boolean;
}`
);

// Update MASTER_USER
code = code.replace(
  /const MASTER_USER: User = \{\n\s*id: 'master-1',\n\s*name: 'Ömer Furuncu',\n\s*phone: '05415024028',\n\s*password: 'Opossum',\n\s*role: 'master',\n\s*allowedPages: ALL_PAGES\n\};/,
  `const MASTER_USER: User = {
  id: 'master-1',
  name: 'Ömer Furuncu',
  phone: '05415024028',
  password: 'Opossum',
  role: 'master',
  allowedPages: ALL_PAGES,
  defaultPage: 'subeIlerleme',
  canSeeUserManagement: true,
  canSeeBrifing: true
};`
);

// Update firestore mapping
code = code.replace(
  /allowedPages: Array\.isArray\(data\.allowedPages\) \? data\.allowedPages : \['main'\]\n\s*\}\);/,
  `allowedPages: Array.isArray(data.allowedPages) ? data.allowedPages : ['main'],
            defaultPage: data.defaultPage || 'main',
            canSeeUserManagement: !!data.canSeeUserManagement,
            canSeeBrifing: !!data.canSeeBrifing
          });`
);

// Update sanitizeUser
code = code.replace(
  /allowedPages: Array\.isArray\(u\.allowedPages\) \? u\.allowedPages : \['main'\]\n\s*\}\);/,
  `allowedPages: Array.isArray(u.allowedPages) ? u.allowedPages : ['main'],
    defaultPage: u.defaultPage || 'main',
    canSeeUserManagement: !!u.canSeeUserManagement,
    canSeeBrifing: !!u.canSeeBrifing
  });`
);

// We should also patch userMap.set for MASTER_USER inside the onSnapshot:
code = code.replace(
  /password: MASTER_USER\.password,\n\s*role: 'master' as Role,\n\s*allowedPages: ALL_PAGES\n\s*\}\);/,
  `password: MASTER_USER.password,
            role: 'master' as Role,
            allowedPages: ALL_PAGES,
            defaultPage: MASTER_USER.defaultPage,
            canSeeUserManagement: MASTER_USER.canSeeUserManagement,
            canSeeBrifing: MASTER_USER.canSeeBrifing
          });`
);


fs.writeFileSync('src/context/AuthContext.tsx', code);
